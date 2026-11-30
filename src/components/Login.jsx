import { useContext, useState } from 'react'
import { Login_API, Signup_API } from '../utils/constant'
import { useNavigate } from 'react-router-dom'
import { useLocation } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import AuthContext from '../context/AuthContext'
import { LuEye, LuEyeOff, LuLoader } from 'react-icons/lu'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { toast } from 'sonner'

const Login = ({ onClose, redirectOnLogin = true, onSuccess }) => {
  const [isLogin, setIsLogin] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { login, loginAsGuest } = useContext(AuthContext)
  const navigate = useNavigate()
  const location = useLocation()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setIsLoading(true)
    try {
      const url = isLogin ? Login_API : Signup_API
      const body = isLogin
        ? { email, password }
        : { email, password, name, phone }

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await response.json()
      const token = response.headers.get('authorization') || data.token

      if (token && (response.ok || data.success)) {
        const uid = data._id || data.data?._id
        login(token, uid)
        localStorage.setItem('isAdmin', data.isAdmin ? 'true' : 'false')
        onSuccess?.(token, uid)
        if (redirectOnLogin) {
          const from = location.state?.from
          navigate(from ? `${from.pathname || '/'}${from.search || ''}${from.hash || ''}` : '/profile', {
            replace: true,
            state: from?.state,
          })
        }
        onClose?.()
      } else {
        const errorMessage = data.message || 'Authentication failed. Please try again.'
        setMessage(errorMessage)
        toast.error(errorMessage)
      }
    } catch (err) {
      setMessage('Network error. Please try again.')
      toast.error('Could not reach TripTix. Check your connection and try again.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGuest = () => {
    loginAsGuest()
    toast.success('Guest access started', { description: 'Browse TripTix for two minutes.' })
    onClose?.()
    navigate('/')
  }

  const inputClass = "w-full px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all"

  return (
    <div className="login-card w-full">
      <div className="login-heading">
        <span className="login-user-icon" aria-hidden="true"><UserRound size={19} strokeWidth={1.8} /></span>
        <span className="login-kicker">TRIPTIX <i>·</i> INDIA</span>
        <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
        <p>{isLogin ? 'Sign in to continue your journey.' : 'A few details, then you’re ready to travel.'}</p>
      </div>

      <div className="login-tabs" role="tablist" aria-label="Account access">
        {['Sign In', 'Sign Up'].map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => { setIsLogin(i === 0); setMessage('') }}
            role="tab"
            aria-selected={isLogin === (i === 0)}
            className={`login-tab ${isLogin === (i === 0) ? 'is-active' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Full Name</label>
            <Input
              type="text" value={name} onChange={e => setName(e.target.value)}
              required placeholder="Your name" className={inputClass}
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Email</label>
          <Input
            type="email" value={email} onChange={e => setEmail(e.target.value)}
            required placeholder="you@example.com" className={inputClass}
          />
        </div>

        {!isLogin && (
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Phone</label>
            <Input
              type="tel" value={phone} onChange={e => setPhone(e.target.value)}
              required placeholder="+91 00000 00000" className={inputClass}
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Password</label>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              value={password} onChange={e => setPassword(e.target.value)}
              required placeholder="••••••••" className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <LuEyeOff /> : <LuEye />}
            </button>
          </div>
        </div>

        {message && (
          <p role="alert" className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 text-center">
            {message}
          </p>
        )}

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full"
        >
          {isLoading && <LuLoader className="animate-spin" />}
          {isLogin ? 'Sign In' : 'Create Account'}
        </Button>
      </form>

      <div className="login-divider"><span>OR</span></div>
      <Button type="button" variant="outline" className="w-full" onClick={handleGuest}>
        Continue as guest <span className="guest-duration">2 min</span>
      </Button>
      <p className="guest-help">Explore buses and seat maps. Sign in to reserve seats or manage bookings.</p>

      <p className="text-center text-sm text-slate-500 mt-4">
        {isLogin ? "Don't have an account? " : 'Already have an account? '}
        <button
          onClick={() => { setIsLogin(v => !v); setMessage('') }}
          className="text-emerald-400 hover:underline font-medium cursor-pointer"
        >
          {isLogin ? 'Sign Up' : 'Sign In'}
        </button>
      </p>
    </div>
  )
}

export default Login
