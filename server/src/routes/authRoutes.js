const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/login', authController.loginAdmin);
router.post('/register', authController.registerAdmin);
router.post('/logout', authController.logoutAdmin);
router.get('/logs', authController.getAuthLogs);
router.get('/officials', authController.getOfficials);
router.put('/officials/:id', authController.updateOfficial);

module.exports = router;
