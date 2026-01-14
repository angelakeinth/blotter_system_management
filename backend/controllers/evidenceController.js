import db from '../config/database.js';

/**
 * GET /api/cases/:caseId/evidences
 */
export const getCaseEvidences = async (req, res) => {
  try {
    const { caseId } = req.params;

    const [rows] = await db.query(
      `SELECT 
        id,
        case_id,
        file_name,
        file_path,
        file_type,
        remarks,
        uploaded_by,
        uploaded_at
       FROM case_evidences
       WHERE case_id = ?
       ORDER BY uploaded_at DESC`,
      [caseId]
    );

    res.json(
      rows.map(row => ({
        ...row,
        file_url: `/uploads/${row.file_path}`
      }))
    );
  } catch (err) {
    console.error('Error fetching evidences:', err);
    res.status(500).json({ message: 'Failed to fetch evidences' });
  }
};

/**
 * POST /api/cases/:caseId/evidences
 */
export const uploadEvidence = async (req, res) => {
  try {
    const { caseId } = req.params;
    const { remarks } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const [[caseRow]] = await db.query(
      'SELECT status, date_initial_hearing FROM cases WHERE id = ?',
      [caseId]
    );

    if (!caseRow) {
      return res.status(404).json({ message: 'Case not found' });
    }

    // ✅ First hearing check
    if (
      !caseRow.date_initial_hearing ||
      new Date() < new Date(caseRow.date_initial_hearing)
    ) {
      return res.status(403).json({
        message: 'Evidence upload allowed only after first hearing'
      });
    }

    // ✅ Finalized case check
    if (['Guilty', 'Closed', 'Archived', 'Resolved'].includes(caseRow.status)) {
      return res.status(403).json({
        message: 'Case already finalized'
      });
    }

    const fileType = req.file.mimetype.startsWith('image')
      ? 'photo'
      : 'document';

    await db.query(
      `INSERT INTO case_evidences
       (case_id, file_name, file_path, file_type, remarks, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        caseId,
        req.file.originalname,
        req.file.path.replace('uploads/', ''),
        fileType,
        remarks || null,
        req.user?.id || null
      ]
    );

    res.json({ message: 'Evidence uploaded successfully' });
  } catch (err) {
    console.error('Error uploading evidence:', err);
    res.status(500).json({ message: 'Failed to upload evidence' });
  }
};
