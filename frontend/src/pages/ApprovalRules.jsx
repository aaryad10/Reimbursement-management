import { useEffect, useState } from 'react'
import api from '../api/axios'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, X, Loader2, Trash2, Settings, GitBranch } from 'lucide-react'

const ruleTypeInfo = {
  sequential: { label: 'Sequential', desc: 'Approvers approve one by one in order', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  percentage: { label: 'Percentage', desc: 'Approved when X% of approvers approve', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  specific: { label: 'Specific Approver', desc: 'Auto-approved when specific person approves', color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' },
  hybrid: { label: 'Hybrid', desc: 'Percentage OR specific approver', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
}

export default function ApprovalRules() {
  const [rules, setRules] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', rule_type: 'sequential', percentage_threshold: 60, specific_approver_id: '', steps: [] })

  const fetchAll = () => {
    Promise.all([api.get('/approval-rules'), api.get('/users')])
      .then(([r, u]) => { setRules(r.data); setUsers(u.data) })
      .finally(() => setLoading(false))
  }
  useEffect(() => { fetchAll() }, [])

  const addStep = () => setForm(f => ({ ...f, steps: [...f.steps, { approver_id: '' }] }))
  const removeStep = (i) => setForm(f => ({ ...f, steps: f.steps.filter((_, idx) => idx !== i) }))
  const updateStep = (i, val) => setForm(f => ({ ...f, steps: f.steps.map((s, idx) => idx === i ? { approver_id: val } : s) }))

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.post('/approval-rules', {
        ...form,
        specific_approver_id: form.specific_approver_id || null,
        steps: form.steps.filter(s => s.approver_id)
      })
      fetchAll()
      setShowModal(false)
      setForm({ name: '', rule_type: 'sequential', percentage_threshold: 60, specific_approver_id: '', steps: [] })
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create rule')
    } finally { setSubmitting(false) }
  }

  const handleDelete = async (id) => {
    await api.delete(`/approval-rules/${id}`)
    fetchAll()
  }

  const inputClass = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-500/50 transition-all"

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-white text-3xl font-bold">Approval Rules</h1>
          <p className="text-white/40 mt-1">Configure multi-level expense approval workflows</p>
        </div>
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm shadow-lg shadow-violet-500/20">
          <Plus size={16} /> New Rule
        </motion.button>
      </motion.div>

      {/* Rule type info cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {Object.entries(ruleTypeInfo).map(([key, info]) => (
          <div key={key} className="bg-[#0f0f1a] border border-white/5 rounded-xl p-4">
            <span className={`text-xs px-2 py-0.5 rounded-full border ${info.color} font-medium`}>{info.label}</span>
            <p className="text-white/30 text-xs mt-2">{info.desc}</p>
          </div>
        ))}
      </div>

      {loading
        ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
        : rules.length === 0
          ? <div className="text-center py-20 bg-[#0f0f1a] border border-white/5 rounded-2xl">
              <Settings size={48} className="text-white/10 mx-auto mb-4" />
              <p className="text-white/40">No rules yet. Create one to get started.</p>
            </div>
          : <div className="space-y-4">
              {rules.map((rule, i) => {
                const info = ruleTypeInfo[rule.rule_type]
                return (
                  <motion.div key={rule.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                    className="bg-[#0f0f1a] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-white font-semibold text-lg">{rule.name}</h3>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full border mt-1 inline-block ${info?.color}`}>{info?.label}</span>
                      </div>
                      <button onClick={() => handleDelete(rule.id)} className="text-white/20 hover:text-red-400 transition-colors p-2">
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {rule.percentage_threshold && (
                      <p className="text-white/40 text-sm mb-3">Threshold: <span className="text-white">{rule.percentage_threshold}%</span></p>
                    )}

                    {rule.steps?.length > 0 && (
                      <div>
                        <p className="text-white/40 text-xs font-medium uppercase tracking-wider mb-3">Approval Steps</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          {rule.steps.map((step, si) => (
                            <div key={step.id} className="flex items-center gap-2">
                              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5">
                                <span className="text-violet-400 text-xs font-bold">Step {step.step_order}</span>
                                <span className="text-white/60 text-sm">{step.name}</span>
                              </div>
                              {si < rule.steps.length - 1 && <GitBranch size={14} className="text-white/20 rotate-90" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )
              })}
            </div>
      }

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0f0f1a] border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-2xl my-4">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-white font-bold text-lg">Create Approval Rule</h2>
                <button onClick={() => setShowModal(false)} className="text-white/30 hover:text-white transition-colors"><X size={20} /></button>
              </div>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Rule Name</label>
                  <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className={inputClass} placeholder="e.g., Standard Approval Flow" required />
                </div>

                <div>
                  <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Rule Type</label>
                  <select value={form.rule_type} onChange={e => setForm({ ...form, rule_type: e.target.value })} className={inputClass + " appearance-none cursor-pointer"}>
                    <option value="sequential" className="bg-[#0f0f1a]">Sequential</option>
                    <option value="percentage" className="bg-[#0f0f1a]">Percentage</option>
                    <option value="specific" className="bg-[#0f0f1a]">Specific Approver</option>
                    <option value="hybrid" className="bg-[#0f0f1a]">Hybrid (Percentage OR Specific)</option>
                  </select>
                </div>

                {(form.rule_type === 'percentage' || form.rule_type === 'hybrid') && (
                  <div>
                    <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Approval Threshold (%)</label>
                    <input type="number" min="1" max="100" value={form.percentage_threshold}
                      onChange={e => setForm({ ...form, percentage_threshold: e.target.value })} className={inputClass} />
                  </div>
                )}

                {(form.rule_type === 'specific' || form.rule_type === 'hybrid') && (
                  <div>
                    <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Specific Approver</label>
                    <select value={form.specific_approver_id} onChange={e => setForm({ ...form, specific_approver_id: e.target.value })} className={inputClass + " appearance-none cursor-pointer"}>
                      <option value="" className="bg-[#0f0f1a]">-- Select Approver --</option>
                      {users.filter(u => u.role !== 'employee').map(u => (
                        <option key={u.id} value={u.id} className="bg-[#0f0f1a]">{u.name} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Steps */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-white/60 text-xs font-medium uppercase tracking-wider">Approval Steps</label>
                    <button type="button" onClick={addStep} className="text-violet-400 text-xs hover:text-violet-300 flex items-center gap-1">
                      <Plus size={12} /> Add Step
                    </button>
                  </div>
                  <div className="space-y-2">
                    {form.steps.map((step, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="text-violet-400 text-xs font-bold w-14 flex-shrink-0">Step {i + 1}</span>
                        <select value={step.approver_id} onChange={e => updateStep(i, e.target.value)}
                          className={inputClass + " appearance-none cursor-pointer flex-1"}>
                          <option value="" className="bg-[#0f0f1a]">Select approver</option>
                          {users.filter(u => u.role !== 'employee').map(u => (
                            <option key={u.id} value={u.id} className="bg-[#0f0f1a]">{u.name} ({u.role})</option>
                          ))}
                        </select>
                        <button type="button" onClick={() => removeStep(i)} className="text-white/20 hover:text-red-400 transition-colors p-2">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    {form.steps.length === 0 && <p className="text-white/20 text-xs py-2">No steps added yet. Add at least one step.</p>}
                  </div>
                </div>

                {error && <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>}

                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                  type="submit" disabled={submitting}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50">
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : 'Create Rule'}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}