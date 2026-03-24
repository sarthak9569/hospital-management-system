const db = require('../config/db');

async function checkAndResetDaily() {
  const [rows] = await db.query("SELECT setting_value FROM settings WHERE setting_key = 'queue_date'");
  const today = new Date().toISOString().split('T')[0];
  if (rows[0] && rows[0].setting_value !== today) {
    await db.query("UPDATE settings SET setting_value = '0' WHERE setting_key = 'queue_counter'");
    await db.query("UPDATE settings SET setting_value = ? WHERE setting_key = 'queue_date'", [today]);
  }
}

async function getNextQueueNumber() {
  await checkAndResetDaily();
  await db.query("UPDATE settings SET setting_value = setting_value + 1 WHERE setting_key = 'queue_counter'");
  const [rows] = await db.query("SELECT setting_value FROM settings WHERE setting_key = 'queue_counter'");
  return parseInt(rows[0].setting_value);
}

async function getEstimatedWait(departmentId, position) {
  const [dept] = await db.query('SELECT avg_consultation_time FROM departments WHERE id = ?', [departmentId]);
  const avgTime = dept[0] ? dept[0].avg_consultation_time : 10;
  return position * avgTime;
}

const joinQueue = async (req, res) => {
  try {
    const { patient_name, phone, department_id, source = 'web' } = req.body;
    if (!patient_name || !department_id)
      return res.status(400).json({ error: 'Name and department are required' });
    
    const queueNumber = await getNextQueueNumber();
    const [result] = await db.query(
      'INSERT INTO queue (queue_number, patient_name, phone, department_id, status, source, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
      [queueNumber, patient_name, phone, department_id, 'waiting', source]
    );
    
    const [queueData] = await db.query('SELECT * FROM queue WHERE id = ?', [result.insertId]);
    const [positionData] = await db.query('SELECT COUNT(*) as position FROM queue WHERE department_id = ? AND status = "waiting" AND id < ?', 
      [department_id, result.insertId]);
    
    res.json({
      id: result.insertId,
      queue_number: queueNumber,
      estimated_wait: await getEstimatedWait(department_id, positionData[0].position),
      position: positionData[0].position
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getQueue = async (req, res) => {
  try {
    const { department_id } = req.query;
    const query = department_id 
      ? 'SELECT * FROM queue WHERE department_id = ? AND status IN ("waiting", "serving") ORDER BY status DESC, queue_number ASC'
      : 'SELECT * FROM queue WHERE status IN ("waiting", "serving") ORDER BY created_at DESC LIMIT 50';
    
    const params = department_id ? [department_id] : [];
    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getPatientStatus = async (req, res) => {
  try {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'Patient ID required' });
    
    const [rows] = await db.query('SELECT * FROM queue WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Patient not found' });
    
    const patient = rows[0];
    const [posData] = await db.query(
      'SELECT COUNT(*) as position FROM queue WHERE department_id = ? AND status = "waiting" AND id < ?',
      [patient.department_id, id]
    );
    
    res.json({
      ...patient,
      position: posData[0].position,
      estimated_wait: await getEstimatedWait(patient.department_id, posData[0].position)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const completePatient = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE queue SET status = ?, completed_at = NOW() WHERE id = ?', ['completed', id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const callNext = async (req, res) => {
  try {
    const { department_id } = req.body;
    const [rows] = await db.query(
      'SELECT * FROM queue WHERE department_id = ? AND status = "waiting" ORDER BY queue_number ASC LIMIT 1',
      [department_id]
    );
    
    if (!rows.length) return res.json({ message: 'No patients waiting' });
    
    const patient = rows[0];
    await db.query('UPDATE queue SET status = ? WHERE id = ?', ['serving', patient.id]);
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getStats = async (req, res) => {
  try {
    const [stats] = await db.query(`
      SELECT 
        COUNT(CASE WHEN status = 'waiting' THEN 1 END) as waiting,
        COUNT(CASE WHEN status = 'serving' THEN 1 END) as serving,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        AVG(TIMESTAMPDIFF(MINUTE, created_at, completed_at)) as avg_time
      FROM queue WHERE DATE(created_at) = CURDATE()
    `);
    res.json(stats[0] || { waiting: 0, serving: 0, completed: 0, avg_time: 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const resetQueue = async (req, res) => {
  try {
    await db.query("UPDATE settings SET setting_value = '0' WHERE setting_key = 'queue_counter'");
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { joinQueue, getQueue, getPatientStatus, completePatient, callNext, getStats, resetQueue };