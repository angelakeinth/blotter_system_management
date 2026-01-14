import pool from '../config/database.js';
import { createNotification } from '../utils/notificationHelper.js';
import fs from 'fs';
import path from 'path';
// Helper function to detect correct respondent column
let respondentColumnCache = null;
const getRespondentColumn = async () => {
  if (respondentColumnCache) return respondentColumnCache;

  try {
    const [respondentCheck] = await pool.execute(
      `SELECT COLUMN_NAME 
       FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() 
       AND TABLE_NAME = 'cases' 
       AND COLUMN_NAME = 'respondent_name'`
    );

    if (respondentCheck.length > 0) {
      respondentColumnCache = 'respondent_name';
    } else {
      const [accusedCheck] = await pool.execute(
        `SELECT COLUMN_NAME 
         FROM information_schema.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'cases' 
         AND COLUMN_NAME = 'accused_name'`
      );
      respondentColumnCache = accusedCheck.length > 0 ? 'accused_name' : 'accused_name';
      if (!accusedCheck.length) console.warn('Warning: No respondent_name or accused_name column found');
    }
  } catch (error) {
    console.error('Error checking column names:', error);
    respondentColumnCache = 'accused_name';
  }

  return respondentColumnCache;
};

// ===============================
// GET ALL CASES
// ===============================
export const getAllCases = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const columnType = await getRespondentColumn();
    const nameCol = columnType === 'respondent_name' ? 'respondent_name' : 'accused_name';
    const addressCol = columnType === 'respondent_name' ? 'respondent_address' : 'accused_address';
    const contactCol = columnType === 'respondent_name' ? 'respondent_contact' : 'accused_contact';

    let query = `
      SELECT 
        id,
        case_number,
        complainant_name,
        complainant_address,
        complainant_contact,
        ${nameCol} AS respondent_name,
        ${addressCol} AS respondent_address,
        ${contactCol} AS respondent_contact,
        incident_date,
        incident_location,
        incident_description,
        nature_of_case,
        date_initial_hearing,
        status,
        created_at,
        created_by
      FROM cases
      WHERE 1=1
    `;

    const params = [];

    if (search) {
      query += ` AND (
        case_number LIKE ? OR
        complainant_name LIKE ? OR
        ${nameCol} LIKE ?
      )`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [cases] = await pool.execute(query, params);

    const countQuery = `
      SELECT COUNT(*) as total
      FROM cases
      WHERE 1=1
      ${search ? ` AND (case_number LIKE ? OR complainant_name LIKE ? OR ${nameCol} LIKE ?)` : ''}
      ${status ? ' AND status = ?' : ''}
    `;

    const countParams = [];
    if (search) {
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }
    if (status) countParams.push(status);

    const [countResult] = await pool.execute(countQuery, countParams);

    res.json({
      cases,
      total: countResult[0].total,
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get all cases error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===============================
// GET CASE BY ID
// ===============================
export const getCaseById = async (req, res) => {
  try {
    const { id } = req.params;

    const columnType = await getRespondentColumn();
    const nameCol = columnType === 'respondent_name' ? 'respondent_name' : 'accused_name';
    const addressCol = columnType === 'respondent_name' ? 'respondent_address' : 'accused_address';
    const contactCol = columnType === 'respondent_name' ? 'respondent_contact' : 'accused_contact';

    const [cases] = await pool.execute(
      `SELECT 
        id,
        case_number,
        complainant_name,
        complainant_address,
        complainant_contact,
        ${nameCol} AS respondent_name,
        ${addressCol} AS respondent_address,
        ${contactCol} AS respondent_contact,
        incident_date,
        incident_location,
        incident_description,
        nature_of_case,
        date_initial_hearing,
        status,
        created_at,
        created_by
      FROM cases WHERE id = ?`,
      [id]
    );

    if (!cases.length) return res.status(404).json({ message: 'Case not found' });

    res.json(cases[0]);
  } catch (error) {
    console.error('Get case by id error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===============================
// CREATE CASE
// ===============================
export const createCase = async (req, res) => {
  try {
    const {
      complainantName,
      complainantAddress,
      complainantContact,
      respondentName,
      respondentAddress,
      respondentContact,
      incidentDate,
      incidentLocation,
      incidentDescription,
      natureOfCase,
      dateInitialHearing
    } = req.body;

    if (!complainantName || !respondentName || !incidentDate) {
      return res.status(400).json({
        message: 'Complainant, Respondent, and Incident Date are required.'
      });
    }

    // ===============================
    // Generate case number (YEAR-001)
    // ===============================
    const currentYear = new Date().getFullYear();

    const [lastCase] = await pool.execute(
      'SELECT case_number FROM cases WHERE case_number LIKE ? ORDER BY id DESC LIMIT 1',
      [`${currentYear}-%`]
    );

    let newNumber = '001';
    if (lastCase.length) {
      const lastNum = parseInt(lastCase[0].case_number.split('-')[1]) || 0;
      newNumber = String(lastNum + 1).padStart(3, '0');
    }

    const caseNumber = `${currentYear}-${newNumber}`;

    // ===============================
    // Dynamic respondent column
    // ===============================
    const columnType = await getRespondentColumn();
    const nameCol = columnType === 'respondent_name' ? 'respondent_name' : 'accused_name';
    const addressCol = columnType === 'respondent_name' ? 'respondent_address' : 'accused_address';
    const contactCol = columnType === 'respondent_name' ? 'respondent_contact' : 'accused_contact';

    // ===============================
    // Insert case
    // ===============================
    const [result] = await pool.execute(
      `INSERT INTO cases (
        case_number,
        complainant_name, complainant_address, complainant_contact,
        ${nameCol}, ${addressCol}, ${contactCol},
        incident_date, incident_location, incident_description,
        nature_of_case, date_initial_hearing, status, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        caseNumber,
        complainantName,
        complainantAddress || null,
        complainantContact || null,
        respondentName,
        respondentAddress || null,
        respondentContact || null,
        incidentDate,
        incidentLocation || null,
        incidentDescription || null,
        natureOfCase || null,
        dateInitialHearing || null,
        'Pending',
        req.user.id
      ]
    );

    // ===============================
    // 🔔 CREATE NOTIFICATION (FIXED)
    // ===============================
    await createNotification({
      userId: req.user.id, // ✅ FIX
      type: 'case_created',
      relatedId: result.insertId,
      title: 'New Case Created',
      message: `Case ${caseNumber} has been created.`
    });

    // ===============================
    // Return created case
    // ===============================
    const [newCase] = await pool.execute(
      `SELECT 
        id,
        case_number,
        complainant_name,
        complainant_address,
        complainant_contact,
        ${nameCol} AS respondent_name,
        ${addressCol} AS respondent_address,
        ${contactCol} AS respondent_contact,
        incident_date,
        incident_location,
        incident_description,
        nature_of_case,
        date_initial_hearing,
        status,
        created_at,
        created_by
      FROM cases WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json(newCase[0]); // ✅ ONLY ONE RESPONSE
  } catch (error) {
    console.error('Create case error:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};


// ===============================
// UPDATE CASE
// ===============================
export const updateCase = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      complainantName,
      complainantAddress,
      complainantContact,
      respondentName,
      respondentAddress,
      respondentContact,
      incidentDate,
      incidentLocation,
      incidentDescription,
      natureOfCase,
      dateInitialHearing,
      status
    } = req.body;

    const columnType = await getRespondentColumn();
    const nameCol = columnType === 'respondent_name' ? 'respondent_name' : 'accused_name';
    const addressCol = columnType === 'respondent_name' ? 'respondent_address' : 'accused_address';
    const contactCol = columnType === 'respondent_name' ? 'respondent_contact' : 'accused_contact';

    // 🔍 Get current status FIRST
    const [[existingCase]] = await pool.execute(
      'SELECT status FROM cases WHERE id = ?',
      [id]
    );

    if (!existingCase) {
      return res.status(404).json({ message: 'Case not found' });
    }

    const updateFields = [];
    const params = [];

    if (complainantName !== undefined) { updateFields.push('complainant_name = ?'); params.push(complainantName || null); }
    if (complainantAddress !== undefined) { updateFields.push('complainant_address = ?'); params.push(complainantAddress || null); }
    if (complainantContact !== undefined) { updateFields.push('complainant_contact = ?'); params.push(complainantContact || null); }
    if (respondentName !== undefined) { updateFields.push(`${nameCol} = ?`); params.push(respondentName || null); }
    if (respondentAddress !== undefined) { updateFields.push(`${addressCol} = ?`); params.push(respondentAddress || null); }
    if (respondentContact !== undefined) { updateFields.push(`${contactCol} = ?`); params.push(respondentContact || null); }
    if (incidentDate !== undefined) { updateFields.push('incident_date = ?'); params.push(incidentDate || null); }
    if (incidentLocation !== undefined) { updateFields.push('incident_location = ?'); params.push(incidentLocation || null); }
    if (incidentDescription !== undefined) { updateFields.push('incident_description = ?'); params.push(incidentDescription || null); }
    if (natureOfCase !== undefined) { updateFields.push('nature_of_case = ?'); params.push(natureOfCase || null); }
    if (dateInitialHearing !== undefined) { updateFields.push('date_initial_hearing = ?'); params.push(dateInitialHearing || null); }
    if (status !== undefined) { updateFields.push('status = ?'); params.push(status); }

    if (!updateFields.length) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    params.push(id);
    await pool.execute(
      `UPDATE cases SET ${updateFields.join(', ')} WHERE id = ?`,
      params
    );

    // 🔔 Create notification ONLY if status changed
    if (status !== undefined && status !== existingCase.status) {
      await createNotification({
        userId: req.user.id,
        type: 'status_updated',
        relatedId: id,
        title: 'Case Status Updated',
        message: `Case status changed from ${existingCase.status} to ${status}`
      });
    }

    const [updatedCase] = await pool.execute(
      `SELECT 
        id,
        case_number,
        complainant_name,
        complainant_address,
        complainant_contact,
        ${nameCol} AS respondent_name,
        ${addressCol} AS respondent_address,
        ${contactCol} AS respondent_contact,
        incident_date,
        incident_location,
        incident_description,
        nature_of_case,
        date_initial_hearing,
        status,
        created_at,
        created_by
      FROM cases WHERE id = ?`,
      [id]
    );

    res.json(updatedCase[0]); // ✅ ONE RESPONSE
  } catch (error) {
    console.error('Update case error:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message
    });
  }
};

// ===============================
// DELETE CASE
// ===============================
export const deleteCase = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute('DELETE FROM cases WHERE id = ?', [id]);
    res.json({ message: 'Case deleted successfully' });
  } catch (error) {
    console.error('Delete case error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===============================
// DASHBOARD STATS
// ===============================
export const getDashboardStats = async (req, res) => {
  try {
    const [totalCases] = await pool.execute('SELECT COUNT(*) as total FROM cases');
    const [pendingCases] = await pool.execute("SELECT COUNT(*) as total FROM cases WHERE status = 'Pending'");
    const [openCases] = await pool.execute("SELECT COUNT(*) as total FROM cases WHERE status = 'Open'");
    const [closedCases] = await pool.execute("SELECT COUNT(*) as total FROM cases WHERE status = 'Closed'");

    const columnType = await getRespondentColumn();
    const nameCol = columnType === 'respondent_name' ? 'respondent_name' : 'accused_name';
    const addressCol = columnType === 'respondent_name' ? 'respondent_address' : 'accused_address';
    const contactCol = columnType === 'respondent_name' ? 'respondent_contact' : 'accused_contact';

    const [recentCases] = await pool.execute(`
      SELECT 
        id,
        case_number,
        complainant_name,
        complainant_address,
        complainant_contact,
        ${nameCol} AS respondent_name,
        ${addressCol} AS respondent_address,
        ${contactCol} AS respondent_contact,
        incident_date,
        incident_location,
        incident_description,
        nature_of_case,
        date_initial_hearing,
        status,
        created_at,
        created_by
      FROM cases ORDER BY created_at DESC LIMIT 5
    `);

    res.json({
      total: totalCases[0].total,
      pending: pendingCases[0].total,
      open: openCases[0].total,
      closed: closedCases[0].total,
      recentCases
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===============================
// ANALYTICS
// ===============================
export const getAnalytics = async (req, res) => {
  try {
    const [statusDist] = await pool.execute('SELECT status, COUNT(*) as count FROM cases GROUP BY status');
    const [monthlyStats] = await pool.execute(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as count
      FROM cases
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month DESC
      LIMIT 12
    `);
    res.json({ statusDistribution: statusDist, monthlyStatistics: monthlyStats });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===============================
// RELIEFS
// ===============================
export const createReliefs = async (req, res) => {
  try {
    const caseId = req.params.id;
    const { relief, relief_text, description, text } = req.body;

    const reliefValue = relief || relief_text || description || text;
    if (!reliefValue || reliefValue.trim() === '') {
      return res.status(400).json({ message: 'Relief text is required' });
    }

    const [result] = await pool.execute(
      'INSERT INTO reliefs (case_id, description) VALUES (?, ?)',
      [caseId, reliefValue.trim()]
    );

    const [newRelief] = await pool.execute(
      'SELECT id, case_id, description, created_at FROM reliefs WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(newRelief[0]);
  } catch (error) {
    console.error('Error creating relief:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===============================
// GET RELIEFS
// ===============================
export const getCaseReliefs = async (req, res) => {
  try {
    const caseId = req.params.id;

    const [reliefs] = await pool.execute(
      'SELECT id, description, created_at FROM reliefs WHERE case_id = ?',
      [caseId]
    );

    res.json(Array.isArray(reliefs) ? reliefs : []);
  } catch (error) {
    console.error('Error fetching reliefs:', error);
    res.status(500).json({ message: 'Server error fetching reliefs' });
  }
};
export const getCaseEvidences = async (req, res) => {
  const { caseId } = req.params;

  const [rows] = await db.query(
    'SELECT * FROM case_evidences WHERE case_id = ? ORDER BY uploaded_at DESC',
    [caseId]
  );

  res.json(rows.map(r => ({
    ...r,
    file_url: `/uploads/${r.file_path}`
  })));
};

export const uploadEvidence = async (req, res) => {
  const { caseId } = req.params;
  const { remarks } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  // 🔒 Case validation (important)
  const [[caseRow]] = await db.query(
    'SELECT status, date_initial_hearing FROM cases WHERE id = ?',
    [caseId]
  );

  if (!caseRow) return res.status(404).json({ message: 'Case not found' });

  if (!caseRow.date_initial_hearing || new Date() < new Date(caseRow.date_initial_hearing)) {
    return res.status(403).json({ message: 'Hearing not started' });
  }

  if (['Guilty', 'Closed', 'Resolved'].includes(caseRow.status)) {
    return res.status(403).json({ message: 'Case already finalized' });
  }

  const fileType = req.file.mimetype.startsWith('image')
    ? 'photo'
    : 'document';

  await db.query(`
    INSERT INTO case_evidences
    (case_id, file_name, file_path, file_type, remarks, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [
    caseId,
    req.file.originalname,
    req.file.path.replace('uploads/', ''),
    fileType,
    remarks,
    req.user.id
  ]);

  res.json({ message: 'Evidence uploaded successfully' });
};
