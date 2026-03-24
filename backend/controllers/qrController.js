const QRCode = require('qrcode');
const db = require('../config/db');

const generateQR = async (req, res) => {
  try {
    const { patient_id } = req.query;
    if (!patient_id) return res.status(400).json({ error: 'Patient ID required' });
    
    const [rows] = await db.query('SELECT * FROM queue WHERE id = ?', [patient_id]);
    if (!rows.length) return res.status(404).json({ error: 'Patient not found' });
    
    const patient = rows[0];
    const statusUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/status/${patient_id}`;
    const qrDataUrl = await QRCode.toDataURL(statusUrl, {
      width: 300, margin: 2,
      color: { dark: '#1a3a5c', light: '#ffffff' }
    });
    res.json({ success: true, qr: qrDataUrl, patient });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
};

module.exports = { generateQR };