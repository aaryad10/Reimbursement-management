import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Loader2, Receipt, DollarSign, Tag, Calendar, FileText, Repeat, Upload, X, CheckCircle, Clock, Image } from 'lucide-react'

const CATEGORIES = ['Travel', 'Meals & Entertainment', 'Accommodation', 'Office Supplies', 'Software', 'Training', 'Medical', 'Utilities', 'Other']
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'SGD', 'AED', 'JPY', 'CHF', 'CNY', 'BRL', 'MXN', 'ZAR', 'KRW', 'NZD', 'SEK', 'NOK', 'DKK', 'NGN']

const STATUS_STEPS = ['Draft', 'Waiting Approval', 'Approved']

function StatusBar({ submitted }) {
  const step = submitted ? 1 : 0
  return (
    <div className="flex items-center gap-0 mb-6">
      {STATUS_STEPS.map((label, i) => {
        const active = i <= step
        const current = i === step
        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all
              ${current ? 'bg-violet-500/20 border border-violet-500/40 text-violet-300' :
                active ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' :
                'bg-white/5 border border-white/10 text-white/30'}`}>
              {active && !current ? <CheckCircle size={11} /> : <Clock size={11} />}
              {label}
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div className={`flex-1 h-px mx-1 ${active ? 'bg-violet-500/40' : 'bg-white/10'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function SubmitExpense() {
  const { company } = useAuth()
  const navigate = useNavigate()
  const [rules, setRules] = useState([])
  const [convertedAmount, setConvertedAmount] = useState(null)
  const [converting, setConverting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [receiptFile, setReceiptFile] = useState(null)
  const [receiptPreview, setReceiptPreview] = useState(null)
  const [form, setForm] = useState({
    title: '', amount: '', currency: 'USD', category: '', description: '',
    expense_date: new Date().toISOString().split('T')[0], approval_rule_id: ''
  })

  useEffect(() => {
    api.get('/approval-rules').then(r => setRules(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (form.amount && form.currency && company?.currency && form.currency !== company.currency) {
      const timer = setTimeout(async () => {
        setConverting(true)
        try {
          const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${form.currency}`)
          const data = await res.json()
          const rate = data.rates[company.currency]
          if (rate) setConvertedAmount((parseFloat(form.amount) * rate).toFixed(2))
        } catch { setConvertedAmount(null) }
        setConverting(false)
      }, 600)
      return () => clearTimeout(timer)
    } else {
      setConvertedAmount(null)
    }
  }, [form.amount, form.currency, company?.currency])

  const handleReceiptChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setReceiptFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setReceiptPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitted) return
    setError('')
    setLoading(true)
    try {
      // Convert receipt to base64 if present
      let receipt_url = null
      if (receiptFile) {
        receipt_url = receiptPreview // store base64 preview as receipt_url
      }

      await api.post('/expenses', {
        ...form,
        amount: parseFloat(form.amount),
        amount_in_company_currency: convertedAmount ? parseFloat(convertedAmount) : parseFloat(form.amount),
        approval_rule_id: form.approval_rule_id || null,
        receipt_url
      })
      setSubmitted(true)
      setTimeout(() => navigate('/expenses'), 1800)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit')
    } finally { setLoading(false) }
  }

  const inputClass = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-500/50 focus:bg-violet-500/5 transition-all"
  const disabledClass = "w-full bg-white/3 border border-white/5 rounded-xl px-4 py-3 text-white/50 text-sm cursor-not-allowed"

  return (
    <div className="p-8 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-6 text-sm">
          <ArrowLeft size={16} /> Back
        </button>
        <h1 className="text-white text-3xl font-bold">Submit Expense</h1>
        <p className="text-white/40 mt-1">Fill in the details of your expense claim</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-[#0f0f1a] border border-white/5 rounded-2xl p-6">

        {/* Status Flow Bar */}
        <StatusBar submitted={submitted} />

        {/* Success state */}
        <AnimatePresence>
          {submitted && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-emerald-400" />
              </div>
              <p className="text-white font-bold text-xl mb-2">Expense Submitted!</p>
              <p className="text-white/40 text-sm">Your claim is now waiting for approval. Redirecting...</p>
            </motion.div>
          )}
        </AnimatePresence>

        {!submitted && (
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Receipt Upload — shown first as per diagram */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">
                Attach Receipt <span className="text-white/20 normal-case">(optional)</span>
              </label>
              {!receiptPreview ? (
                <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-white/10 rounded-xl cursor-pointer hover:border-violet-500/40 hover:bg-violet-500/5 transition-all group">
                  <Upload size={20} className="text-white/20 group-hover:text-violet-400 transition-colors mb-2" />
                  <span className="text-white/30 text-sm group-hover:text-white/50 transition-colors">Click to upload receipt</span>
                  <span className="text-white/20 text-xs mt-1">PNG, JPG, PDF supported</span>
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleReceiptChange} />
                </label>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-white/10">
                  <img src={receiptPreview} alt="Receipt" className="w-full max-h-40 object-cover" />
                  <button type="button" onClick={() => { setReceiptFile(null); setReceiptPreview(null) }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 transition-all">
                    <X size={14} />
                  </button>
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 px-3 py-2">
                    <p className="text-white/70 text-xs flex items-center gap-1.5">
                      <Image size={11} /> {receiptFile?.name}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Expense Title</label>
              <div className="relative">
                <Receipt size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  className={inputClass + " pl-10"} placeholder="Team lunch, Flight to Mumbai..." required />
              </div>
            </div>

            {/* Amount + Currency */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Amount</label>
                <div className="relative">
                  <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input type="number" step="0.01" min="0" value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })}
                    className={inputClass + " pl-10"} placeholder="0.00" required />
                </div>
              </div>
              <div>
                <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">
                  Currency <span className="text-white/20 normal-case">(spent in)</span>
                </label>
                <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}
                  className={inputClass + " appearance-none cursor-pointer"}>
                  {CURRENCIES.map(c => <option key={c} value={c} className="bg-[#0f0f1a]">{c}</option>)}
                </select>
              </div>
            </div>

            {/* Currency conversion */}
            {(converting || convertedAmount) && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-4 py-3">
                <Repeat size={14} className="text-indigo-400 flex-shrink-0" />
                {converting
                  ? <span className="text-indigo-400 text-sm">Converting to {company?.currency}...</span>
                  : <span className="text-indigo-400 text-sm">
                      Manager will see <strong>{company?.currency} {convertedAmount}</strong>
                      <span className="text-indigo-400/60 ml-1">(real-time rate)</span>
                    </span>
                }
              </motion.div>
            )}

            {/* Category */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Category</label>
              <div className="relative">
                <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                  className={inputClass + " pl-10 appearance-none cursor-pointer"} required>
                  <option value="" disabled className="bg-[#0f0f1a]">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c} className="bg-[#0f0f1a]">{c}</option>)}
                </select>
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Expense Date</label>
              <div className="relative">
                <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input type="date" value={form.expense_date}
                  onChange={e => setForm({ ...form, expense_date: e.target.value })}
                  className={inputClass + " pl-10"} required />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Description</label>
              <div className="relative">
                <FileText size={16} className="absolute left-3 top-3.5 text-white/30" />
                <textarea value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className={inputClass + " pl-10 resize-none"} rows={3} placeholder="Additional details..." />
              </div>
            </div>

            {/* Approval Rule */}
            {rules.length > 0 && (
              <div>
                <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Approval Rule</label>
                <select value={form.approval_rule_id}
                  onChange={e => setForm({ ...form, approval_rule_id: e.target.value })}
                  className={inputClass + " appearance-none cursor-pointer"}>
                  <option value="" className="bg-[#0f0f1a]">-- Default (Manager approves) --</option>
                  {rules.map(r => <option key={r.id} value={r.id} className="bg-[#0f0f1a]">{r.name} ({r.rule_type})</option>)}
                </select>
              </div>
            )}

            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">{error}
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              type="submit" disabled={loading || submitted}
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : 'Submit Expense Claim'}
            </motion.button>
          </form>
        )}
      </motion.div>
    </div>
  )
}