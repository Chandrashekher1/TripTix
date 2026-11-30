import { useEffect, useState } from 'react'
import { Bus_API, Trip_API } from '../utils/constant'
import useBus from '../hook/useBus'
import { FaStar, FaWifi } from 'react-icons/fa'
import { TbUsers, TbAirConditioning } from 'react-icons/tb'
import { MdBed, MdAirlineSeatReclineNormal } from 'react-icons/md'
import { LuArrowRight, LuClock, LuLoader } from 'react-icons/lu'
import { IoLocationOutline } from 'react-icons/io5'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion'

const getDuration = (dep, arr) => {
  const d1 = new Date(dep)
  let d2 = new Date(arr)
  if (isNaN(d1) || isNaN(d2)) return '--'
  if (d2 < d1) d2.setDate(d2.getDate() + 1)
  const diff = d2 - d1
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  return `${h}h ${m}m`
}

const fmt = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function BusSkeleton() {
  return (
    <div className="bg-slate-800 rounded-2xl p-5 animate-pulse">
      <div className="flex justify-between mb-4">
        <div>
          <div className="h-5 w-32 bg-slate-700 rounded mb-2" />
          <div className="h-3 w-20 bg-slate-700 rounded" />
        </div>
        <div className="h-5 w-12 bg-slate-700 rounded" />
      </div>
      <div className="flex justify-between mb-4">
        {[0,1,2].map(i => <div key={i} className="h-6 w-20 bg-slate-700 rounded" />)}
      </div>
      <div className="h-10 w-full bg-slate-700 rounded-xl" />
    </div>
  )
}

const AvailableBus = () => {
  const searchData = useBus()
  const [buses, setBuses] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    if (!searchData?.routeDetails?.origin || !searchData?.routeDetails?.destination) {
      navigate('/')
      return
    }
    const { origin, destination, date } = searchData.routeDetails
    setLoading(true)
    const params = new URLSearchParams({ origin, destination })
    fetch(`${Bus_API}?${params}`)
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.message || 'Could not load buses.')
        return Array.isArray(payload) ? payload : payload.data || []
      })
      .then(async (routeBuses) => {
        if (!date) return routeBuses
        const tripsByBus = await Promise.all(routeBuses.map(async (bus) => {
          const response = await fetch(`${Trip_API}?busId=${encodeURIComponent(bus._id)}`)
          const payload = await response.json()
          if (!response.ok) return null
          const trip = (payload.data || []).find((item) =>
            String(item.departureDate).slice(0, 10) === date
          )
          return trip ? { ...bus, selectedTripId: trip._id } : null
        }))
        return tripsByBus.filter(Boolean)
      })
      .then((availableBuses) => {
        setBuses(availableBuses)
        if (!availableBuses.length) {
          toast.error(`No departures found for ${origin} to ${destination}${date ? ` on ${date}` : ''}.`)
        }
      })
      .catch((error) => {
        console.error(error)
        setBuses([])
        toast.error(error.message || 'Could not load departures. Please try again.')
      })
      .finally(() => setLoading(false))
  }, [searchData, navigate])

  return (
    <main className="available-page min-h-screen bg-slate-900 py-8 px-4 md:px-8">
      {/* Route header */}
      <div className="available-results max-w-4xl mx-auto mb-6">
        <div className="available-route bg-slate-800 border border-slate-700 rounded-xl px-5 py-3 flex flex-wrap items-center gap-2 text-slate-100">
          <IoLocationOutline className="text-emerald-400 text-lg" />
          <span className="font-bold">{searchData?.routeDetails?.origin}</span>
          <LuArrowRight className="text-slate-400" />
          <span className="font-bold">{searchData?.routeDetails?.destination}</span>
          {searchData?.routeDetails?.date && (
            <span className="ml-auto text-slate-400 text-sm">{searchData.routeDetails.date}</span>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="available-results max-w-4xl mx-auto space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <BusSkeleton key={i} />)
        ) : buses.length === 0 ? (
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
            <div className="text-5xl mb-4">🚌</div>
            <p className="text-white font-semibold text-lg">No buses available</p>
            <p className="text-slate-400 text-sm mt-2">Try a different route or date</p>
            <button
              onClick={() => navigate('/')}
              className="mt-6 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl font-semibold transition-all cursor-pointer"
            >
              Search Again
            </button>
          </div>
        ) : (
          buses.map((bus, i) => (
            <motion.div
              key={bus._id || i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="available-bus-card bg-slate-800 border border-slate-700 hover:border-emerald-500/40 rounded-2xl p-5 shadow-lg hover:-translate-y-0.5 transition-all"
            >
              {/* Top row */}
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h2 className="font-bold text-white text-lg">{bus.operator || bus.name}</h2>
                  <p className="text-slate-400 text-sm">{bus.busType || `${bus.isAc ? 'AC' : 'Non-AC'} ${bus.isSleeper ? 'Sleeper' : 'Seater'}`}</p>
                </div>
                {bus.rating != null && (
                  <div className="flex items-center gap-1 text-yellow-400 text-sm font-semibold bg-yellow-400/10 px-2 py-1 rounded-lg">
                    <FaStar className="text-xs" /> {bus.rating}
                  </div>
                )}
              </div>

              {/* Times */}
              <div className="flex items-center gap-4 mb-4">
                <div className="text-center">
                  <p className="text-xl font-bold text-white">{fmt(bus.dep_time)}</p>
                  <p className="text-xs text-slate-500">Departure</p>
                </div>
                <div className="flex-1 flex items-center gap-2">
                  <div className="flex-1 h-px bg-slate-700" />
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <LuClock className="text-emerald-400" />
                    {getDuration(bus.dep_time, bus.arrivalTime)}
                  </div>
                  <div className="flex-1 h-px bg-slate-700" />
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-white">{fmt(bus.arrivalTime)}</p>
                  <p className="text-xs text-slate-500">Arrival</p>
                </div>
              </div>

              {/* Amenities */}
              <div className="flex flex-wrap gap-2 mb-4">
                {bus.isWifi && <span className="inline-flex items-center gap-1 text-xs bg-indigo-500/15 text-indigo-400 px-2 py-1 rounded-full border border-indigo-500/20"><FaWifi /> Wi-Fi</span>}
                {bus.isAc && <span className="inline-flex items-center gap-1 text-xs bg-sky-500/15 text-sky-400 px-2 py-1 rounded-full border border-sky-500/20"><TbAirConditioning /> AC</span>}
                {bus.isSleeper && <span className="inline-flex items-center gap-1 text-xs bg-purple-500/15 text-purple-400 px-2 py-1 rounded-full border border-purple-500/20"><MdBed /> Sleeper</span>}
                {bus.isSeater && <span className="inline-flex items-center gap-1 text-xs bg-emerald-500/15 text-emerald-400 px-2 py-1 rounded-full border border-emerald-500/20"><MdAirlineSeatReclineNormal /> Seater</span>}
              </div>

              {/* Bottom row */}
              <div className="flex items-center justify-between gap-4 mt-3 pt-3 border-t border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-400 text-sm">
                  <TbUsers className="text-emerald-400" />
                  <span>{bus.totalSeat} seats</span>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Starting from</p>
                    <p className="text-xl font-extrabold text-emerald-400">₹{bus.price}</p>
                  </div>
                  <button
                    onClick={() => navigate(`/seat-selection/${bus._id}`, { state: { tripId: bus.selectedTripId } })}
                    className="seat-select-button bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer shadow-lg shadow-emerald-500/20 whitespace-nowrap"
                  >
                    Select Seats
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </main>
  )
}

export default AvailableBus
