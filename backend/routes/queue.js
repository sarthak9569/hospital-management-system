const express = require('express');
const router = express.Router();

// In-memory storage (replace with database in production)
let queueData = [];
let queueCounter = 1000;

// Sample departments
const departments = [
  { id: 1, name: 'OPD - General Consultation', code: 'OPD-GC' },
  { id: 2, name: 'OPD - Cardiology', code: 'OPD-CAR' },
  { id: 3, name: 'OPD - Orthopedics', code: 'OPD-ORT' },
  { id: 4, name: 'General Consultation', code: 'GC' }
];

// Get available departments
router.get('/departments', (req, res) => {
  res.json(departments);
});

// Register patient and join queue
router.post('/register', (req, res) => {
  try {
    const { name, phoneNumber, department } = req.body;

    // Validation
    if (!name || !phoneNumber || !department) {
      return res.status(400).json({ 
        success: false, 
        message: 'All fields are required' 
      });
    }

    if (phoneNumber.length < 10) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid phone number' 
      });
    }

    // Generate queue number
    const queueNumber = `Q${queueCounter++}`;
    
    // Create patient record
    const patientRecord = {
      queueNumber,
      name,
      phoneNumber,
      department,
      registeredAt: new Date(),
      status: 'waiting'
    };

    queueData.push(patientRecord);

    res.status(201).json({
      success: true,
      message: 'Successfully registered!',
      data: {
        queueNumber,
        name,
        department,
        estimatedWaitTime: '15-20 minutes',
        registeredAt: patientRecord.registeredAt
      }
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed: ' + error.message 
    });
  }
});

// Get queue status by queue number
router.get('/status/:queueNumber', (req, res) => {
  const patient = queueData.find(p => p.queueNumber === req.params.queueNumber);
  
  if (!patient) {
    return res.status(404).json({ 
      success: false, 
      message: 'Queue number not found' 
    });
  }

  res.json({
    success: true,
    data: patient
  });
});

// Get all queue
router.get('/all', (req, res) => {
  res.json(queueData);
});

module.exports = router;