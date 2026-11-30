import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LuArrowRight } from 'react-icons/lu'
import { Bus_API } from '../utils/constant'
import useBus from '../hook/useBus'

const formatTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function DeparturesLoading() {
  return (
    <div className="departure-list" aria-label="Loading available routes">
      {[0, 1, 2].map((row) => (
        <div className="departure-row departure-skeleton" key={row}>
          <span /><span /><span /><span />
        </div>
      ))}
    </div>
  )
}

const BusCard = () => {
  const [buses, setBuses] = useState([])
  const [loading, setLoading] = useState(true)
  const routeContext = useBus()
  const navigate = useNavigate()

  useEffect(() => {
    fetch(`${Bus_API}/topRated`)
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.message || 'Could not load departures.')
        return Array.isArray(payload) ? payload : payload.data || []
      })
      .then(setBuses)
      .catch((error) => {
        console.error(error)
        setBuses([])
      })
      .finally(() => setLoading(false))
  }, [])

  const handleBook = (bus) => {
    if (!bus?.routesId) return
    routeContext?.setRouteDetails?.({
      origin: bus.routesId.origin,
      destination: bus.routesId.destination,
    })
    navigate('/available-seat')
  }

  if (loading) return <DeparturesLoading />

  if (!buses.length) {
    return <p className="departure-empty">There are no listed departures yet.</p>
  }

  return (
    <div className="departure-list">
      <div className="departure-table-head" aria-hidden="true">
        <span>OPERATOR / ROUTE</span>
        <span>DEPARTURE</span>
        <span>ARRIVAL</span>
        <span>FARE</span>
        <span />
      </div>
      {buses.map((bus) => (
        <article className="departure-row" key={bus._id}>
          <div className="departure-route">
            <span className="departure-operator">{bus.operator || 'Bus operator'}</span>
            <span className="departure-cities">
              {bus.routesId?.origin || '—'} <LuArrowRight aria-hidden="true" /> {bus.routesId?.destination || '—'}
            </span>
            <span className="departure-type">{bus.busType || (bus.isSleeper ? 'Sleeper' : 'Seater')}</span>
          </div>
          <div className="departure-time">
            <strong>{formatTime(bus.dep_time)}</strong>
            <span>{bus.dep_time ? 'Leaves' : 'Time to be confirmed'}</span>
          </div>
          <div className="departure-time">
            <strong>{formatTime(bus.arrivalTime)}</strong>
            <span>Arrival</span>
          </div>
          <div className="departure-fare">
            <span>From</span>
            <strong>₹{bus.price ?? '—'}</strong>
          </div>
          <button className="departure-action" onClick={() => handleBook(bus)} type="button">
            View bus <LuArrowRight aria-hidden="true" />
          </button>
        </article>
      ))}
    </div>
  )
}

export default BusCard
