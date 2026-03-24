const express = require('express');
const router = express.Router();
const { getDashboard, getQueueByDepartment, updatePatientStatus } = require('../controllers/adminController');

router.get('/dashboard', getDashboard);
router.get('/queue', getQueueByDepartment);
router.put('/patient', updatePatientStatus);

module.exports = router;