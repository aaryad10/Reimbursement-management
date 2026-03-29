import { useEffect, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, Loader2, MessageSquare, Receipt, ArrowRight, Image } from 'lucide-react'

export default function Approvals() {
  const { company } = useAuth()
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [comment, setComment] = useState({})
  const [showComment, setShowComment] = useState({})
  const [showReceipt, setShowReceipt] = useState({})

  const fetchApprovals = () => {
    api.get('/expenses/pending-approval').then(r => setApprovals(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { fetchApprovals() }, [])

  const handleAction = async (expenseId, action) => {
    setActionLoading(`${expenseId}-${action}`)
    try {
      await api.put(`/expenses/${expenseId}/action`, { action, comment: comment[expenseId] || '' })
      setApprovals(prev => prev.filter(a => a.expense_id !== expenseId))
    } catch (e) {}
    setActionLoading(null)
  }

  const companyCurrency = company?.currency || 'USD'

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-white text-3xl font-bold">Pending Approvals</h1>
        <p className="text-white/40 mt-1">Review and action expense claims from your team</p>
        {approvals.length > 0 && (
          <p className="text-white/30 text-xs mt-2">
            Amounts shown in <span className="text-violet-400 font-medium">{companyCurrency}</span> (company base currency)
          </p>
        )}
      </motion.div>

      {loading
        ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
        : approvals.length === 0
          ? (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="text-center py-20 bg-[#0f0f1a] border border-white/5 rounded-2xl">
              <CheckCircle size={48} className="text-emerald-400/30 mx-auto mb-4" />
              <p className="text-white/40 text-lg font-medium">All clear!</p>
              <p className="text-white/20 text-sm mt-1">No pending approvals right now</p>
            </motion.div>
          )
          : (
            <div className="space-y-4">
              {approvals.map((ap, i) => {
                const isForeignCurrency = ap.currency !== companyCurrency
                const displayAmount = ap.amount_in_company_currency || ap.amount

                return (
                  <motion.div key={ap.id}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                    className="bg-[#0f0f1a] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all">

                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-white font-semibold text-lg">{ap.title}</h3>
                        <p className="text-white/40 text-sm mt-1">
                          Submitted by <span className="text-violet-400">{ap.employee_name}</span> · {ap.expense_date}
                        </p>
                        <span className="text-xs bg-white/5 border border-white/10 text-white/40 px-2 py-0.5 rounded-full mt-2 inline-block">
                          {ap.category}
                        </span>
                      </div>

                      {/* Amount display — company currency is primary */}
                      <div className="text-right">
                        <p className="text-white text-2xl font-bold">
                          {companyCurrency} {parseFloat(displayAmount).toFixed(2)}
                        </p>
                        {isForeignCurrency && (
                          <div className="flex items-center justify-end gap-1 mt-1">
                            <span className="text-white/30 text-xs">Originally:</span>
                            <span className="text-white/50 text-xs font-medium">{ap.currency} {ap.amount}</span>
                            <ArrowRight size={10} className="text-white/20" />
                            <span className="text-indigo-400 text-xs font-medium">{companyCurrency}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {ap.description && (
                      <p className="text-white/30 text-sm mb-4 bg-white/3 rounded-lg px-3 py-2">{ap.description}</p>
                    )}

                    {/* Receipt preview */}
                    {ap.receipt_url && (
                      <div className="mb-4">
                        <button
                          onClick={() => setShowReceipt(prev => ({ ...prev, [ap.expense_id]: !prev[ap.expense_id] }))}
                          className="flex items-center gap-2 text-indigo-400 text-xs hover:text-indigo-300 transition-colors mb-2"
                        >
                          <Image size={13} />
                          {showReceipt[ap.expense_id] ? 'Hide Receipt' : 'View Attached Receipt'}
                        </button>
                        <AnimatePresence>
                          {showReceipt[ap.expense_id] && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                              <img src={ap.receipt_url} alt="Receipt" className="max-h-48 rounded-xl border border-white/10 object-contain" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* Comment */}
                    <AnimatePresence>
                      {showComment[ap.expense_id] && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-4">
                          <textarea
                            value={comment[ap.expense_id] || ''}
                            onChange={e => setComment(prev => ({ ...prev, [ap.expense_id]: e.target.value }))}
                            placeholder="Add a comment (optional)..."
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-500/50 resize-none"
                            rows={2}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex items-center gap-3">
                      <motion.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => handleAction(ap.expense_id, 'approved')}
                        disabled={!!actionLoading}
                        className="flex items-center gap-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 px-5 py-2.5 rounded-xl font-medium text-sm transition-all disabled:opacity-50"
                      >
                        {actionLoading === `${ap.expense_id}-approved`
                          ? <Loader2 size={14} className="animate-spin" />
                          : <CheckCircle size={14} />}
                        Approve
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => handleAction(ap.expense_id, 'rejected')}
                        disabled={!!actionLoading}
                        className="flex items-center gap-2 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 px-5 py-2.5 rounded-xl font-medium text-sm transition-all disabled:opacity-50"
                      >
                        {actionLoading === `${ap.expense_id}-rejected`
                          ? <Loader2 size={14} className="animate-spin" />
                          : <XCircle size={14} />}
                        Reject
                      </motion.button>

                      <button
                        onClick={() => setShowComment(prev => ({ ...prev, [ap.expense_id]: !prev[ap.expense_id] }))}
                        className="flex items-center gap-2 text-white/30 hover:text-white/60 text-sm transition-colors ml-auto"
                      >
                        <MessageSquare size={14} /> Comment
                      </button>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )
      }
    </div>
  )
}