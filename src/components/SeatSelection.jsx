import React, { useContext, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Armchair, ArrowLeft, Calendar, Loader2, ShieldCheck, User } from 'lucide-react';
import { io } from 'socket.io-client';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Bus_API, Seat_API, Trip_API } from '../utils/constant';
import AuthContext from '../context/AuthContext';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const SeatSelection = () => {
  const { id: busId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state;
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [message, setMessage] = useState('');
  const [trips, setTrips] = useState([]);
  const [tripId, setTripId] = useState('');
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [locking, setLocking] = useState(false);
  const socketRef = useRef(null);
  const { token, isGuest } = useContext(AuthContext);

  useEffect(() => {
    fetchBusDetails();
    fetchTrips();
  }, [busId]);

  useEffect(() => {
    if (!tripId) return;
    setSelectedSeats([]);
    fetchSeats();

    if (!token) return;

    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('joinTrip', { tripId });
    });

    socket.on('connect_error', (err) => {
      const errMsg =
        err.message === 'Invalid token'
          ? 'Your session has expired. Please log in again.'
          : 'Live seat updates are unavailable.';
      setMessage(errMsg);
      toast.error(errMsg);
    });

    socket.on('seatsUpdated', ({ tripId: updatedTripId, seatIds, status, userId }) => {
      if (updatedTripId !== tripId) return;
      setSeats((prev) =>
        prev.map((seat) =>
          seatIds.includes(seat._id) ? { ...seat, status, userId } : seat
        )
      );
      if (status !== 'available') {
        setSelectedSeats((prev) => prev.filter((id) => !seatIds.includes(id)));
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [tripId, token]);

  const fetchTrips = async () => {
    try {
      const res = await fetch(`${Trip_API}?busId=${busId}`);
      const json = await res.json();
      const list = json.data || [];
      setTrips(list);
      if (list.length === 0) {
        setSeats([]);
        setTripId('');
        setMessage('No trips are scheduled for this bus.');
        return;
      }
      const requestedTrip = list.find((trip) => trip._id === routeState?.tripId);
      const upcoming = list.find((t) => new Date(t.departureDate) >= new Date());
      setTripId((requestedTrip || upcoming || list[0])._id);
    } catch (err) {
      console.error('Error:', err.message);
      toast.error('Failed to load scheduled trips.');
    }
  };

  const fetchSeats = async () => {
    setLoadingSeats(true);
    try {
      const res = await fetch(`${Seat_API}/trip/${tripId}`);
      const json = await res.json();
      if (json.success) {
        setSeats(json.data || []);
        setMessage('');
      } else {
        setSeats([]);
        setMessage(json.message || 'Failed to fetch seats.');
      }
    } catch (err) {
      console.error('Error:', err.message);
      toast.error('Failed to load seat map.');
    } finally {
      setLoadingSeats(false);
    }
  };

  const fetchBusDetails = async () => {
    try {
      const res = await fetch(`${Bus_API}/${busId}`);
      const json = await res.json();
      setSelectedBus(json);
    } catch (err) {
      console.error('Error:', err.message);
    }
  };

  const toggleSeatSelection = (seatId, status) => {
    if (status !== 'available') return;
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats((prev) => prev.filter((id) => id !== seatId));
    } else {
      setSelectedSeats((prev) => [...prev, seatId]);
    }
  };

  const handleBooking = () => {
    if (isGuest) {
      setSelectedSeats([]);
      toast.error('Guest browsing is for seat previews. Sign in to reserve seats.');
      navigate('/login', { state: { from: location } });
      return;
    }
    if (selectedSeats.length === 0) {
      toast.error('Please select at least one seat.');
      return;
    }
    const socket = socketRef.current;
    if (!token || !socket) {
      const loginMsg = 'Please log in to book seats.';
      setMessage(loginMsg);
      toast.error(loginMsg);
      return;
    }

    setLocking(true);
    socket
      .timeout(5000)
      .emit('lockSeats', { tripId, seatIds: selectedSeats }, (err, response) => {
        setLocking(false);
        if (err) {
          const timeoutMsg = 'The server did not respond. Please try again.';
          setMessage(timeoutMsg);
          toast.error(timeoutMsg);
          return;
        }
        if (!response.success) {
          const failMsg = response.message || 'Could not reserve the selected seats.';
          setMessage(failMsg);
          toast.error(failMsg);
          setSelectedSeats([]);
          fetchSeats();
          return;
        }
        toast.success('Seats reserved! Proceed to passenger details.');
        navigate('/passenger-details', {
          state: { busId, tripId, selectedSeats },
        });
      });
  };

  const totalFare = selectedSeats.length * (selectedBus?.price || 0);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 px-4 sm:px-6 lg:px-12 py-8 md:py-12">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="max-w-6xl mx-auto"
      >
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <Button
            variant="outline"
            onClick={() => navigate('/available-seat')}
            className="w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Buses
          </Button>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h1 className="font-bold text-2xl md:text-3xl text-white">
                {selectedBus?.operator || 'Bus'}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                {selectedBus?.isAc && <Badge variant="info">AC</Badge>}
                {selectedBus?.isSleeper && <Badge variant="secondary">Sleeper</Badge>}
                {selectedBus?.busType && (
                  <Badge variant="default">{selectedBus.busType}</Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Seat Map Card */}
          <Card className="lg:col-span-2 bg-slate-800/90 border-slate-700">
            <CardHeader className="border-b border-slate-700/70 pb-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle className="text-xl md:text-2xl text-white">
                  Select Your Seats
                </CardTitle>

                {trips.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                    <select
                      value={tripId}
                      onChange={(e) => setTripId(e.target.value)}
                      className="h-9 rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {trips.map((trip) => (
                        <option key={trip._id} value={trip._id}>
                          {new Date(trip.departureDate).toLocaleDateString([], {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-5 pt-4 text-xs sm:text-sm text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded border border-slate-600 bg-slate-900 inline-block" />
                  <span>Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded border border-emerald-400 bg-emerald-500/20 inline-block" />
                  <span className="text-emerald-400 font-medium">Selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded border border-slate-700 bg-slate-700/70 inline-block" />
                  <span className="text-slate-400">Booked / Locked</span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              {/* Driver Cabin */}
              <div className="flex items-center justify-center gap-2 mb-6 py-3 px-4 bg-slate-900/80 border border-slate-700/80 rounded-xl">
                <User className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                  Driver Cabin
                </span>
              </div>

              {/* Seat Grid */}
              {loadingSeats ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                  <span className="text-sm">Loading seat map...</span>
                </div>
              ) : seats.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  {message || 'No seats available for this trip.'}
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 justify-items-center">
                  {seats.map((seat) => {
                    const isSelected = selectedSeats.includes(seat._id);
                    const isAvailable = seat.status === 'available';

                    let seatClasses =
                      'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-500/60 hover:bg-slate-800 cursor-pointer';
                    if (isSelected) {
                      seatClasses =
                        'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/15 cursor-pointer';
                    } else if (!isAvailable) {
                      seatClasses =
                        'bg-slate-800/50 border-slate-700/50 text-slate-500 cursor-not-allowed opacity-60';
                    }

                    return (
                      <button
                        type="button"
                        key={seat._id}
                        disabled={!isAvailable}
                        onClick={() => toggleSeatSelection(seat._id, seat.status)}
                        aria-label={`Seat ${seat.seatNumber} (${seat.status})`}
                        className={`w-full max-w-[96px] flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border transition-all ${seatClasses}`}
                      >
                        <Armchair
                          className={`w-6 h-6 ${
                            isSelected
                              ? 'text-emerald-400'
                              : isAvailable
                              ? 'text-slate-300'
                              : 'text-slate-600'
                          }`}
                        />
                        <span className="text-xs font-semibold tracking-wide">
                          {seat.seatNumber}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {message && seats.length > 0 && (
                <p className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-center text-sm text-red-400">
                  {message}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Booking Summary Card */}
          <Card className="bg-slate-800/90 border-slate-700 h-fit lg:sticky lg:top-24">
            <CardHeader className="border-b border-slate-700/70 pb-4">
              <CardTitle className="text-xl text-white">Booking Summary</CardTitle>
            </CardHeader>

            <CardContent className="pt-5 space-y-5">
              <div>
                <p className="text-sm font-medium text-slate-400 mb-2.5">
                  Selected Seats
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedSeats.length > 0 ? (
                    selectedSeats.map((seatId) => {
                      const seatObj = seats.find((s) => s._id === seatId);
                      return (
                        <Badge key={seatId} variant="default" className="px-3 py-1">
                          Seat {seatObj?.seatNumber || seatId}
                        </Badge>
                      );
                    })
                  ) : (
                    <p className="text-slate-500 text-sm">No seats selected yet</p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-700/70 pt-4 space-y-2.5">
                <div className="flex justify-between text-sm text-slate-300">
                  <span>Seats ({selectedSeats.length})</span>
                  <span className="font-medium text-slate-100">₹{totalFare}</span>
                </div>
                <div className="flex justify-between items-center font-bold text-lg pt-1">
                  <span className="text-white">Total Fare</span>
                  <span className="text-emerald-400">₹{totalFare}</span>
                </div>
              </div>

              {isGuest && (
                <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs leading-relaxed text-emerald-800">
                  Guest mode lets you explore the seat map. Sign in before reserving seats.
                </p>
              )}

              <Button
                className="w-full"
                size="lg"
                onClick={handleBooking}
                disabled={selectedSeats.length === 0 || locking}
              >
                {locking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Reserving Seats...
                  </>
                ) : (
                  isGuest ? 'Sign in to book' : 'Proceed to Book'
                )}
              </Button>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Real-time seat locking enabled</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </div>
  );
};

export default SeatSelection;
