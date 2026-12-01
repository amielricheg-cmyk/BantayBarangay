const db = require('../config/db');

const formatRequestRow = (row) => ({
    id: row.id,
    refCode: row.ref_code,
    fullName: row.full_name,
    purokAddress: row.purok_address,
    priorityCategory: row.priority_category || 'Regular',
    isPriority: Boolean(row.is_priority),
    docType: row.doc_type,
    purpose: row.purpose || 'Official Transaction',
    specificDetails: row.specific_details || '',
    pickupDate: row.pickup_date,
    pickupTimeSlot: row.pickup_time_slot,
    status: row.status || 'On Process',
    createdAt: row.created_at
});

exports.getAllRequests = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM document_requests ORDER BY created_at DESC'
        );
        res.json({ requests: rows.map(formatRequestRow) });
    } catch (err) {
        console.error('Get document requests error:', err);
        res.status(500).json({ message: 'Failed to fetch document requests.' });
    }
};

exports.createRequest = async (req, res) => {
    const {
        refCode,
        fullName,
        purokAddress,
        priorityCategory = 'Regular',
        isPriority = false,
        docType,
        purpose = 'Official Transaction',
        specificDetails = '',
        pickupDate,
        pickupTimeSlot
    } = req.body;

    if (!fullName || !purokAddress || !docType || !pickupDate || !pickupTimeSlot) {
        return res.status(400).json({ message: 'Incomplete document request fields.' });
    }

    const finalRefCode =
        refCode || `BM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const priorityFlag = Boolean(isPriority || priorityCategory !== 'Regular') ? 1 : 0;

    try {
        const [result] = await db.query(
            `INSERT INTO document_requests
            (ref_code, full_name, purok_address, priority_category, is_priority, doc_type, purpose, specific_details, pickup_date, pickup_time_slot, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'On Process')`,
            [
                finalRefCode,
                String(fullName).trim(),
                String(purokAddress).trim(),
                priorityCategory,
                priorityFlag,
                docType,
                purpose,
                specificDetails,
                pickupDate,
                pickupTimeSlot
            ]
        );

        const [rows] = await db.query(
            'SELECT * FROM document_requests WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Document request submitted.',
            request: rows[0] ? formatRequestRow(rows[0]) : null
        });
    } catch (err) {
        console.error('Create document request error:', err);
        res.status(500).json({ message: 'Failed to submit document request.' });
    }
};

exports.updateRequestStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['On Process', 'Ready for Pickup', 'Picked Up'];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid request status.' });
    }

    try {
        const [existing] = await db.query(
            'SELECT id, ref_code, full_name FROM document_requests WHERE id = ?',
            [id]
        );
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Document request not found.' });
        }

        await db.query(
            'UPDATE document_requests SET status = ? WHERE id = ?',
            [status, id]
        );

        try {
            await db.query(
                'INSERT INTO audit_logs (action_type, description, performed_by) VALUES (?, ?, ?)',
                [
                    'UPDATE',
                    `Updated document request ${existing[0].ref_code} (${existing[0].full_name}) to "${status}"`,
                    req.admin?.admin_name || 'Admin'
                ]
            );
        } catch (logErr) {
            console.warn('Audit log skipped on doc status update:', logErr.message);
        }

        const [rows] = await db.query('SELECT * FROM document_requests WHERE id = ?', [id]);
        res.json({
            message: 'Request status updated.',
            request: rows[0] ? formatRequestRow(rows[0]) : null
        });
    } catch (err) {
        console.error('Update document request status error:', err);
        res.status(500).json({ message: 'Failed to update request status.' });
    }
};
