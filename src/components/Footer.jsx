import { Link } from 'react-router-dom'

const Footer = () => (
  <footer className="site-footer">
    <div className="site-footer-inner">
      <Link to="/" className="footer-wordmark" aria-label="TripTix home">
        <img src="/triptix-mark.svg" alt="" width="28" height="28" />
        <span>Trip<span>Tix</span></span>
      </Link>
      <p>Intercity journeys, made easier to plan.</p>
      <nav aria-label="Footer navigation">
        <Link to="/">Find a bus</Link>
        <Link to="/track-bus">Track a bus</Link>
        <Link to="/profile">My bookings</Link>
      </nav>
      <small>© {new Date().getFullYear()} TripTix</small>
    </div>
  </footer>
)

export default Footer
