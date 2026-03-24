const db = require('../config/db');

const getDashboard = async (req, res) => {
  try {
    const [waiting] = await db.query('SELECT COUNT(*) as count FROM queue WHERE status = "waiting" AND DATE(created_at) = CURDATE()');
    const [serving] = await db.query('SELECT COUNT(*) as count FROM queue WHERE status = "serving" AND DATE(created_at) = CURDATE()');
    const [completed] = await db.query('SELECT COUNT(*) as count FROM queue WHERE status = "completed" AND DATE(created_at) = CURDATE()');
    
    res.json({
      waiting: waiting[0].count,
      serving: serving[0].count,
      completed: completed[0].count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getQueueByDepartment = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM queue WHERE status IN ("waiting", "serving") ORDER BY status DESC, queue_number ASC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updatePatientStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!id || !status) return res.status(400).json({ error: 'ID and status required' });
    
    await db.query('UPDATE queue SET status = ? WHERE id = ?', [status, id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getDashboard, getQueueByDepartment, updatePatientStatus };