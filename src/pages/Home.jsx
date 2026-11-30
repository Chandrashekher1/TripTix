import SearchBar from '../components/SearchBar'
import BusCard from '../components/BusCard'

const steps = [
  ['01', 'Set your route', 'Choose where you’re leaving from and going to.'],
  ['02', 'Compare departures', 'Check the schedule and fare before you decide.'],
  ['03', 'Choose your seat', 'Reserve seats for everyone on your booking.'],
]

const Home = () => (
  <main className="home-page">
    <section className="home-opening">
      <div className="home-inner">
        <div className="home-kicker">
          <span>INTERCITY BUS TRAVEL</span>
          <span className="home-kicker-mark" aria-hidden="true">—</span>
          <span>INDIA</span>
        </div>

        <div className="home-intro-grid">
          <div className="home-intro-copy">
            <p className="home-overline">Plan the journey, then enjoy it.</p>
            <h1 className="home-title">The road ahead,<br /><em>made clearer.</em></h1>
            <p className="home-deck">
              Find a scheduled bus, compare the details, and choose the seat that feels right.
            </p>
          </div>
          <div className="home-journey-note" aria-label="How booking works">
            {steps.map(([number, title, description]) => (
              <div className="journey-step" key={number}>
                <span className="journey-step-number">{number}</span>
                <div>
                  <h2>{title}</h2>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="home-search-wrap" id="journey-search">
          <div className="home-section-label">
            <span>START WITH A ROUTE</span>
            <span>01 / SEARCH</span>
          </div>
          <SearchBar />
        </div>
      </div>
    </section>

    <section className="home-departures">
      <div className="home-inner">
        <div className="section-heading-row">
          <div>
            <p className="home-overline">A few places to begin</p>
            <h2 className="home-section-title">On the departure board</h2>
          </div>
          <p className="home-section-caption">Schedules and fares from routes currently available.</p>
        </div>
        <BusCard />
      </div>
    </section>

    <div className="home-endnote" aria-hidden="true">
      <div className="home-inner">TRIPTIX <span>·</span> GO WELL</div>
    </div>
  </main>
)

export default Home
