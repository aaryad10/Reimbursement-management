import express from 'express';
import db from '../db.js';
import { authenticate, requireRole } from '../auth.js';

const router = express.Router();

// Helper: process approval workflow after an action
function processApprovalWorkflow(expenseId) {
  const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);
  if (!expense || !expense.approval_rule_id) return;

  const rule = db.prepare('SELECT * FROM approval_rules WHERE id = ?').get(expense.approval_rule_id);
  if (!rule) return;

  const allApprovals = db.prepare('SELECT * FROM approvals WHERE expense_id = ?').all(expenseId);
  const approved = allApprovals.filter(a => a.status === 'approved');
  const rejected = allApprovals.filter(a => a.status === 'rejected');

  if (rejected.length > 0) {
    db.prepare("UPDATE expenses SET status = 'rejected' WHERE id = ?").run(expenseId);
    return;
  }

  if (rule.rule_type === 'sequential') {
    const steps = db.prepare('SELECT * FROM approval_rule_steps WHERE rule_id = ? ORDER BY step_order').all(rule.id);
    const currentApproval = allApprovals.find(a => a.status === 'pending');
    if (!currentApproval) {
      if (approved.length === steps.length) {
        db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
      }
      return;
    }
    const currentStep = allApprovals.filter(a => a.status === 'approved').length;
    if (currentStep < steps.length) {
      const nextStep = steps[currentStep];
      if (nextStep) {
        db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, ?, 'pending')")
          .run(expenseId, nextStep.approver_id, nextStep.step_order);
        db.prepare('UPDATE expenses SET current_step = ? WHERE id = ?').run(currentStep + 1, expenseId);
      }
    }
    if (approved.length === steps.length) {
      db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
    }
  } else if (rule.rule_type === 'percentage') {
    const steps = db.prepare('SELECT * FROM approval_rule_steps WHERE rule_id = ?').all(rule.id);
    const threshold = rule.percentage_threshold || 60;
    const pct = (approved.length / steps.length) * 100;
    if (pct >= threshold) {
      db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
    }
  } else if (rule.rule_type === 'specific') {
    if (rule.specific_approver_id) {
      const specificApproved = approved.find(a => a.approver_id === rule.specific_approver_id);
      if (specificApproved) {
        db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
      }
    }
  } else if (rule.rule_type === 'hybrid') {
    const steps = db.prepare('SELECT * FROM approval_rule_steps WHERE rule_id = ?').all(rule.id);
    const threshold = rule.percentage_threshold || 60;
    const pct = (approved.length / steps.length) * 100;
    const specificApproved = rule.specific_approver_id
      ? approved.find(a => a.approver_id === rule.specific_approver_id)
      : null;
    if (pct >= threshold || specificApproved) {
      db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
    }
  }
}

// Submit expense (employee)
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, amount, currency, amount_in_company_currency, category, description, expense_date, approval_rule_id } = req.body;

    const expense = db.prepare(
      `INSERT INTO expenses (company_id, employee_id, title, amount, currency, amount_in_company_currency, category, description, expense_date, approval_rule_id, status, current_step)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)`
    ).run(req.user.company_id, req.user.id, title, amount, currency, amount_in_company_currency || amount, category, description, expense_date, approval_rule_id || null);

    const expenseId = expense.lastInsertRowid;

    const employee = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

    if (employee.manager_id && employee.is_manager_approver) {
      // Manager approves first
      db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, 0, 'pending')")
        .run(expenseId, employee.manager_id);
    } else if (approval_rule_id) {
      const rule = db.prepare('SELECT * FROM approval_rules WHERE id = ?').get(approval_rule_id);

      if (rule && (rule.rule_type === 'specific' || rule.rule_type === 'hybrid') && rule.specific_approver_id) {
        // For specific/hybrid rules, insert pending approval for the specific approver
        db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, 1, 'pending')")
          .run(expenseId, rule.specific_approver_id);
        db.prepare('UPDATE expenses SET current_step = 1 WHERE id = ?').run(expenseId);
      } else {
        // For sequential/percentage rules, start with first step
        const firstStep = db.prepare(
          'SELECT * FROM approval_rule_steps WHERE rule_id = ? ORDER BY step_order LIMIT 1'
        ).get(approval_rule_id);
        if (firstStep) {
          db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, ?, 'pending')")
            .run(expenseId, firstStep.approver_id, firstStep.step_order);
          db.prepare('UPDATE expenses SET current_step = 1 WHERE id = ?').run(expenseId);
        } else {
          // No steps defined, fall back to admin approval
          const admin = db.prepare("SELECT * FROM users WHERE company_id = ? AND role = 'admin' LIMIT 1").get(req.user.company_id);
          if (admin) {
            db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, 1, 'pending')")
              .run(expenseId, admin.id);
            db.prepare('UPDATE expenses SET current_step = 1 WHERE id = ?').run(expenseId);
          }
        }
      }
    } else {
      // No rule selected — assign to admin by default
      const admin = db.prepare("SELECT * FROM users WHERE company_id = ? AND role = 'admin' LIMIT 1").get(req.user.company_id);
      if (admin) {
        db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, 1, 'pending')")
          .run(expenseId, admin.id);
        db.prepare('UPDATE expenses SET current_step = 1 WHERE id = ?').run(expenseId);
      }
    }

    const result = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get my expenses (employee)
