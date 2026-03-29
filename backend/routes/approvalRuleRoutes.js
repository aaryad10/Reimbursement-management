import express from 'express';
import db from '../db.js';
import { authenticate, requireRole } from '../auth.js';

const router = express.Router();

// Get all rules
router.get('/', authenticate, (req, res) => {
  const rules = db.prepare('SELECT * FROM approval_rules WHERE company_id = ?').all(req.user.company_id);
  const result = rules.map(rule => {
    const steps = db.prepare(
      `SELECT ars.*, u.name, u.email FROM approval_rule_steps ars
       JOIN users u ON ars.approver_id = u.id
       WHERE ars.rule_id = ? ORDER BY ars.step_order`
    ).all(rule.id);
    return { ...rule, steps };
  });
  res.json(result);
});

// Create rule (admin only)
router.post('/', authenticate, requireRole('admin'), (req, res) => {
  try {
    const { name, rule_type, percentage_threshold, specific_approver_id, steps } = req.body;
    // rule_type: 'sequential' | 'percentage' | 'specific' | 'hybrid'

    const rule = db.prepare(
      'INSERT INTO approval_rules (company_id, name, rule_type, percentage_threshold, specific_approver_id) VALUES (?, ?, ?, ?, ?)'
    ).run(req.user.company_id, name, rule_type || 'sequential', percentage_threshold || null, specific_approver_id || null);

    if (steps && steps.length > 0) {
      const insertStep = db.prepare(
        'INSERT INTO approval_rule_steps (rule_id, approver_id, step_order) VALUES (?, ?, ?)'
      );
      steps.forEach((step, idx) => {
        insertStep.run(rule.lastInsertRowid, step.approver_id, idx + 1);
      });
    }

    const created = db.prepare('SELECT * FROM approval_rules WHERE id = ?').get(rule.lastInsertRowid);
    const createdSteps = db.prepare(
      `SELECT ars.*, u.name FROM approval_rule_steps ars JOIN users u ON ars.approver_id = u.id WHERE ars.rule_id = ? ORDER BY ars.step_order`
    ).all(rule.lastInsertRowid);

    res.json({ ...created, steps: createdSteps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete rule
router.delete('/:id', authenticate, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM approval_rule_steps WHERE rule_id = ?').run(req.params.id);
  db.prepare('DELETE FROM approval_rules WHERE id = ? AND company_id = ?').run(req.params.id, req.user.company_id);
  res.json({ success: true });
});

export default router;