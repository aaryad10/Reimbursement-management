import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authenticate, requireRole } from '../auth.js';

const router = express.Router();

// Get all users in company
router.get('/', authenticate, (req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, role, manager_id, is_manager_approver FROM users WHERE company_id = ?'
  ).all(req.user.company_id);
  res.json(users);
});

// Get managers only
router.get('/managers', authenticate, (req, res) => {
  const managers = db.prepare(
    "SELECT id, name, email FROM users WHERE company_id = ? AND role IN ('manager', 'admin')"
  ).all(req.user.company_id);
  res.json(managers);
});

// Create employee or manager (admin only)
router.post('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { name, email, password, role, manager_id, is_manager_approver } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Required fields missing' });

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const result = db.prepare(
      'INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(req.user.company_id, name, email, hashed, role || 'employee', manager_id || null, is_manager_approver ? 1 : 0);

    const user = db.prepare('SELECT id, name, email, role, manager_id, is_manager_approver FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update user role/manager (admin only)
router.put('/:id', authenticate, requireRole('admin'), (req, res) => {
  try {
    const { role, manager_id, is_manager_approver } = req.body;
    db.prepare(
      'UPDATE users SET role = ?, manager_id = ?, is_manager_approver = ? WHERE id = ? AND company_id = ?'
    ).run(role, manager_id || null, is_manager_approver ? 1 : 0, req.params.id, req.user.company_id);

    const user = db.prepare('SELECT id, name, email, role, manager_id, is_manager_approver FROM users WHERE id = ?').get(req.params.id);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete user (admin only)
router.delete('/:id', authenticate, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ? AND company_id = ?').run(req.params.id, req.user.company_id);
  res.json({ success: true });
});

export default router;