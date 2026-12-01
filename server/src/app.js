const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const commentRoutes = require('./routes/commentRoutes');
const requestRoutes = require('./routes/requestRoutes');

const app = express();

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.get('/', (req, res) => {
    res.json({ status: 'OK', service: 'Bantay-Barangay Secure MVC API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/comments', commentRoutes);
app.use('/api/requests', requestRoutes);

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Bantay-Barangay Secure MVC Server running on port ${PORT}`);
});
