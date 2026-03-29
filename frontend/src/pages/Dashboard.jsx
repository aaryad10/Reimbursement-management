import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Receipt, Clock, CheckCircle, XCircle, TrendingUp, Plus, ArrowRight } from 'lucide-react'

const card = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }
const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }

function StatCard({ label, value, icon: Icon, color, delay }) {
  return (
    <motion.div variants={card} className={`bg-[#0f0f1a] border border-white/5 rounded-2xl p-6 relative overflow-hidden group hover:border-white/10 transition-all`}>
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-10 ${color}`} />
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${color} bg-opacity-20`}>
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-white/40 text-xs font-medium uppercase tracking-wider mb-1">{label}</p>
      <p className="text-white text-3xl font-bold">{value}</p>
    </motion.div>
  )
}

export default function Dashboard() {
  const { user, company } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [pendingApprovals, setPendingApprovals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const expRes = await api.get(user.role === 'admin' ? '/expenses/all' : '/expenses/my')
        setExpenses(expRes.data)
        if (user.role !== 'employee') {
          const approvalRes = await api.get('/expenses/pending-approval')
          setPendingApprovals(approvalRes.data)
        }
      } catch (e) {} finally { setLoading(false) }
    }
    fetchData()
  }, [user])

  const stats = {
    total: expenses.length,
    pending: expenses.filter(e => e.status === 'pending').length,
    approved: expenses.filter(e => e.status === 'approved').length,
    rejected: expenses.filter(e => e.status === 'rejected').length,
  }

  const totalAmount = expenses.filter(e => e.status === 'approved')
    .reduce((sum, e) => sum + (e.amount_in_company_currency || e.amount), 0)

  const statusColor = { pending: 'text-amber-400', approved: 'text-emerald-400', rejected: 'text-red-400' }
  const statusBg = { pending: 'bg-amber-500/10 border-amber-500/20', approved: 'bg-emerald-500/10 border-emerald-500/20', rejected: 'bg-red-500/10 border-red-500/20' }

  return (
    <div className="p-8 min-h-full">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white text-3xl font-bold">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                {user?.name?.split(' ')[0]}
              </span> 👋
            </h1>
            <p className="text-white/40 mt-1">{company?.name} · {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}</p>
          </div>
          <Link to="/expenses/new">
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl font-medium text-sm shadow-lg shadow-violet-500/20 transition-all"
            >
              <Plus size={16} /> New Expense
            </motion.button>
          </Link>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Expenses" value={stats.total} icon={Receipt} color="bg-violet-500" />
        <StatCard label="Pending" value={stats.pending} icon={Clock} color="bg-amber-500" />
        <StatCard label="Approved" value={stats.approved} icon={CheckCircle} color="bg-emerald-500" />
        <StatCard label="Total Reimbursed" value={`${company?.currency || 'USD'} ${totalAmount.toFixed(0)}`} icon={TrendingUp} color="bg-indigo-500" />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Expenses */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-[#0f0f1a] border border-white/5 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-white font-semibold">Recent Expenses</h2>
            <Link to="/expenses" className="text-violet-400 text-xs hover:text-violet-300 flex items-center gap-1">View all <ArrowRight size={12} /></Link>
          </div>
          <div className="space-y-3">
            {expenses.slice(0, 5).map((exp, i) => (
              <motion.div key={exp.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }}
                className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                <div>
                  <p className="text-white text-sm font-medium">{exp.title}</p>
                  <p className="text-white/30 text-xs mt-0.5">{exp.category} · {exp.expense_date}</p>
                </div>
                <div className="text-right">
                  <p className="text-white text-sm font-semibold">{exp.currency} {exp.amount}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${statusBg[exp.status]} ${statusColor[exp.status]}`}>
                    {exp.status}
                  </span>
                </div>
              </motion.div>
            ))}
            {expenses.length === 0 && <p className="text-white/20 text-sm text-center py-8">No expenses yet</p>}
          </div>
        </motion.div>

        {/* Pending Approvals (managers) */}
        {user?.role !== 'employee' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="bg-[#0f0f1a] border border-white/5 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-semibold">Pending Approvals</h2>
              <Link to="/approvals" className="text-violet-400 text-xs hover:text-violet-300 flex items-center gap-1">View all <ArrowRight size={12} /></Link>
            </div>
            <div className="space-y-3">
              {pendingApprovals.slice(0, 5).map((ap, i) => (
                <motion.div key={ap.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }}
                  className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-white text-sm font-medium">{ap.title}</p>
                    <p className="text-white/30 text-xs mt-0.5">by {ap.employee_name}</p>
                  </div>
                  <p className="text-amber-400 text-sm font-semibold">{ap.currency} {ap.amount}</p>
                </motion.div>
              ))}
              {pendingApprovals.length === 0 && <p className="text-white/20 text-sm text-center py-8">All clear! 🎉</p>}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}