import { useEffect, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Plus, ChevronDown, ChevronUp, Clock, CheckCircle, XCircle, Receipt, Image, ArrowRight } from 'lucide-react'

const statusColor = { pending: 'text-amber-400', approved: 'text-emerald-400', rejected: 'text-red-400' }
const statusBg = { pending: 'bg-amber-500/10 border-amber-500/20', approved: 'bg-emerald-500/10 border-emerald-500/20', rejected: 'bg-red-500/10 border-red-500/20' }
const statusIcon = { pending: Clock, approved: CheckCircle, rejected: XCircle }

// Maps backend status to diagram label
const statusLabel = { pending: 'Waiting Approval', approved: 'Approved', rejected: 'Rejected' }

const STATUS_STEPS = ['Draft', 'Waiting Approval', 'Approved']

function MiniStatusBar({ status }) {
  const stepIndex = status === 'approved' ? 2 : status === 'rejected' ? 2 : 1
  const isRejected = status === 'rejected'

  return (
    <div className="flex items-center gap-1 mt-3 mb-1">
      {STATUS_STEPS.map((label, i) => {
        const active = isRejected ? i === 0 : i <= stepIndex
        const current = isRejected ? i === stepIndex && label === 'Approved' : i === stepIndex
        const rejected = isRejected && i === 2

        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className={`text-xs px-2 py-0.5 rounded-full border whitespace-nowrap transition-all
              ${rejected ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                current ? 'bg-violet-500/20 border-violet-500/30 text-violet-300' :
                active ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                'bg-white/3 border-white/5 text-white/20'}`}>
              {rejected ? 'Rejected' : label}
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div className={`flex-1 h-px mx-1 ${active && !rejected ? 'bg-violet-500/30' : 'bg-white/5'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function ExpenseRow({ exp }) {
  const { company } = useAuth()
  const [open, setOpen] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const Icon = statusIcon[exp.status]
  const companyCurrency = company?.currency || 'USD'
  const isForeign = exp.currency !== companyCurrency

  return (
    <motion.div layout className="border border-white/5 rounded-xl overflow-hidden mb-3 bg-[#0f0f1a]">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/3 transition-all text-left">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0">
            <Receipt size={18} className="text-violet-400" />
          </div>
          <div>
            <p className="text-white font-medium text-sm">{exp.title}</p>
            <p className="text-white/30 text-xs mt-0.5">{exp.category} · {exp.expense_date}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-white font-semibold text-sm">{exp.currency} {exp.amount}</p>
            {isForeign && exp.amount_in_company_currency && (
              <p className="text-white/30 text-xs">≈ {companyCurrency} {parseFloat(exp.amount_in_company_currency).toFixed(2)}</p>
            )}
          </div>
          <span className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border ${statusBg[exp.status]} ${statusColor[exp.status]}`}>
            <Icon size={11} /> {statusLabel[exp.status] || exp.status}
          </span>
          {open ? <ChevronUp size={16} className="text-white/30" /> : <ChevronDown size={16} className="text-white/30" />}
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="border-t border-white/5 px-5 py-4 bg-white/2">

            {/* Status flow */}
            <MiniStatusBar status={exp.status} />

            {exp.description && (
              <p className="text-white/40 text-sm mt-3 mb-3 bg-white/3 rounded-lg px-3 py-2">{exp.description}</p>
            )}

            {/* Receipt */}
            {exp.receipt_url && (
              <div className="mb-4">
                <button onClick={() => setShowReceipt(s => !s)}
                  className="flex items-center gap-2 text-indigo-400 text-xs hover:text-indigo-300 mb-2 transition-colors">
                  <Image size={12} /> {showReceipt ? 'Hide Receipt' : 'View Receipt'}
                </button>
                <AnimatePresence>
                  {showReceipt && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                      <img src={exp.receipt_url} alt="Receipt" className="max-h-48 rounded-xl border border-white/10 object-contain" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Approval Chain / History */}
            {exp.approvals?.length > 0 && (
              <div>
                <p className="text-white/40 text-xs font-medium uppercase tracking-wider mb-3">Approval History</p>
                <div className="space-y-2">
                  {exp.approvals.map((a, i) => (
                    <div key={a.id} className={`flex items-center gap-3 p-2 rounded-lg border
                      ${a.status === 'approved' ? 'bg-emerald-500/5 border-emerald-500/10' :
                        a.status === 'rejected' ? 'bg-red-500/5 border-red-500/10' :
                        'bg-white/3 border-white/5'}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                        ${a.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
                          a.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                          'bg-white/10 text-white/40'}`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white/70 text-sm font-medium">{a.approver_name}</p>
                        {a.comment && (
                          <p className="text-white/30 text-xs mt-0.5 truncate">"{a.comment}"</p>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className={`text-xs font-medium ${statusColor[a.status]}`}>
                          {a.status}
                        </span>
                        {a.acted_at && (
                          <p className="text-white/20 text-xs mt-0.5">
                            {new Date(a.acted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function Expenses() {
  const [expenses, setExpenses] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/expenses/my').then(r => setExpenses(r.data)).finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'all' ? expenses : expenses.filter(e => e.status === filter)

  const counts = {
    all: expenses.length,
    pending: expenses.filter(e => e.status === 'pending').length,
    approved: expenses.filter(e => e.status === 'approved').length,
    rejected: expenses.filter(e => e.status === 'rejected').length,
  }

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-white text-3xl font-bold">My Expenses</h1>
          <p className="text-white/40 mt-1">Track all your expense claims</p>
        </div>
        <Link to="/expenses/new">
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm shadow-lg shadow-violet-500/20">
            <Plus size={16} /> New Expense
          </motion.button>
        </Link>
      </motion.div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {['all', 'pending', 'approved', 'rejected'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all capitalize flex items-center gap-2
              ${filter === f ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30' : 'text-white/40 hover:text-white/70 bg-white/5'}`}>
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${filter === f ? 'bg-violet-500/30' : 'bg-white/10'}`}>
              {counts[f]}
            </span>
          </button>
        ))}
      </div>

      {loading
        ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
        : filtered.length === 0
          ? <div className="text-center py-20 text-white/20">No expenses found</div>
          : <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {filtered.map(exp => <ExpenseRow key={exp.id} exp={exp} />)}
            </motion.div>
      }
    </div>
  )
}