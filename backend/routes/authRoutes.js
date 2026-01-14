// authRoutes.js
import express from 'express';
import { 
  register, 
  login, 
  getProfile, 
  updateProfileWithPic, 
  changePassword, 
  uploadProfilePic
} from '../controllers/authController.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', verifyToken, getProfile);

// NEW route for profile + picture
router.put('/profile', verifyToken, uploadProfilePic.single('profilePic'), updateProfileWithPic);

router.put('/change-password', verifyToken, changePassword);

export default router;