router.get('/my', authenticate, (req, res) => {
  const expenses = db.prepare(
    `SELECT e.*, u.name as employee_name 
     FROM expenses e JOIN users u ON e.employee_id = u.id
     WHERE e.employee_id = ? ORDER BY e.created_at DESC`
  ).all(req.user.id);

  const result = expenses.map(exp => {
    const approvals = db.prepare(
      `SELECT a.*, u.name as approver_name FROM approvals a JOIN users u ON a.approver_id = u.id WHERE a.expense_id = ? ORDER BY a.step_order`
    ).all(exp.id);
    return { ...exp, approvals };
  });

  res.json(result);
});

// Get expenses pending MY approval (manager/admin)
router.get('/pending-approval', authenticate, (req, res) => {
  const pendingApprovals = db.prepare(
    `SELECT a.*, e.title, e.amount, e.currency, e.amount_in_company_currency, e.category, e.description, e.expense_date, e.status as expense_status,
            u.name as employee_name, u.email as employee_email
     FROM approvals a
     JOIN expenses e ON a.expense_id = e.id
     JOIN users u ON e.employee_id = u.id
     WHERE a.approver_id = ? AND a.status = 'pending'
     ORDER BY a.created_at DESC`
  ).all(req.user.id);
  res.json(pendingApprovals);
});

// Get all expenses in company (admin/manager)
router.get('/all', authenticate, requireRole('admin', 'manager'), (req, res) => {
  let expenses;
  if (req.user.role === 'admin') {
    expenses = db.prepare(
      `SELECT e.*, u.name as employee_name FROM expenses e JOIN users u ON e.employee_id = u.id
       WHERE e.company_id = ? ORDER BY e.created_at DESC`
    ).all(req.user.company_id);
  } else {
    expenses = db.prepare(
      `SELECT e.*, u.name as employee_name FROM expenses e JOIN users u ON e.employee_id = u.id
       WHERE e.company_id = ? AND u.manager_id = ? ORDER BY e.created_at DESC`
    ).all(req.user.company_id, req.user.id);
  }

  const result = expenses.map(exp => {
    const approvals = db.prepare(
      `SELECT a.*, u.name as approver_name FROM approvals a JOIN users u ON a.approver_id = u.id WHERE a.expense_id = ? ORDER BY a.step_order`
    ).all(exp.id);
    return { ...exp, approvals };
  });

  res.json(result);
});

// Approve or reject expense
router.put('/:expenseId/action', authenticate, (req, res) => {
  try {
    const { action, comment } = req.body;
    const { expenseId } = req.params;

    const approval = db.prepare(
      "SELECT * FROM approvals WHERE expense_id = ? AND approver_id = ? AND status = 'pending'"
    ).get(expenseId, req.user.id);

    if (!approval) return res.status(404).json({ error: 'No pending approval found for you' });

    db.prepare("UPDATE approvals SET status = ?, comment = ?, acted_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(action, comment || null, approval.id);

    const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);

    if (action === 'rejected') {
      db.prepare("UPDATE expenses SET status = 'rejected' WHERE id = ?").run(expenseId);
    } else if (expense.approval_rule_id) {
      const rule = db.prepare('SELECT * FROM approval_rules WHERE id = ?').get(expense.approval_rule_id);
      const allApprovals = db.prepare('SELECT * FROM approvals WHERE expense_id = ?').all(expenseId);
      const approved = allApprovals.filter(a => a.status === 'approved');

      if (rule.rule_type === 'sequential') {
        const steps = db.prepare('SELECT * FROM approval_rule_steps WHERE rule_id = ? ORDER BY step_order').all(rule.id);
        if (approved.length >= steps.length) {
          db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
        } else {
          const nextStepOrder = expense.current_step + 1;
          const nextStep = steps.find(s => s.step_order === nextStepOrder);
          if (nextStep) {
            db.prepare("INSERT INTO approvals (expense_id, approver_id, step_order, status) VALUES (?, ?, ?, 'pending')")
              .run(expenseId, nextStep.approver_id, nextStep.step_order);
            db.prepare('UPDATE expenses SET current_step = ? WHERE id = ?').run(nextStepOrder, expenseId);
          } else {
            db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
          }
        }
      } else if (rule.rule_type === 'percentage') {
        const steps = db.prepare('SELECT * FROM approval_rule_steps WHERE rule_id = ?').all(rule.id);
        const pct = (approved.length / steps.length) * 100;
        if (pct >= (rule.percentage_threshold || 60)) {
          db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
        }
      } else if (rule.rule_type === 'specific') {
        if (rule.specific_approver_id && req.user.id === rule.specific_approver_id) {
          db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
        }
      } else if (rule.rule_type === 'hybrid') {
        const steps = db.prepare('SELECT * FROM approval_rule_steps WHERE rule_id = ?').all(rule.id);
        const pct = steps.length > 0 ? (approved.length / steps.length) * 100 : 0;
        const isSpecific = rule.specific_approver_id && req.user.id === rule.specific_approver_id;
        if (pct >= (rule.percentage_threshold || 60) || isSpecific) {
          db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
        }
      }
    } else {
      // No rule, direct approval
      db.prepare("UPDATE expenses SET status = 'approved' WHERE id = ?").run(expenseId);
    }

    const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin override
router.put('/:expenseId/override', authenticate, requireRole('admin'), (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE expenses SET status = ? WHERE id = ? AND company_id = ?')
    .run(status, req.params.expenseId, req.user.company_id);
  const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.expenseId);
  res.json(updated);
});

export default router;