import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { motion } from 'framer-motion'
import { Shield, Mail, Lock, User, Building2, Globe, ArrowRight, Loader2 } from 'lucide-react'

const COUNTRIES = [
  { code: 'US', name: 'United States', currency: 'USD', flag: '🇺🇸' },
  { code: 'IN', name: 'India', currency: 'INR', flag: '🇮🇳' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', flag: '🇬🇧' },
  { code: 'EU', name: 'European Union', currency: 'EUR', flag: '🇪🇺' },
  { code: 'AU', name: 'Australia', currency: 'AUD', flag: '🇦🇺' },
  { code: 'CA', name: 'Canada', currency: 'CAD', flag: '🇨🇦' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', flag: '🇸🇬' },
  { code: 'AE', name: 'UAE', currency: 'AED', flag: '🇦🇪' },
  { code: 'JP', name: 'Japan', currency: 'JPY', flag: '🇯🇵' },
  { code: 'CH', name: 'Switzerland', currency: 'CHF', flag: '🇨🇭' },
  { code: 'CN', name: 'China', currency: 'CNY', flag: '🇨🇳' },
  { code: 'BR', name: 'Brazil', currency: 'BRL', flag: '🇧🇷' },
  { code: 'MX', name: 'Mexico', currency: 'MXN', flag: '🇲🇽' },
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', flag: '🇿🇦' },
  { code: 'NG', name: 'Nigeria', currency: 'NGN', flag: '🇳🇬' },
  { code: 'KR', name: 'South Korea', currency: 'KRW', flag: '🇰🇷' },
  { code: 'NZ', name: 'New Zealand', currency: 'NZD', flag: '🇳🇿' },
  { code: 'SE', name: 'Sweden', currency: 'SEK', flag: '🇸🇪' },
  { code: 'NO', name: 'Norway', currency: 'NOK', flag: '🇳🇴' },
  { code: 'DK', name: 'Denmark', currency: 'DKK', flag: '🇩🇰' },
]

export default function Signup() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', company_name: '',
    country: 'US', currency: 'USD'
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signup } = useAuth()
  const navigate = useNavigate()

  const handleCountryChange = (countryCode) => {
    const country = COUNTRIES.find(c => c.code === countryCode)
    setForm(f => ({ ...f, country: countryCode, currency: country?.currency || 'USD' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signup(form)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = "w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-500/50 focus:bg-violet-500/5 transition-all"
  const selectedCountry = COUNTRIES.find(c => c.code === form.country)

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.03) 1px, transparent 0)', backgroundSize: '40px 40px' }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        <div className="bg-[#0f0f1a] border border-white/8 rounded-2xl p-8 shadow-2xl shadow-black/50">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Shield size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg leading-none">ReimburseIQ</h1>
              <p className="text-white/40 text-xs mt-0.5">Smart Expense Management</p>
            </div>
          </div>

          <h2 className="text-white text-2xl font-bold mb-1">Create your company</h2>
          <p className="text-white/40 text-sm mb-8">You'll be the admin — add employees after setup</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: 'Your Name', key: 'name', icon: User, type: 'text', placeholder: 'John Doe' },
              { label: 'Email', key: 'email', icon: Mail, type: 'email', placeholder: 'john@company.com' },
              { label: 'Password', key: 'password', icon: Lock, type: 'password', placeholder: '••••••••' },
              { label: 'Company Name', key: 'company_name', icon: Building2, type: 'text', placeholder: 'Acme Corp' },
            ].map(({ label, key, icon: Icon, type, placeholder }) => (
              <div key={key}>
                <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">{label}</label>
                <div className="relative">
                  <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input type={type} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
                    className={inputClass} placeholder={placeholder} required />
                </div>
              </div>
            ))}

            {/* Country selector — auto sets currency */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">Country</label>
              <div className="relative">
                <Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 z-10" />
                <select
                  value={form.country}
                  onChange={e => handleCountryChange(e.target.value)}
                  className={inputClass + " appearance-none cursor-pointer"}
                >
                  {COUNTRIES.map(c => (
                    <option key={c.code} value={c.code} className="bg-[#0f0f1a]">
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Currency — auto-filled from country, read-only display */}
            <div>
              <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wider">
                Company Base Currency <span className="text-violet-400 normal-case">(auto-set from country)</span>
              </label>
              <div className="flex items-center gap-3 bg-white/5 border border-violet-500/30 rounded-xl px-4 py-3">
                <span className="text-2xl">{selectedCountry?.flag}</span>
                <div>
                  <p className="text-white font-bold text-sm">{form.currency}</p>
                  <p className="text-white/30 text-xs">All expenses will be converted to this currency</p>
                </div>
                <div className="ml-auto">
                  <span className="text-violet-400 text-xs bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full">
                    Base Currency
                  </span>
                </div>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                {error}
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>Create Company <ArrowRight size={16} /></>}
            </motion.button>
          </form>

          <p className="text-white/30 text-sm text-center mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-violet-400 hover:text-violet-300 transition-colors font-medium">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}