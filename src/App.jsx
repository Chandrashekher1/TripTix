import { useContext, useEffect, lazy, Suspense } from 'react'
import './App.css'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from './components/ui/sonner'
import AuthContext from './context/AuthContext'
import BusProvider from './context/BusProvider'
import Header from './components/Header'
import Login from './components/Login'
import Footer from './components/Footer'
import LoadingBar from './components/LoadingBar'
import { toast } from 'sonner'

const Home = lazy(() => import('./pages/Home'))
const AvailableBus = lazy(() => import('./pages/AvailableBus'))
const SeatSelection = lazy(() => import('./components/SeatSelection'))
const PassengerDetails = lazy(() => import('./pages/PassengerDetails'))
const TrackBus = lazy(() => import('./components/TrackBus'))
const Profile = lazy(() => import('./pages/Profile'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const ChatBot = lazy(() => import('./components/ChatBot'))

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { token, isGuest } = useContext(AuthContext)
  const location = useLocation()
  const guestCanBrowseSeatMap = isGuest && location.pathname.startsWith('/seat-selection/')
  useEffect(() => {
    if (!token && !guestCanBrowseSeatMap) {
      toast.error(isGuest ? 'Sign in to reserve seats and manage bookings.' : 'Please sign in to continue.', { id: `auth-required-${location.pathname}` })
    }
  }, [token, isGuest, guestCanBrowseSeatMap, location.key, location.pathname])
  return token || guestCanBrowseSeatMap ? children : <Navigate to="/login" state={{ from: location }} replace />
}

function LoginPage() {
  return (
    <main className="auth-page">
      <div className="auth-page-inner"><Login /></div>
    </main>
  )
}

function GuestSessionExpiry() {
  const { isGuest, guestExpiresAt, logout } = useContext(AuthContext)
  useEffect(() => {
    if (!isGuest || !guestExpiresAt) return undefined
    const timeout = window.setTimeout(() => {
      logout()
      toast.error('Your guest session has ended. Sign in to continue.', { id: `auth-required-${window.location.pathname}` })
    }, Math.max(0, guestExpiresAt - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [isGuest, guestExpiresAt, logout])
  return null
}

function AdminRoute({ children }) {
  const { token } = useContext(AuthContext)
  const isAdmin = localStorage.getItem('isAdmin') === 'true'
  return token && isAdmin ? children : <Navigate to="/admin/login" replace />
}

function App() {
  return (
    <BusProvider>
      <Router>
        <LoadingBar />
        <Toaster />
        <GuestSessionExpiry />
        <Header />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/available-seat" element={<AvailableBus />} />
            <Route path="/seat-selection/:id" element={
              <ProtectedRoute><SeatSelection /></ProtectedRoute>
            } />
            <Route path="/passenger-details" element={
              <ProtectedRoute><PassengerDetails /></ProtectedRoute>
            } />
            <Route path="/track-bus" element={<TrackBus />} />
            <Route path="/profile" element={
              <ProtectedRoute><Profile /></ProtectedRoute>
            } />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={
              <AdminRoute><AdminDashboard /></AdminRoute>
            } />
          </Routes>
        </Suspense>
        <Footer />
        <Suspense fallback={null}>
          <ChatBot />
        </Suspense>
      </Router>
    </BusProvider>
  )
}

export default App
