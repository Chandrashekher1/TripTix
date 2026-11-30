import { useState, useEffect, createElement } from 'react'
import { LuSearch, LuLoader, LuBus, LuMapPin, LuClock, LuCalendar, LuWifi, LuWifiOff } from 'react-icons/lu'
import { TbAirConditioning } from 'react-icons/tb'
import { MdBed, MdAirlineSeatReclineNormal } from 'react-icons/md'
import { FaCheckCircle, FaExclamationCircle } from 'react-icons/fa'
import { useSearchParams } from 'react-router-dom'
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion'
import { Track_API } from '../utils/constant'
import { Input } from './ui/input'

const TrackBus = () => {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || searchParams.get('bookingId') || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [trackData, setTrackData] = useState(null)

  const handleTrack = async (q = query) => {
    const sq = q.trim()
    if (!sq) { setError('Please enter a bus number or booking ID'); return }
    setLoading(true); setError(''); setTrackData(null)
    try {
      const res = await fetch(`${Track_API}?q=${encodeURIComponent(sq)}`)
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.message || 'No bus details found.')
      setTrackData(json.data)
    } catch (err) {
      setError(err.message || 'Failed to fetch bus information.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const q = searchParams.get('q') || searchParams.get('bookingId')
    if (q) { setQuery(q); handleTrack(q) }
  }, [])

  const fmtTime = t => t ? new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'N/A'
  const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'

  return (
    <div className="min-h-screen bg-slate-900 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            Track <span className="text-emerald-400">Bus</span>
          </h1>
          <p className="text-slate-400">Search by booking ID or bus number to view schedule &amp; route info</p>
        </motion.div>

        {/* Search */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 mb-6">
          <form onSubmit={e => { e.preventDefault(); handleTrack() }} className="track-search-form flex gap-3">
            <Input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Enter booking ID or bus number (e.g. MH-04-AB-1234)"
              className="flex-1 bg-slate-700 border border-slate-600 text-slate-100 placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold text-sm transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              {loading ? <LuLoader className="animate-spin" /> : <LuSearch />}
              {loading ? 'Searching...' : 'Track'}
            </button>
          </form>
        </div>

        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 mb-6">
            <FaExclamationCircle className="flex-shrink-0" /> {error}
          </div>
        )}

        {/* Empty state */}
        {!trackData && !loading && !error && (
          <div className="track-empty">
            <span>ROUTE BOARD <b>·</b> READY</span>
            <p>Enter a bus number or booking ID to see its route and schedule.</p>
          </div>
        )}

        {/* Results */}
        {trackData && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Bus Card */}
            <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
              <div className="track-result-head">
                <div className="flex items-center gap-3">
                  <LuBus className="text-white text-2xl" />
                  <div>
                    <p className="text-xs text-emerald-100 uppercase tracking-wide">Bus Number</p>
                    <p className="text-white font-bold text-lg">{trackData.bus?.busNumber}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-emerald-100">Operator</p>
                  <p className="text-white font-semibold">{trackData.bus?.operator}</p>
                </div>
              </div>

              <div className="p-5">
                {/* Route */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30" />
                    <div className="w-0.5 h-6 bg-slate-600" />
                    <div className="w-3 h-3 rounded-full bg-red-400 ring-2 ring-red-400/30" />
                  </div>
                  <div className="flex flex-col gap-3">
                    <div>
                      <p className="text-xs text-slate-500">From</p>
                      <p className="text-white font-semibold">{trackData.bus?.route?.origin}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">To</p>
                      <p className="text-white font-semibold">{trackData.bus?.route?.destination}</p>
                    </div>
                  </div>
                </div>

                {/* Times */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
                  {[
                    { icon: LuClock, label: 'Departure', value: fmtTime(trackData.bus?.dep_time) },
                    { icon: LuClock, label: 'Arrival', value: fmtTime(trackData.bus?.arrivalTime) },
                    { icon: LuCalendar, label: 'Journey Date', value: fmtDate(trackData.trip?.departureDate) },
                  ].map(({ icon, label, value }) => (
                    <div key={label} className="bg-slate-700/50 rounded-xl p-3">
                      {createElement(icon, { className: 'text-emerald-400 mb-1' })}
                      <p className="text-xs text-slate-500 mb-1">{label}</p>
                      <p className="text-white font-bold text-sm">{value}</p>
                    </div>
                  ))}
                </div>

                {/* Price / Capacity */}
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                    <p className="text-xs text-slate-400 mb-1">Fare per Seat</p>
                    <p className="text-emerald-400 font-extrabold text-xl">₹{trackData.bus?.price}</p>
                  </div>
                  <div className="bg-slate-700/50 rounded-xl p-3">
                    <p className="text-xs text-slate-400 mb-1">Total Capacity</p>
                    <p className="text-white font-bold text-xl">{trackData.bus?.totalSeats} seats</p>
                  </div>
                </div>

                {/* Amenities */}
                <div className="flex flex-wrap gap-2">
                  {trackData.bus?.amenities?.isAc && <span className="flex items-center gap-1 text-xs bg-sky-500/15 text-sky-400 px-3 py-1 rounded-full border border-sky-500/20"><TbAirConditioning /> AC</span>}
                  {trackData.bus?.amenities?.isSleeper && <span className="flex items-center gap-1 text-xs bg-purple-500/15 text-purple-400 px-3 py-1 rounded-full border border-purple-500/20"><MdBed /> Sleeper</span>}
                  {trackData.bus?.amenities?.isSeater && <span className="flex items-center gap-1 text-xs bg-slate-500/30 text-slate-400 px-3 py-1 rounded-full border border-slate-500/20"><MdAirlineSeatReclineNormal /> Seater</span>}
                  {trackData.bus?.amenities?.isWifi && <span className="flex items-center gap-1 text-xs bg-indigo-500/15 text-indigo-400 px-3 py-1 rounded-full border border-indigo-500/20"><LuWifi /> Wi-Fi</span>}
                </div>
              </div>
            </div>

            {/* Booking info */}
            {trackData.booking && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-white flex items-center gap-2">
                    <FaCheckCircle className="text-emerald-400" /> Your Ticket
                  </h3>
                  <span className="text-xs font-semibold uppercase bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full">
                    {trackData.booking.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-slate-400 text-xs mb-1">Booked Seats</p>
                    <p className="text-white font-bold">{trackData.booking.seats?.join(', ') || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs mb-1">Passengers</p>
                    <p className="text-white font-bold">{trackData.booking.passengerCount}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs mb-1">Booking ID</p>
                    <p className="text-white font-mono text-xs">{trackData.booking.bookingId}</p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  )
}

export default TrackBus
