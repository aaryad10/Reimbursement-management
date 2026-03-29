import { useEffect, useState } from 'react'
import api from '../api/axios'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, X, Loader2, Shield, Briefcase, User, Copy, RefreshCw, Check } from 'lucide-react'

const roleIcon = { admin: Shield, manager: Briefcase, employee: User }
const roleColor = {
  admin: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  manager: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  employee: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
}

function generatePassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$!'
  let pwd = ''
  for (let i = 0; i < 10; i++) pwd += chars[Math.floor(Math.random() * chars.length)]
  return pwd
}

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee', manager_id: '', is_manager_approver: false })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [createdUser, setCreatedUser] = useState(null)

  const fetchUsers = () => api.get('/users').then(r => setUsers(r.data)).finally(() => setLoading(false))
  useEffect(() => { fetchUsers() }, [])

  const managers = users.filter(u => u.role === 'manager' || u.role === 'admin')

  const handleGeneratePassword = () => {
    setForm(f => ({ ...f, password: generatePassword() }))
  }

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(form.password)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await api.post('/users', { ...form, manager_id: form.manager_id || null })
      setCreatedUser({ ...res.data, password: form.password })
      fetchUsers()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user')
    } finally { setSubmitting(false) }
  }

  const handleClose = () => {
    setShowModal(false)
    setCreatedUser(null)
    setForm({ name: '', email: '', password: '', role: 'employee', manager_id: '', is_manager_approver: false })
    setError('')
  }

  const handleRoleChange = async (userId, newRole) => {
    const user = users.find(u => u.id === userId)
    await api.put(`/users/${userId}`, {
      role: newRole,
      manager_id: user.manager_id,
      is_manager_approver: user.is_manager_approver
    })
    fetchUsers()
  }

  const inputClass = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-500/50 transition-all"

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-white text-3xl font-bold">Team</h1>
          <p className="text-white/40 mt-1">Manage employees and their roles</p>
        </div>
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => { setShowModal(true); setForm(f => ({ ...f, password: generatePassword() })) }}
          className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm shadow-lg shadow-violet-500/20">
          <Plus size={16} /> Add Member
        </motion.button>
      </motion.div>

      {loading
        ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" /></div>
        : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {users.map((user, i) => {
              const Icon = roleIcon[user.role] || User
              const managerName = managers.find(m => m.id === user.manager_id)?.name
              return (
                <motion.div key={user.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="bg-[#0f0f1a] border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-400/20 to-indigo-500/20 flex items-center justify-center text-white font-bold text-lg">
                        {user.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-white font-medium text-sm">{user.name}</p>
                        <p className="text-white/30 text-xs">{user.email}</p>
                      </div>
                    </div>
                    <span className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border ${roleColor[user.role]}`}>
                      <Icon size={10} /> {user.role}
                    </span>
                  </div>

                  <div className="space-y-1.5 mb-3">
                    {user.is_manager_approver === 1 && (
                      <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full inline-block">
                        ✓ Manager Approver
                      </span>
                    )}
                    {managerName && (
                      <p className="text-white/30 text-xs">Manager: <span className="text-white/50">{managerName}</span></p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {['employee', 'manager', 'admin'].map(r => (
                      <button key={r} onClick={() => handleRoleChange(user.id, r)}
                        className={`text-xs px-2.5 py-1 rounded-lg transition-all capitalize
                          ${user.role === r ? 'bg-violet-500/20 text-violet-400' : 'bg-white/5 text-white/30 hover:text-white/60'}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )
            })}
          </div>
        )
      }

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0f0f1a] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-white font-bold text-lg">{createdUser ? 'Member Created!' : 'Add Team Member'}</h2>
                <button onClick={handleClose} className="text-white/30 hover:text-white transition-colors"><X size={20} /></button>
              </div>

              {/* Success state — show credentials to share */}
              {createdUser ? (
                <div className="space-y-4">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                      <Check size={24} className="text-emerald-400" />
                    </div>
                    <p className="text-white font-semibold">{createdUser.name}</p>
                    <p className="text-white/40 text-sm">{createdUser.email}</p>
                  </div>

                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <p className="text-white/40 text-xs uppercase tracking-wider mb-3">Login Credentials to Share</p>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-white/40 text-sm">Email</span>
                        <span className="text-white text-sm font-medium">{createdUser.email}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-white/40 text-sm">Password</span>
                        <div className="flex items-center gap-2">
                          <span className="text-white text-sm font-mono bg-white/10 px-2 py-0.5 rounded">{createdUser.password}</span>
                          <button onClick={() => { navigator.clipboard.writeText(createdUser.password); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
                            className="text-violet-400 hover:text-violet-300 transition-colors">
                            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-white/30 text-xs text-center">Share these credentials with the new member. They can change their password after logging in.</p>

                  <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                    onClick={handleClose}
                    className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold py-3 rounded-xl text-sm">
                    Done
                  </motion.button>
                </div>
              ) : (
                <form onSubmit={handleCreate} className="space-y-4">
                  {[
                    { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Jane Doe' },
                    { label: 'Email', key: 'email', type: 'email', placeholder: 'jane@company.com' },
                  ].map(({ label, key, type, placeholder }) => (
                    <div key={key}>
                      <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">{label}</label>
                      <input type={type} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
                        className={inputClass} placeholder={placeholder} required />
                    </div>
                  ))}

                  {/* Auto-generated password with copy */}
                  <div>
                    <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">
                      Password <span className="text-violet-400 normal-case">(auto-generated)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                        <span className="text-white text-sm font-mono flex-1">{form.password}</span>
                        <button type="button" onClick={handleCopyPassword} className="text-white/40 hover:text-violet-400 transition-colors">
                          {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                        </button>
                      </div>
                      <button type="button" onClick={handleGeneratePassword}
                        className="p-3 bg-white/5 border border-white/10 rounded-xl text-white/40 hover:text-violet-400 hover:border-violet-500/30 transition-all">
                        <RefreshCw size={16} />
                      </button>
                    </div>
                    <p className="text-white/20 text-xs mt-1.5">Share this password with the new member after creation</p>
                  </div>

                  <div>
                    <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Role</label>
                    <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className={inputClass + " appearance-none cursor-pointer"}>
                      <option value="employee" className="bg-[#0f0f1a]">Employee</option>
                      <option value="manager" className="bg-[#0f0f1a]">Manager</option>
                      <option value="admin" className="bg-[#0f0f1a]">Admin</option>
                    </select>
                  </div>

                  {managers.length > 0 && (
                    <div>
                      <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Assign Manager</label>
                      <select value={form.manager_id} onChange={e => setForm({ ...form, manager_id: e.target.value })} className={inputClass + " appearance-none cursor-pointer"}>
                        <option value="" className="bg-[#0f0f1a]">-- No Manager --</option>
                        {managers.map(m => <option key={m.id} value={m.id} className="bg-[#0f0f1a]">{m.name}</option>)}
                      </select>
                    </div>
                  )}

                  <label className="flex items-center gap-3 cursor-pointer">
                    <div onClick={() => setForm(f => ({ ...f, is_manager_approver: !f.is_manager_approver }))}
                      className={`w-10 h-5 rounded-full transition-all relative ${form.is_manager_approver ? 'bg-violet-500' : 'bg-white/10'}`}>
                      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${form.is_manager_approver ? 'left-5' : 'left-0.5'}`} />
                    </div>
                    <div>
                      <span className="text-white/70 text-sm">Is Manager Approver</span>
                      <p className="text-white/30 text-xs">Expenses go to this manager first by default</p>
                    </div>
                  </label>

                  {error && <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>}

                  <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                    type="submit" disabled={submitting}
                    className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50">
                    {submitting ? <Loader2 size={18} className="animate-spin" /> : 'Create Member'}
                  </motion.button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}