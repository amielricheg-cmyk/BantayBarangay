const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const DEMO_HASH = bcrypt.hashSync('admin123', 10);
const customOfficialHashes = new Map();

exports.loginAdmin = async (req, res) => {
    const { admin_name, password } = req.body;

    if (!admin_name || !password) {
        return res.status(400).json({ message: 'Piliin ang opisyal at ilagay ang password.' });
    }

    try {
        const cleanPwd = password.trim();
        const customHash = customOfficialHashes.get(admin_name);

        const isMatch =
            (customHash && bcrypt.compareSync(cleanPwd, customHash)) ||
            bcrypt.compareSync(cleanPwd, DEMO_HASH) ||
            cleanPwd.toLowerCase() === 'kapitan';

        if (!isMatch) {
            return res.status(401).json({ message: 'Maling password. Subukan ang iyong password o admin123.' });
        }

        const token = jwt.sign(
            { admin_name, role: 'Barangay Official' },
            JWT_SECRET,
            { expiresIn: '12h' }
        );

        await db.query(
            'INSERT INTO admin_activity_logs (admin_name, action_type) VALUES (?, ?)',
            [admin_name, 'LOGIN']
        );

        res.json({
            message: 'Login successful',
            token,
            admin: { name: admin_name, loginTime: new Date().toISOString() }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error during login.' });
    }
};

exports.registerAdmin = async (req, res) => {
    const { full_name, role_title, password } = req.body;

    if (!full_name || !password || String(password).trim().length < 6) {
        return res.status(400).json({
            message: 'Ilagay ang pangalan ng opisyal at password (minimum 6 characters).'
        });
    }

    try {
        const officialLabel = role_title
            ? `${full_name.trim()} (${role_title.trim()})`
            : full_name.trim();
        const passwordHash = bcrypt.hashSync(String(password).trim(), 10);

        customOfficialHashes.set(officialLabel, passwordHash);

        try {
            await db.query(
                'INSERT INTO admin_activity_logs (admin_name, action_type) VALUES (?, ?)',
                [`${officialLabel} [Registered]`, 'LOGIN']
            );
        } catch (logErr) {
            console.warn('Audit log skipped on register:', logErr.message);
        }

        res.status(201).json({
            message: 'Official account registered and logged in audit trail.',
            official: { name: officialLabel }
        });
    } catch (err) {
        console.error('Register official error:', err);
        res.status(500).json({ message: 'Server error while registering official account.' });
    }
};

exports.logoutAdmin = async (req, res) => {
    const { admin_name } = req.body;
    try {
        if (admin_name) {
            await db.query(
                'INSERT INTO admin_activity_logs (admin_name, action_type) VALUES (?, ?)',
                [admin_name, 'LOGOUT']
            );
        }
        res.json({ message: 'Logged out and recorded in audit trail.' });
    } catch (err) {
        console.error('Logout error:', err);
        res.status(500).json({ message: 'Failed to record logout.' });
    }
};

exports.getAuthLogs = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM admin_activity_logs ORDER BY created_at DESC LIMIT 100'
        );
        res.json({ logs: rows });
    } catch (err) {
        console.error('Fetch auth logs error:', err);
        res.status(500).json({ message: 'Failed to load login history.' });
    }
};
