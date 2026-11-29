const mysql = require('mysql2/promise');
require('dotenv').config();

const isCloudDb = process.env.DB_HOST && process.env.DB_HOST !== 'localhost' && process.env.DB_HOST !== '127.0.0.1';

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'bantay_barangay_db',
    waitForConnections: true,
    connectionLimit: 10,
    ...(isCloudDb ? { ssl: { rejectUnauthorized: false } } : {})
});

module.exports = db;
