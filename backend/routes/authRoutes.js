import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { generateToken, authenticate } from '../auth.js';

const router = express.Router();

// Signup - auto creates company + admin
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, company_name, country, currency } = req.body;
    if (!name || !email || !password || !company_name) {
      return res.status(400).json({ error: 'All fields required' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });

    // Auto-create company
    const company = db.prepare(
      'INSERT INTO companies (name, currency, country) VALUES (?, ?, ?)'
    ).run(company_name, currency || 'USD', country || 'US');

    const hashed = await bcrypt.hash(password, 10);
    const user = db.prepare(
      'INSERT INTO users (company_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)'
    ).run(company.lastInsertRowid, name, email, hashed, 'admin');

    const newUser = db.prepare('SELECT id, name, email, role, company_id FROM users WHERE id = ?').get(user.lastInsertRowid);
    const token = generateToken(newUser);

    res.json({ token, user: newUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: 'Invalid credentials' });

    const token = generateToken(user);
    const { password: _, ...userWithoutPass } = user;
    res.json({ token, user: userWithoutPass });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user
router.get('/me', authenticate, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, company_id, manager_id, is_manager_approver FROM users WHERE id = ?').get(req.user.id);
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(user.company_id);
  res.json({ user, company });
});

export default router;