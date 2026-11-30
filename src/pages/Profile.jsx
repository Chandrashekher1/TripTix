import React, { useContext, useEffect, useState } from 'react';
import { LuUser, LuMapPin, LuCalendar, LuTicket, LuDownload, LuCircleX, LuLogOut, LuPencil, LuCheck, LuX } from 'react-icons/lu';
import { Booking_Base_API, My_Bookings_API, Profile_API } from '../utils/constant';
import AuthContext from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

const Profile = () => {
  const [activeTab, setActiveTab] = useState('bookings');
  const [data, setData] = useState({});
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Cancellation Modal State
  const [cancelModalBooking, setCancelModalBooking] = useState(null);
  const [selectedSeatsToCancel, setSelectedSeatsToCancel] = useState([]);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState('');

  const navigate = useNavigate();
  const { logout, token, userId } = useContext(AuthContext);

  const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
  };

  useEffect(() => {
    if (!token) {
      navigate('/', { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    if (!token) return;
    fetchUser();
    fetchBookings();
  }, [token]);

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await fetch(My_Bookings_API, {
        method: 'GET',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      if (json.success) {
        setBookings(json.data || []);
      }
    } catch (err) {
      console.error('Error fetching bookings:', err.message);
      toast.error('Failed to load your bookings.');
    } finally {
      setLoadingBookings(false);
    }
  };

  const handleDownloadInvoice = async (bookingId) => {
    setDownloadingId(bookingId);
    try {
      const res = await fetch(`${Booking_Base_API}/${bookingId}/invoice`, {
        method: 'GET',
        headers: {
          Authorization: token,
        },
      });
      if (!res.ok) {
        throw new Error('Failed to download invoice');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TripTix-INV-${bookingId.slice(-8).toUpperCase()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Invoice downloaded.');
    } catch (err) {
      console.error('Error downloading invoice:', err.message);
      toast.error('Could not download invoice. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenCancelModal = (booking) => {
    setCancelModalBooking(booking);
    setSelectedSeatsToCancel([]);
    setCancelError('');
    setCancelSuccessMsg('');
  };

  const handleCloseCancelModal = () => {
    setCancelModalBooking(null);
    setSelectedSeatsToCancel([]);
    setCancelError('');
    setCancelSuccessMsg('');
  };

  const handleToggleSeatCancel = (seatId) => {
    setSelectedSeatsToCancel((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  };

  const handleConfirmCancelSeats = async () => {
    if (!cancelModalBooking || selectedSeatsToCancel.length === 0) return;
    setCancelling(true);
    setCancelError('');
    setCancelSuccessMsg('');

    try {
      const res = await fetch(`${Booking_Base_API}/${cancelModalBooking._id}/cancel-seats`, {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ seatIds: selectedSeatsToCancel }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to cancel seats.');
      }

      const msg = `Cancelled ${selectedSeatsToCancel.length} seat(s). Refund of ₹${json.refundedAmountInr?.toFixed(
        2
      )} will be credited to your original payment method!`;
      setCancelSuccessMsg(msg);
      toast.success(msg);
      await fetchBookings();
      setTimeout(() => {
        handleCloseCancelModal();
      }, 1800);
    } catch (err) {
      console.error('Cancellation error:', err);
      const errMsg = err.message || 'Something went wrong while cancelling seats.';
      setCancelError(errMsg);
      toast.error(errMsg);
    } finally {
      setCancelling(false);
    }
  };

  const fetchUser = async () => {
    try {
      const res = await fetch(`${Profile_API}/me`, {
        method: 'GET',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      if (json.data) {
        setData(json.data);
        setEditName(json.data.name || '');
        setEditEmail(json.data.email || '');
        setEditPhone(json.data.phone || '');
        setEditMode(false);
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
  };

  const updateUser = async () => {
    const targetId = userId || data?._id;
    if (!targetId) {
      toast.error('User ID not found. Please sign in again.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch(`${Profile_API}/${targetId}`, {
        method: 'PATCH',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: editName, email: editEmail, phone: editPhone }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update profile.');
      }
      setData(json.data);
      setEditMode(false);
      toast.success('Profile updated successfully.');
    } catch (err) {
      console.error('Error:', err.message);
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out successfully.');
    navigate('/');
  };

  if (!token) {
    return null;
  }

  return (
    <motion.div
      variants={fadeInUp}
      initial='hidden'
      animate='visible'
      className='min-h-screen bg-slate-950 text-slate-100 py-10 px-4 md:px-8'
    >
      <div className='mx-auto max-w-4xl space-y-6'>
        {/* Profile Header Card */}
        <Card className='border-slate-800 bg-slate-900/90 overflow-hidden'>
          <div className='h-2 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600' />
          <CardContent className='p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6'>
            <div className='flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left'>
              <div className='flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25'>
                <LuUser className='h-9 w-9' />
              </div>
              <div>
                <h1 className='text-2xl md:text-3xl font-bold text-white'>{data.name || 'Traveler'}</h1>
                <div className='mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-sm text-slate-400'>
                  <span>{data.email || '—'}</span>
                  {data.phone && (
                    <>
                      <span className='text-slate-600'>•</span>
                      <span>{data.phone}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <Button
              variant='destructive'
              onClick={handleLogout}
              className='shrink-0'
            >
              <LuLogOut className='h-4 w-4' />
              Sign Out
            </Button>
          </CardContent>
        </Card>

        {/* Tab Switcher */}
        <div className='grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-1.5'>
          <button
            type='button'
            onClick={() => setActiveTab('bookings')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <LuTicket className='h-4 w-4' />
            My Bookings
          </button>
          <button
            type='button'
            onClick={() => setActiveTab('settings')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <LuUser className='h-4 w-4' />
            Profile Settings
          </button>
        </div>

        {/* Profile Settings Tab */}
        {activeTab === 'settings' && (
          <Card className='border-slate-800 bg-slate-900/90'>
            <CardHeader className='flex flex-row items-center justify-between border-b border-slate-800/80 pb-4'>
              <CardTitle className='text-xl'>Personal Information</CardTitle>
              {!editMode && (
                <Button variant='outline' size='sm' onClick={() => setEditMode(true)}>
                  <LuPencil className='h-3.5 w-3.5' />
                  Edit Profile
                </Button>
              )}
            </CardHeader>
            <CardContent className='pt-6 space-y-5'>
              <div className='grid gap-5 sm:grid-cols-2'>
                <div className='space-y-1.5 sm:col-span-2'>
                  <label className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
                    Full Name
                  </label>
                  {editMode ? (
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder='Your full name'
                    />
                  ) : (
                    <p className='text-base font-semibold text-white'>{data?.name || '—'}</p>
                  )}
                </div>

                <div className='space-y-1.5'>
                  <label className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
                    Email Address
                  </label>
                  {editMode ? (
                    <Input
                      type='email'
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder='you@example.com'
                    />
                  ) : (
                    <p className='text-base font-semibold text-white'>{data?.email || '—'}</p>
                  )}
                </div>

                <div className='space-y-1.5'>
                  <label className='text-xs font-semibold uppercase tracking-wider text-slate-400'>
                    Phone Number
                  </label>
                  {editMode ? (
                    <Input
                      type='tel'
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder='Phone number'
                    />
                  ) : (
                    <p className='text-base font-semibold text-white'>{data?.phone || '—'}</p>
                  )}
                </div>
              </div>

              {editMode && (
                <div className='flex items-center gap-3 pt-2'>
                  <Button onClick={updateUser} disabled={savingProfile}>
                    <LuCheck className='h-4 w-4' />
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </Button>
                  <Button
                    variant='outline'
                    onClick={() => {
                      setEditMode(false);
                      setEditName(data.name || '');
                      setEditEmail(data.email || '');
                      setEditPhone(data.phone || '');
                    }}
                  >
                    <LuX className='h-4 w-4' />
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* My Bookings Tab */}
        {activeTab === 'bookings' && (
          <Card className='border-slate-800 bg-slate-900/90'>
            <CardHeader className='border-b border-slate-800/80 pb-4'>
              <CardTitle className='text-xl'>My Bookings</CardTitle>
            </CardHeader>
            <CardContent className='pt-6'>
              {loadingBookings ? (
                <div className='py-12 text-center text-slate-400'>Loading your bookings...</div>
              ) : bookings.length === 0 ? (
                <div className='py-12 text-center space-y-3'>
                  <p className='text-lg font-semibold text-slate-300'>No bookings found yet.</p>
                  <p className='text-sm text-slate-500'>When you book a bus trip, your tickets will appear here.</p>
                  <Button onClick={() => navigate('/')} className='mt-2'>
                    Explore Routes
                  </Button>
                </div>
              ) : (
                <div className='flex flex-col gap-4'>
                  {bookings.map((booking) => {
                    const bus = booking.busId || {};
                    const route = bus.routesId || {};
                    const seatNumbers = (booking.seatIds || [])
                      .map((ts, idx) => ts?.seatId?.seatNumber || `Seat ${idx + 1}`)
                      .join(', ');
                    const journeyDate = booking.tripId?.departureDate
                      ? new Date(booking.tripId.departureDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'N/A';

                    const cancelledSeatIdStrings = new Set(
                      (booking.cancelledSeats || []).map((cs) =>
                        (cs.seatId?._id || cs.seatId || '').toString()
                      )
                    );
                    const activeSeats = (booking.seatIds || []).filter(
                      (ts) => !cancelledSeatIdStrings.has((ts._id || ts).toString())
                    );
                    const isPastDeparture = booking.tripId?.departureDate
                      ? new Date() >= new Date(booking.tripId.departureDate)
                      : false;
                    const canCancel =
                      activeSeats.length > 0 && !isPastDeparture && booking.status !== 'cancelled';

                    const badgeVariant =
                      booking.status === 'confirmed'
                        ? 'default'
                        : booking.status === 'partially_cancelled'
                        ? 'warning'
                        : 'destructive';

                    return (
                      <div
                        key={booking._id}
                        className='rounded-xl border border-slate-800 bg-slate-950/60 p-4 md:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:border-slate-700 transition-colors'
                      >
                        <div className='space-y-1.5'>
                          <div className='flex flex-wrap items-center gap-2.5'>
                            <h3 className='font-bold text-lg text-white capitalize'>
                              {route.origin || 'Origin'} &rarr; {route.destination || 'Destination'}
                            </h3>
                            <Badge variant={badgeVariant} className='uppercase'>
                              {(booking.status || 'confirmed').replace('_', ' ')}
                            </Badge>
                          </div>

                          <p className='text-sm text-slate-300'>
                            {bus.operator || 'Bus'} ({bus.busNumber || 'N/A'})
                            {bus.busType ? ` • ${bus.busType}` : ''}
                          </p>

                          <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400'>
                            <span className='inline-flex items-center gap-1.5'>
                              <LuCalendar className='h-3.5 w-3.5 text-emerald-400' />
                              <span className='font-medium text-slate-200'>{journeyDate}</span>
                            </span>
                            <span>
                              Seats: <span className='font-semibold text-emerald-400'>{seatNumbers || 'N/A'}</span>
                            </span>
                          </div>

                          {booking.cancelledSeats?.length > 0 && (
                            <p className='text-xs text-red-400'>
                              Cancelled ({booking.cancelledSeats.length}):{' '}
                              {booking.cancelledSeats.map((cs) => cs.seatNumber).join(', ')}
                            </p>
                          )}

                          <p className='text-xs text-slate-500'>
                            Passengers: {booking.passengerDetails?.length || 0} • Order ID:{' '}
                            <span className='font-mono text-slate-400'>
                              {booking.razorpayOrderId || 'N/A'}
                            </span>
                          </p>
                        </div>

                        <div className='flex items-center gap-2.5 shrink-0 flex-wrap'>
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => navigate(`/track-bus?bookingId=${booking._id}`)}
                            className='border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300'
                          >
                            <LuMapPin className='h-3.5 w-3.5' />
                            Track Bus
                          </Button>

                          {canCancel && (
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() => handleOpenCancelModal(booking)}
                              className='border-red-500/40 text-red-400 hover:bg-red-500/10 hover:text-red-300'
                            >
                              <LuCircleX className='h-3.5 w-3.5' />
                              Cancel Seats
                            </Button>
                          )}

                          <Button
                            size='sm'
                            onClick={() => handleDownloadInvoice(booking._id)}
                            disabled={downloadingId === booking._id}
                          >
                            <LuDownload className='h-3.5 w-3.5' />
                            {downloadingId === booking._id ? 'Generating...' : 'Invoice (PDF)'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Cancel Seats Modal */}
      {cancelModalBooking && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4'>
          <Card className='max-w-lg w-full border-slate-700 bg-slate-900 shadow-2xl'>
            <CardHeader className='border-b border-slate-800 pb-4'>
              <CardTitle className='text-xl'>Cancel Seats &amp; Pro-Rata Refund</CardTitle>
              <p className='text-sm text-slate-400 pt-1'>
                Select the seats you wish to cancel. A pro-rata refund will be credited to your original payment method.
              </p>
            </CardHeader>

            <CardContent className='pt-5 space-y-4'>
              {cancelError && (
                <div className='p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl'>
                  {cancelError}
                </div>
              )}

              {cancelSuccessMsg && (
                <div className='p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm rounded-xl'>
                  {cancelSuccessMsg}
                </div>
              )}

              <div>
                <label className='block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2'>
                  Available Seats for Cancellation
                </label>
                <div className='flex flex-col gap-2 max-h-56 overflow-y-auto pr-1'>
                  {(() => {
                    const cancelledSet = new Set(
                      (cancelModalBooking.cancelledSeats || []).map((cs) =>
                        (cs.seatId?._id || cs.seatId || '').toString()
                      )
                    );
                    const seatList = cancelModalBooking.seatIds || [];
                    const pricePerSeat = cancelModalBooking.busId?.price || 0;

                    return seatList.map((ts, idx) => {
                      const tsId = (ts._id || ts).toString();
                      const seatNum = ts.seatId?.seatNumber || `Seat ${idx + 1}`;
                      const isCancelled = cancelledSet.has(tsId);
                      const isSelected = selectedSeatsToCancel.includes(tsId);

                      return (
                        <div
                          key={tsId}
                          onClick={() => {
                            if (!isCancelled && !cancelling) handleToggleSeatCancel(tsId);
                          }}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                            isCancelled
                              ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                              : isSelected
                              ? 'bg-red-500/10 border-red-500/50 cursor-pointer'
                              : 'bg-slate-800/50 border-slate-700/70 hover:bg-slate-800 cursor-pointer'
                          }`}
                        >
                          <div className='flex items-center gap-3'>
                            <Input
                              type='checkbox'
                              disabled={isCancelled || cancelling}
                              checked={isSelected}
                              onChange={() => {}}
                              className='w-4 h-4 accent-red-500 rounded cursor-pointer'
                            />
                            <div>
                              <p className='font-semibold text-sm text-white'>{seatNum}</p>
                              <p className='text-xs text-slate-400'>
                                {ts.seatId?.seatPreference || 'Standard'}
                              </p>
                            </div>
                          </div>

                          <div className='text-right'>
                            {isCancelled ? (
                              <Badge variant='destructive'>Already Cancelled</Badge>
                            ) : (
                              <span className='text-sm font-semibold text-emerald-400'>
                                Refund ~₹{pricePerSeat}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Refund Calculation Preview */}
              <div className='p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-1.5'>
                <div className='flex justify-between text-sm text-slate-400'>
                  <span>Selected Seats:</span>
                  <span className='font-semibold text-white'>{selectedSeatsToCancel.length}</span>
                </div>
                <div className='flex justify-between text-sm text-slate-400'>
                  <span>Estimated Refund:</span>
                  <span className='font-bold text-emerald-400'>
                    ₹{((cancelModalBooking.busId?.price || 0) * selectedSeatsToCancel.length).toFixed(2)}
                  </span>
                </div>
                <p className='text-[11px] text-slate-500 pt-1.5 border-t border-slate-800'>
                  * 100% refund calculated pro-rata per seat. Handled securely via Razorpay.
                </p>
              </div>

              <div className='flex justify-end gap-3 pt-1'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={handleCloseCancelModal}
                  disabled={cancelling}
                >
                  Close
                </Button>
                <Button
                  type='button'
                  variant='destructive'
                  onClick={handleConfirmCancelSeats}
                  disabled={cancelling || selectedSeatsToCancel.length === 0}
                >
                  {cancelling ? 'Processing Refund...' : `Confirm Cancellation (${selectedSeatsToCancel.length})`}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </motion.div>
  );
};

export default Profile;
