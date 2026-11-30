import { Link } from 'react-router-dom'
import Navbar from './Navbar'

const Header = () => (
  <header className="site-header">
    <div className="site-header-inner">
      <Link to="/" className="site-brand" aria-label="TripTix home">
        <img src="/triptix-mark.svg" alt="" width="38" height="38" />
        <span className="site-wordmark">Trip<span>Tix</span></span>
        <span className="site-brand-caption">Intercity journeys</span>
      </Link>
      <Navbar />
    </div>
  </header>
)

export default Header
