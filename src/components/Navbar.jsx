import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BusFront, LogIn, MapPinned, Menu, UserRound, X } from 'lucide-react'
import AuthContext from '../context/AuthContext'

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { token } = useContext(AuthContext)
  const navigate = useNavigate()
  const location = useLocation()

  const handleProfileClick = () => {
    if (token) navigate('/profile')
    else navigate('/login')
  }

  const navLink = (to, label, icon) => (
    <Link
      to={to}
      onClick={() => setMobileOpen(false)}
      className={`site-nav-link ${location.pathname === to ? 'is-active' : ''}`}
    >
      {icon}
      {label}
    </Link>
  )

  return (
    <>
      <nav className="site-nav-desktop" aria-label="Main navigation">
        {navLink('/', 'Find a bus', <BusFront className="site-nav-icon" size={16} strokeWidth={1.8} aria-hidden="true" />)}
        {navLink('/track-bus', 'Track a bus', <MapPinned className="site-nav-icon" size={16} strokeWidth={1.8} aria-hidden="true" />)}
        <button
          onClick={handleProfileClick}
          className={`site-nav-link site-nav-action ${location.pathname === '/profile' ? 'is-active' : ''}`}
          type="button"
        >
          {token ? <UserRound className="site-nav-icon" size={16} aria-hidden="true" /> : <LogIn className="site-nav-icon" size={16} aria-hidden="true" />}
          {token ? 'Profile' : 'Sign in'}
        </button>
      </nav>

      <button
        className="site-nav-toggle"
        onClick={() => setMobileOpen((open) => !open)}
        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={mobileOpen}
        type="button"
      >
        {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>

      {mobileOpen && (
        <nav className="site-nav-mobile" aria-label="Mobile navigation">
          {navLink('/', 'Find a bus', <BusFront className="site-nav-icon" size={16} strokeWidth={1.8} aria-hidden="true" />)}
          {navLink('/track-bus', 'Track a bus', <MapPinned className="site-nav-icon" size={16} strokeWidth={1.8} aria-hidden="true" />)}
          <button
            onClick={() => { setMobileOpen(false); handleProfileClick() }}
            className="site-nav-link site-nav-action"
            type="button"
          >
            {token ? <UserRound className="site-nav-icon" size={16} aria-hidden="true" /> : <LogIn className="site-nav-icon" size={16} aria-hidden="true" />}
            {token ? 'Profile' : 'Sign in'}
          </button>
        </nav>
      )}

    </>
  )
}

export default Navbar
