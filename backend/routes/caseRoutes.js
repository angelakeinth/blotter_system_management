import express from 'express';
import db from '../config/database.js';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import {
  getAllCases,
  getCaseById,
  createCase,
  updateCase,
  deleteCase,
  getDashboardStats,
  getAnalytics,
  getCaseReliefs,
  createReliefs
} from '../controllers/caseController.js';
import { verifyToken } from '../middleware/auth.js';
import { getCaseEvidences, uploadEvidence } from '../controllers/evidenceController.js';

const router = express.Router();

// Dashboard & Analytics
router.get('/dashboard/stats', verifyToken, getDashboardStats);
router.get('/analytics', verifyToken, getAnalytics);

// Case CRUD
router.get('/', verifyToken, getAllCases);
router.get('/:id', verifyToken, getCaseById);
router.post('/', verifyToken, createCase);
router.put('/:id', verifyToken, updateCase);
router.delete('/:id', verifyToken, deleteCase);

// =========================
// RELIEFS – FIXED
// =========================
router.get('/:id/reliefs', verifyToken, getCaseReliefs);
router.post('/:id/reliefs', verifyToken, createReliefs);
// =========================

// ---------------------------
// MULTER STORAGE FOR EVIDENCE UPLOAD
// ---------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = `uploads/cases/${req.params.caseId}`;
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `evidence_${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ storage });

// ---------------------------
// EVIDENCE ROUTES
// ---------------------------
router.get('/:caseId/evidences', verifyToken, getCaseEvidences);
router.post('/:caseId/evidences', verifyToken, upload.single('file'), uploadEvidence);

export default router;
