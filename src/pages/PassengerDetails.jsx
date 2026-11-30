import React, { useContext, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock, CreditCard, Loader2, ShieldCheck, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Dialog from '@mui/material/Dialog';
import Box from '@mui/material/Box';
import { Bus_API, Payment_API } from '../utils/constant';
import { apiFetch } from '../utils/apiFetch';
import AuthContext from '../context/AuthContext';
import Login from '../components/Login';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select } from '../components/ui/select';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const loadRazorpayScript = () => {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const PassengerDetails = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [busDetails, setBusDetails] = useState({});
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [passengerDetails, setPassengerDetails] = useState(
    state?.selectedSeats
      ? state.selectedSeats.map((seatId) => ({
          seatId,
          name: '',
          age: '',
          gender: '',
        }))
      : []
  );
  const socketRef = useRef(null);
  const { token } = useContext(AuthContext);

  useEffect(() => {
    if (!token) return;
    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    if (!state?.busId) return;
    const fetchBusDetails = async () => {
      try {
        const res = await fetch(`${Bus_API}/${state.busId}`);
        const json = await res.json();
        setBusDetails(json);
      } catch (err) {
        console.error(err.message);
        toast.error('Failed to load bus details.');
      }
    };
    fetchBusDetails();
  }, [state?.busId]);

  const handlePayment = async () => {
    setPaymentError('');
    if (!token) {
      setShowLoginModal(true);
      return;
    }

    setProcessingPayment(true);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        const sdkErr = 'Failed to load Razorpay payment gateway. Please try again.';
        setPaymentError(sdkErr);
        toast.error(sdkErr);
        return;
      }

      const res = await apiFetch(`${Payment_API}/create-order`, {
        method: 'POST',
        headers: {
          Authorization: token,
        },
        body: JSON.stringify({
          amount: busDetails.price * (state?.selectedSeats?.length || 0),
          tripId: state?.tripId,
          seatIds: state?.selectedSeats,
          passengerDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const errMsg = data.message || 'Failed to initiate payment.';
        setPaymentError(errMsg);
        toast.error(errMsg);
        return;
      }

      const options = {
        key: data.key || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency,
        name: 'TripTix Booking',
        description: 'Bus Ticket Booking',
        order_id: data.id,
        handler: async function (response) {
          try {
            const verifyRes = await apiFetch(`${Payment_API}/verify`, {
              method: 'POST',
              headers: {
                Authorization: token,
              },
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                passengerDetails,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              toast.success('Payment verified & booking confirmed!');
              navigate('/profile');
            } else {
              const verifyErr = verifyData.message || 'Payment verification failed.';
              setPaymentError(verifyErr);
              toast.error(verifyErr);
            }
          } catch (err) {
            console.error('Payment verification error:', err);
            const verifyErr = 'Payment verification failed. Please contact support.';
            setPaymentError(verifyErr);
            toast.error(verifyErr);
          }
        },
        modal: {
          ondismiss: () => {
            const cancelMsg = 'Payment was cancelled.';
            setPaymentError(cancelMsg);
            toast.error(cancelMsg);
            socketRef.current?.emit('unlockSeats', {
              tripId: state?.tripId,
              seatIds: state?.selectedSeats,
            });
          },
        },
        theme: {
          color: '#10b981',
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error('Payment error:', error);
      const errMsg = error.message || 'Payment error occurred.';
      setPaymentError(errMsg);
      toast.error(errMsg);
    } finally {
      setProcessingPayment(false);
    }
  };

  const departureTime = busDetails.dep_time
    ? new Date(busDetails.dep_time).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  const arrivalTime = busDetails.arrivalTime
    ? new Date(busDetails.arrivalTime).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  const getDuration = (depTime, arrTime) => {
    const dep = new Date(depTime);
    const arr = new Date(arrTime);

    if (isNaN(dep) || isNaN(arr)) return '--';

    // for overnight buses
    if (arr < dep) arr.setDate(arr.getDate() + 1);

    const diff = arr - dep;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}h ${minutes}m`;
  };

  const isFormValid = () => {
    return (
      passengerDetails.length > 0 &&
      passengerDetails.every(
        (passenger) =>
          passenger.name.trim() !== '' &&
          passenger.age &&
          passenger.gender !== ''
      )
    );
  };

  const updatePassenger = (index, field, value) => {
    setPassengerDetails((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const seatCount = state?.selectedSeats?.length || 0;
  const totalAmount = (busDetails.price || 0) * seatCount;

  return (
    <div className="passenger-details-page min-h-screen bg-slate-900 text-slate-100 py-8 md:py-12 px-4 sm:px-6 lg:px-12">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="max-w-6xl mx-auto"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <Button
            variant="outline"
            onClick={() => navigate('/available-seat')}
            className="w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Buses
          </Button>

          <div>
            <h1 className="font-bold text-2xl md:text-3xl text-white">
              Passenger Details
            </h1>
            <p className="text-sm md:text-base text-slate-400 mt-0.5">
              Fill details for all {seatCount} selected{' '}
              {seatCount === 1 ? 'passenger' : 'passengers'}
            </p>
          </div>
        </div>

        {seatCount === 0 ? (
          <Card className="bg-slate-800/90 border-slate-700 max-w-lg mx-auto text-center p-8">
            <CardContent className="pt-4 space-y-4">
              <p className="text-slate-300">
                No seats were selected. Please choose your seats first.
              </p>
              <Button onClick={() => navigate('/available-seat')}>
                Browse Available Buses
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Passenger Forms */}
            <div className="lg:col-span-2 flex flex-col gap-5">
              {state?.selectedSeats?.map((seat, index) => (
                <Card key={seat} className="bg-slate-800/90 border-slate-700">
                  <CardHeader className="pb-4 border-b border-slate-700/70">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2.5 text-lg text-white">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                          <User className="w-4 h-4" />
                        </span>
                        Passenger {index + 1}
                      </CardTitle>
                      <Badge variant="default">Seat #{index + 1}</Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-5">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor={`passenger-name-${index}`} className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Full Name *
                        </label>
                        <Input
                          id={`passenger-name-${index}`}
                          type="text"
                          required
                          placeholder="Enter full name"
                          value={passengerDetails[index]?.name || ''}
                          onChange={(e) =>
                            updatePassenger(index, 'name', e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <label htmlFor={`passenger-age-${index}`} className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Age *
                        </label>
                        <Input
                          id={`passenger-age-${index}`}
                          type="number"
                          min="1"
                          max="120"
                          required
                          placeholder="Enter age"
                          value={passengerDetails[index]?.age || ''}
                          onChange={(e) =>
                            updatePassenger(index, 'age', e.target.value)
                          }
                        />
                      </div>

                      <div>
                        <label htmlFor={`passenger-gender-${index}`} className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Gender *
                        </label>
                        <Select
                          id={`passenger-gender-${index}`}
                          value={passengerDetails[index]?.gender || ''}
                          onValueChange={(gender) =>
                            updatePassenger(index, 'gender', gender)
                          }
                          options={[
                            { value: 'Male', label: 'Male' },
                            { value: 'Female', label: 'Female' },
                            { value: 'Other', label: 'Other' },
                          ]}
                          placeholder="Select gender"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Booking & Payment Summary */}
            <Card className="bg-slate-800/90 border-slate-700 h-fit lg:sticky lg:top-24">
              <CardHeader className="border-b border-slate-700/70 pb-4">
                <CardTitle className="text-xl text-white">Booking Summary</CardTitle>
                <p className="text-sm font-medium text-emerald-400 pt-1">
                  {busDetails.operator || 'Bus Operator'}
                  {busDetails.busType ? ` • ${busDetails.busType}` : ''}
                </p>
              </CardHeader>

              <CardContent className="pt-5 space-y-4">
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Departure</span>
                    <span className="font-semibold text-white">{departureTime}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Arrival</span>
                    <span className="font-semibold text-white">{arrivalTime}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      Duration
                    </span>
                    <span className="font-semibold text-white">
                      {getDuration(busDetails.dep_time, busDetails.arrivalTime)}
                    </span>
                  </div>
                </div>

                {paymentError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-400">
                    {paymentError}
                  </div>
                )}

                <div className="border-t border-slate-700/70 pt-4 space-y-2">
                  <div className="flex justify-between text-sm text-slate-300">
                    <span>Base Fare ({seatCount})</span>
                    <span className="font-medium text-slate-100">₹{totalAmount}</span>
                  </div>
                  <div className="flex justify-between items-center font-bold text-xl pt-1">
                    <span className="text-white">Total</span>
                    <span className="text-emerald-400">₹{totalAmount}</span>
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handlePayment}
                  disabled={!isFormValid() || processingPayment}
                >
                  {processingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Initiating Payment...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      Proceed to Payment
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Secured by Razorpay</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </motion.div>

      <Dialog
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        PaperProps={{
          sx: {
            backgroundColor: '#1e293b',
            color: '#f1f5f9',
            borderRadius: '16px',
            border: '1px solid #334155',
          },
        }}
      >
        <Box>
          <Login
            onClose={() => setShowLoginModal(false)}
            redirectOnLogin={false}
            onSuccess={() => {
              setShowLoginModal(false);
            }}
          />
        </Box>
      </Dialog>
    </div>
  );
};

export default PassengerDetails;
