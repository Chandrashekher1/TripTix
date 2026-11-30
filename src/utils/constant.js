const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

// Keep these paths aligned with TripTix-Backend/src/startup/routes.ts.
export const Signup_API = `${BASE}/api/v1/user/signup`
export const Login_API = `${BASE}/api/v1/login`
// Legacy alias used in older components
export const Login_Api = Login_API
export const Register_API = Signup_API

export const User_API = `${BASE}/api/v1/user`
export const Profile_API = `${BASE}/api/v1/user`

export const Bus_API = `${BASE}/api/v1/bus`
export const Route_API = `${BASE}/api/v1/route`

export const Booking_API = `${BASE}/api/v1/booking`
export const Booking_Base_API = `${BASE}/api/v1/booking`
export const My_Bookings_API = `${BASE}/api/v1/booking/my-bookings`

export const Payment_API = `${BASE}/api/v1/payment`
export const Trip_API = `${BASE}/api/v1/trip`
export const Seat_API = `${BASE}/api/v1/seat`
export const Track_API = `${BASE}/api/v1/bus/track`
export const Bus_Track_API = `${BASE}/api/v1/bus/track`
export const Chat_API = `${BASE}/api/v1/chat`
