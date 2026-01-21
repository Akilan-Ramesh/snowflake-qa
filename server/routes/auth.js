import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../database.js';
import { generateToken, authenticateToken } from '../middleware/auth.js';
import { sendVerificationEmail, generateVerificationCode } from '../services/email.js';

const router = express.Router();

// Register new user (sends verification email)
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existingUser = db.prepare('SELECT id, email_verified FROM users WHERE username = ? OR email = ?').get(username, email);
    if (existingUser) {
      if (!existingUser.email_verified) {
        return res.status(400).json({
          success: false,
          error: 'Account exists but not verified. Please check your email or request a new code.',
          needsVerification: true,
          email
        });
      }
      return res.status(400).json({ success: false, error: 'Username or email already exists' });
    }

    // Hash password and create user (unverified)
    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (username, email, password, role, email_verified) VALUES (?, ?, ?, ?, ?)').run(
      username,
      email,
      hashedPassword,
      'user',
      0
    );

    // Generate verification code
    const code = generateVerificationCode();
    // Format as SQLite-compatible datetime (YYYY-MM-DD HH:MM:SS in UTC)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '').split('.')[0];

    // Save verification code
    db.prepare('INSERT INTO verification_codes (email, code, expires_at) VALUES (?, ?, ?)').run(
      email,
      code,
      expiresAt
    );

    // Create default user tags
    const userId = result.lastInsertRowid;
    const defaultTags = [
      { name: 'Completed', color: '#10B981' },
      { name: 'Needs Review', color: '#F59E0B' },
      { name: 'Memorized', color: '#8B5CF6' },
      { name: 'Difficult', color: '#EF4444' }
    ];
    const insertTag = db.prepare('INSERT INTO user_tags (user_id, name, color) VALUES (?, ?, ?)');
    for (const tag of defaultTags) {
      insertTag.run(userId, tag.name, tag.color);
    }

    // Send verification email
    try {
      const emailResult = await sendVerificationEmail(email, code);
      console.log('Email preview:', emailResult.previewUrl);
    } catch (emailError) {
      console.error('Failed to send email:', emailError);
      // Still continue - user can request resend
    }

    res.status(201).json({
      success: true,
      data: { email, userId: result.lastInsertRowid },
      message: 'Registration successful. Please check your email for verification code.',
      needsVerification: true
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Verify email with code
router.post('/verify', (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ success: false, error: 'Email and code are required' });
    }

    // Find valid verification code
    const verification = db.prepare(`
      SELECT * FROM verification_codes
      WHERE email = ? AND code = ? AND used = 0 AND expires_at > datetime('now')
      ORDER BY created_at DESC LIMIT 1
    `).get(email, code);

    if (!verification) {
      return res.status(400).json({ success: false, error: 'Invalid or expired verification code' });
    }

    // Mark code as used
    db.prepare('UPDATE verification_codes SET used = 1 WHERE id = ?').run(verification.id);

    // Verify user
    db.prepare('UPDATE users SET email_verified = 1 WHERE email = ?').run(email);

    // Get user and generate token
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    const token = generateToken(user);

    res.json({
      success: true,
      data: {
        user: { id: user.id, username: user.username, email: user.email, role: user.role },
        token
      },
      message: 'Email verified successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Resend verification code
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (user.email_verified) {
      return res.status(400).json({ success: false, error: 'Email already verified' });
    }

    // Generate new code
    const code = generateVerificationCode();
    // Format as SQLite-compatible datetime (YYYY-MM-DD HH:MM:SS in UTC)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '').split('.')[0];

    // Invalidate old codes
    db.prepare('UPDATE verification_codes SET used = 1 WHERE email = ?').run(email);

    // Save new code
    db.prepare('INSERT INTO verification_codes (email, code, expires_at) VALUES (?, ?, ?)').run(
      email,
      code,
      expiresAt
    );

    // Send email
    try {
      const emailResult = await sendVerificationEmail(email, code);
      console.log('Email preview:', emailResult.previewUrl);
    } catch (emailError) {
      console.error('Failed to send email:', emailError);
    }

    res.json({
      success: true,
      message: 'Verification code sent'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Login
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'Username and password required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const validPassword = bcrypt.compareSync(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Check if email is verified
    if (!user.email_verified) {
      return res.status(403).json({
        success: false,
        error: 'Please verify your email before logging in',
        needsVerification: true,
        email: user.email
      });
    }

    const token = generateToken(user);

    res.json({
      success: true,
      data: {
        user: { id: user.id, username: user.username, email: user.email, role: user.role },
        token
      },
      message: 'Login successful'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get current user
router.get('/me', authenticateToken, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, email, role, email_verified, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
