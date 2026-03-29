# ReimburseIQ — Smart Expense Reimbursement Management

> Built for the **Odoo x VIT Pune Hackathon '26**

A full-stack expense reimbursement management system that streamlines the entire process — from receipt upload to multi-level approvals — with real-time currency conversion and flexible approval workflows.

---

## 🚀 Features

### 👥 Role-Based Access Control
- **Admin** — Full company oversight, team management, approval rules, dashboard analytics
- **Manager** — Reviews and approves/rejects expense claims from their team
- **Employee** — Submits expenses, tracks status, views approval history

### 🏢 Company Setup
- One admin per company — created automatically on signup
- Country selection auto-sets the company's base currency
- Admin can create team members with auto-generated secure passwords

### 💸 Expense Submission
- Attach receipt (image upload with preview)
- Multi-currency support with **real-time exchange rate conversion**
- Manager always sees amounts in company's base currency
- Status flow: `Draft → Waiting Approval → Approved`
- Submit button disappears after submission (read-only state)

### ✅ Approval Workflows — 4 Rule Types
| Rule Type | How It Works |
|-----------|-------------|
| **Sequential** | Approvers approve one by one in order — next person only sees it after previous approves |
| **Percentage** | A minimum % of approvers must approve (e.g. 60% of 3 managers = 2 must approve) |
| **Specific Approver** | One fixed person always approves regardless of anything else |
| **Hybrid** | Approved if EITHER the specific person approves OR enough % approve |

### 🔄 Manager Approver Toggle
- When enabled on an employee, their expenses automatically route to their assigned manager first — no rule needed

### 📊 Admin Dashboard
- Company-wide stats: Total expenses, Pending, Approved, Total Reimbursed
- All amounts shown in company base currency
- Recent expenses list with live status

### 🧾 Approval History
- Full audit trail on every expense
- Shows approver name, decision, comment, and timestamp

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express.js |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT (JSON Web Tokens) + bcrypt |
| Currency API | [exchangerate-api.com](https://exchangerate-api.com) (real-time) |

---

## 📁 Project Structure

```
reimbursement-app/
├── backend/
│   ├── routes/
│   │   ├── authRoutes.js          # Signup, Login
│   │   ├── userRoutes.js          # Team management
│   │   ├── expenseRoutes.js       # Submit, approve, reject expenses
│   │   └── approvalRuleRoutes.js  # Manage approval rules
│   ├── auth.js                    # JWT middleware
│   ├── db.js                      # SQLite schema & connection
│   └── index.js                   # Express server entry point
│
└── frontend/
    └── src/
        ├── pages/
        │   ├── Dashboard.jsx       # Home with company-wide stats
        │   ├── Expenses.jsx        # My expense list with history
        │   ├── SubmitExpense.jsx   # New expense form with receipt upload
        │   ├── Approvals.jsx       # Pending approvals for managers
        │   ├── Users.jsx           # Team management
        │   ├── ApprovalRules.jsx   # Configure approval workflows
        │   ├── Login.jsx
        │   └── Signup.jsx
        ├── components/
        │   └── Layout.jsx          # Sidebar navigation
        ├── context/
        │   └── AuthContext.jsx     # Global auth state
        └── api/
            └── axios.js            # API client
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js v18+
- npm

### 1. Clone the repository
```bash
git clone https://github.com/aaryad10/Reimbursement-management.git
cd Reimbursement-management
```

### 2. Setup Backend
```bash
cd backend
npm install
```

Create a `.env` file in the backend folder:
```env
JWT_SECRET=your_secret_key_here
PORT=5000
```

Start the backend:
```bash
npm run dev
```
Backend runs on **http://localhost:5000**

### 3. Setup Frontend
```bash
cd ../frontend
npm install
npm run dev
```
Frontend runs on **http://localhost:5173**

---

## 🎯 How to Use

### First Time Setup
1. Go to `http://localhost:5173/signup`
2. Enter your name, email, password, company name
3. Select your **country** — base currency is set automatically
4. You're now logged in as **Admin**

### Create Your Team
1. Go to **Team** → **Add Member**
2. Create managers and employees
3. For employees, assign a manager and toggle **"Is Manager Approver"** if you want their expenses to auto-route to that manager

### Create Approval Rules
1. Go to **Approval Rules** → **New Rule**
2. Choose rule type (Sequential / Percentage / Specific / Hybrid)
3. Add approvers/steps as needed

### Submit an Expense (as Employee)
1. Go to **My Expenses** → **New Expense**
2. Attach a receipt (optional)
3. Fill in title, amount, currency, category, date
4. Watch the real-time currency conversion to company base currency
5. Select an approval rule → **Submit**

### Approve an Expense (as Manager)
1. Go to **Approvals**
2. See pending requests with amounts in company currency
3. View attached receipt if needed
4. Add a comment → **Approve** or **Reject**

---

## 🔑 Test Credentials (after fresh setup)

After signing up, create team members from the **Team** tab. Passwords are auto-generated and shown once — copy and share them with your team members.

---

## 📸 Key Screens

- **Signup** — Country dropdown auto-sets base currency
- **Submit Expense** — Receipt upload + live currency conversion + status bar
- **Approvals** — Amounts in company currency, receipt preview, comment box
- **My Expenses** — Full approval chain with timestamps
- **Dashboard** — Company-wide analytics

---

## 👨‍💻 Team

Aarya Deshpande
Kalpesh Devre

---

