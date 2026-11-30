import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, LoaderCircle, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bus_API, Route_API } from '../utils/constant'
import useBus from '../hook/useBus'
import { Button } from './ui/button'
import { Select } from './ui/select'
import { CalendarPicker } from './ui/calendar-picker'

const SearchBar = () => {
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')
  const [routes, setRoutes] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [routesLoading, setRoutesLoading] = useState(true)
  const { setBuses, setRouteDetails } = useBus()
  const navigate = useNavigate()

  useEffect(() => {
    fetch(`${Route_API}/all`)
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.message || 'Could not load routes.')
        setRoutes(payload.data || [])
        if (!(payload.data || []).length) toast.error('No routes are available right now. Please check back soon.')
      })
      .catch((routeError) => toast.error(routeError.message || 'Could not load routes. Please try again.'))
      .finally(() => setRoutesLoading(false))
  }, [])

  const origins = useMemo(() => [...new Set(routes.map((route) => route.origin.trim()))], [routes])
  const destinations = useMemo(() => {
    const selectedOrigin = origin.trim().toLowerCase()
    return [...new Set(routes
      .filter((route) => route.origin.trim().toLowerCase() === selectedOrigin)
      .map((route) => route.destination.trim()))]
  }, [routes, origin])

  const handleSearch = async (event) => {
    event.preventDefault()
    setError('')
    if (!origin || !destination || !date) {
      const message = 'Choose an origin, destination, and travel date to search.'
      setError(message)
      toast.error(message)
      return
    }
    setIsLoading(true)
    setRouteDetails({ origin, destination, date })

    try {
      const params = new URLSearchParams({ origin, destination, date })
      const response = await fetch(`${Bus_API}?${params}`)
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || 'No buses found for this route.')
      const matchingBuses = Array.isArray(payload) ? payload : payload.data || []
      if (!matchingBuses.length) throw new Error(`No buses found for ${origin} to ${destination} on this date.`)
      setBuses(matchingBuses)
      navigate('/available-seat')
    } catch (searchError) {
      const message = searchError.message || 'Could not search this route. Try again.'
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  const minimumDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

  return (
    <div className="search-panel">
      <form onSubmit={handleSearch} className="search-form">
        <div className="search-field">
          <label className="search-field-label" htmlFor="origin">
            From <span>Leaving from</span>
          </label>
          <Select
            id="origin"
            value={origin}
            onValueChange={(city) => { setOrigin(city); setDestination(''); setError('') }}
            options={origins.map((city) => ({ value: city, label: city }))}
            placeholder="Choose a city"
            disabled={routesLoading || origins.length === 0}
          />
        </div>

        <div className="search-midpoint" aria-hidden="true"><ArrowRight size={18} /></div>

        <div className="search-field">
          <label className="search-field-label" htmlFor="destination">
            To <span>Going to</span>
          </label>
          <Select
            id="destination"
            value={destination}
            onValueChange={(city) => { setDestination(city); setError('') }}
            options={destinations.map((city) => ({ value: city, label: city }))}
            placeholder="Choose a city"
            disabled={!origin || destinations.length === 0}
          />
        </div>

        <div className="search-field search-date-field">
          <label className="search-field-label" htmlFor="travel-date">
            Date <span>Travel day</span>
          </label>
          <CalendarPicker
            id="travel-date"
            value={date}
            min={minimumDate}
            onValueChange={(day) => { setDate(day); setError('') }}
          />
        </div>

        <Button type="submit" disabled={isLoading} className="search-submit">
          {isLoading
            ? <LoaderCircle className="animate-spin" aria-hidden="true" />
            : <Search size={17} aria-hidden="true" />}
          {isLoading ? 'Searching' : 'Find a bus'}
        </Button>
      </form>

      {error && <p role="alert" className="search-error">{error}</p>}
    </div>
  )
}

export default SearchBar
