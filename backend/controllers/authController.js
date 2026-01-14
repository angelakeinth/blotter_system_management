import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import multer from 'multer';
import path from 'path';
/* 
  Registers a new user:
  - Checks if user exists
  - Hashes password
  - Stores user in database
  - Returns JWT token and user info
*/
export const register = async (req, res) => {
  try {
    const { username, email, password, firstName, lastName, role } = req.body;

    const [existingUsers] = await pool.execute(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [email, username]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      'INSERT INTO users (username, email, password, first_name, last_name, role) VALUES (?, ?, ?, ?, ?, ?)',
      [username, email, hashedPassword, firstName, lastName, role || 'Staff']
    );

    const token = jwt.sign(
      { id: result.insertId, username, email, role: role || 'Staff' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: result.insertId,
        username,
        email,
        firstName,
        lastName,
        role: role || 'Staff'
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/* 
  Logs in a user:
  - Verifies username/email and password
  - Returns JWT token and user info
*/
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const [users] = await pool.execute(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [username, username]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = users[0];
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/* 
  Retrieves the profile of the logged-in user:
  - Fetches user data from database by ID
  - Returns user profile info
*/
export const getProfile = async (req, res) => {
  const [users] = await pool.execute(
    'SELECT id, username, email, first_name, last_name, role, profile_pic, created_at FROM users WHERE id = ?',
    [req.user.id]
  );

  if (users.length === 0) return res.status(404).json({ message: 'User not found' });

  const user = users[0];
  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role,
    profilePic: user.profile_pic, // <-- include this
    createdAt: user.created_at
  });
};


/* 
  Updates the profile of the logged-in user:
  - Modifies first name, last name, and email
  - Returns updated user info
*/
export const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, email } = req.body;
    const userId = req.user.id;

    await pool.execute(
      'UPDATE users SET first_name = ?, last_name = ?, email = ? WHERE id = ?',
      [firstName, lastName, email, userId]
    );

    const [users] = await pool.execute(
      'SELECT id, username, email, first_name, last_name, role FROM users WHERE id = ?',
      [userId]
    );

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: users[0].id,
        username: users[0].username,
        email: users[0].email,
        firstName: users[0].first_name,
        lastName: users[0].last_name,
        role: users[0].role
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/* 
  Changes the password of the logged-in user:
  - Verifies current password
  - Hashes and updates new password in database
*/
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const [users] = await pool.execute('SELECT password FROM users WHERE id = ?', [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isValidPassword = await bcrypt.compare(currentPassword, users[0].password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
// Configure Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/profile'); // folder to save profile pics
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `user_${req.user.id}${ext}`); // filename like user_1.jpg
  }
});

export const uploadProfilePic = multer({ storage });

// Update profile with profile pic
export const updateProfileWithPic = async (req, res) => {
  try {
    const { firstName, lastName, email } = req.body;
    const userId = req.user.id;
    let profilePicPath = null;

    if (req.file) {
      profilePicPath = `/uploads/profile/${req.file.filename}`;
    }

    await pool.execute(
      'UPDATE users SET first_name = ?, last_name = ?, email = ?, profile_pic = COALESCE(?, profile_pic) WHERE id = ?',
      [firstName, lastName, email, profilePicPath, userId]
    );

    const [users] = await pool.execute(
      'SELECT id, username, email, first_name, last_name, role, profile_pic FROM users WHERE id = ?',
      [userId]
    );

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: users[0].id,
        username: users[0].username,
        email: users[0].email,
        firstName: users[0].first_name,
        lastName: users[0].last_name,
        role: users[0].role,
        profilePic: users[0].profile_pic
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};