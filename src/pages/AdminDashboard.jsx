import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Bus_API, Profile_API, Route_API, Seat_API, Trip_API } from '../utils/constant';
import AuthContext from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

const emptyBus = {
  routesId: '',
  busNumber: '',
  busType: '',
  operator: '',
  dep_time: '',
  arrivalTime: '',
  isAc: false,
  isSleeper: false,
  isSeater: true,
  isWifi: false,
  price: '',
  totalSeat: '',
  rating: '1',
};

const emptyRoute = { origin: '', destination: '', distance: '' };
const emptySeat = { seatNumber: '', seatPreference: 'window' };

const tabs = [
  ['buses', 'Buses'],
  ['seats', 'Seat layouts'],
  ['trips', 'Trips'],
  ['routes', 'Routes'],
];

const toDateTimeInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

function Field({ label, children }) {
  return (
    <label className='flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400'>
      <span>{label}</span>
      {children}
    </label>
  );
}

const selectClassName =
  'flex h-10 w-full rounded-xl border border-slate-700 bg-slate-800/90 px-3.5 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-transparent transition-all';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { token, logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('buses');
  const [authorized, setAuthorized] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState('');
  const [seats, setSeats] = useState([]);
  const [trips, setTrips] = useState([]);
  const [busForm, setBusForm] = useState(emptyBus);
  const [routeForm, setRouteForm] = useState(emptyRoute);
  const [seatForm, setSeatForm] = useState(emptySeat);
  const [tripDate, setTripDate] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  const headers = useMemo(() => ({ Authorization: token }), [token]);

  const request = useCallback(
    async (url, options = {}) => {
      const response = await fetch(url, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || data.error || 'Request failed.');
      return data;
    },
    [headers]
  );

  const loadCatalog = useCallback(async () => {
    const [routeResult, busResult] = await Promise.all([
      request(`${Route_API.replace('?', '')}/admin/all`),
      request(`${Bus_API}/admin/all`),
    ]);
    setRoutes(routeResult.data || []);
    setBuses(busResult.data || []);
  }, [request]);

  const loadBusInventory = useCallback(
    async (busId) => {
      if (!busId) {
        setSeats([]);
        setTrips([]);
        return;
      }
      const [seatResult, tripResult] = await Promise.all([
        request(`${Seat_API}/${busId}`),
        request(`${Trip_API}?busId=${busId}`),
      ]);
      setSeats(seatResult.data || []);
      setTrips(tripResult.data || []);
    },
    [request]
  );

  useEffect(() => {
    if (!token) {
      setAuthorized(false);
      return;
    }
    const load = async () => {
      try {
        const profile = await request(`${Profile_API}/me`);
        if (!profile.data?.isAdmin) {
          localStorage.removeItem('isAdmin');
          setAuthorized(false);
          return;
        }
        localStorage.setItem('isAdmin', 'true');
        setAuthorized(true);
        await loadCatalog();
      } catch {
        setAuthorized(false);
      }
    };
    load();
  }, [token, request, loadCatalog]);

  useEffect(() => {
    loadBusInventory(selectedBusId).catch((err) => {
      setSeats([]);
      setTrips([]);
      if (selectedBusId) toast.error(err.message);
    });
  }, [selectedBusId, loadBusInventory]);

  const run = async (work, successMessage) => {
    setBusy(true);
    try {
      const didRun = await work();
      if (didRun !== false && successMessage) {
        toast.success(successMessage);
      }
    } catch (err) {
      toast.error(err.message || 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const saveRoute = () =>
    run(
      async () => {
        const method = editingId ? 'PATCH' : 'POST';
        const url = editingId
          ? `${Route_API.replace('?', '')}/${editingId}`
          : Route_API.replace('?', '');
        await request(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(routeForm),
        });
        setRouteForm(emptyRoute);
        setEditingId(null);
        await loadCatalog();
      },
      editingId ? 'Route updated.' : 'Route created.'
    );

  const saveBus = () =>
    run(
      async () => {
        const form = new FormData();
        Object.entries(busForm).forEach(([key, value]) => form.append(key, String(value)));
        const method = editingId ? 'PATCH' : 'POST';
        const url = editingId ? `${Bus_API}/${editingId}` : Bus_API;
        await request(url, { method, body: form });
        setBusForm(emptyBus);
        setEditingId(null);
        await loadCatalog();
      },
      editingId ? 'Bus updated.' : 'Bus created.'
    );

  const saveSeat = () =>
    run(
      async () => {
        if (!selectedBusId) throw new Error('Choose a bus first.');
        const method = editingId ? 'PATCH' : 'POST';
        const url = editingId ? `${Seat_API}/${editingId}` : `${Seat_API}/add`;
        const body = editingId ? seatForm : { ...seatForm, busId: selectedBusId };
        await request(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        setSeatForm(emptySeat);
        setEditingId(null);
        await loadBusInventory(selectedBusId);
      },
      editingId ? 'Seat updated.' : 'Seat created.'
    );

  const saveTrip = () =>
    run(
      async () => {
        if (!selectedBusId || !tripDate) throw new Error('Choose a bus and departure date.');
        const method = editingId ? 'PATCH' : 'POST';
        const url = editingId ? `${Trip_API}/${editingId}` : Trip_API;
        const body = editingId
          ? { departureDate: new Date(tripDate).toISOString() }
          : { busId: selectedBusId, departureDate: new Date(tripDate).toISOString() };
        await request(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        setTripDate('');
        setEditingId(null);
        await loadBusInventory(selectedBusId);
      },
      editingId ? 'Trip updated.' : 'Trip and its seat inventory created.'
    );

  const remove = (url, successMessage, reload) =>
    run(async () => {
      if (!window.confirm('This action cannot be undone. Continue?')) return false;
      await request(url, { method: 'DELETE' });
      await reload();
    }, successMessage);

  const selectBus = (id) => {
    setSelectedBusId(id);
    setEditingId(null);
    setSeatForm(emptySeat);
    setTripDate('');
  };

  if (authorized === null) {
    return (
      <div className='min-h-screen bg-slate-950 p-12 text-center text-slate-400'>
        Checking administrator access…
      </div>
    );
  }

  if (!authorized) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-slate-950 px-6 text-center text-slate-100'>
        <Card className='max-w-md w-full border-slate-800 bg-slate-900/90 p-6 space-y-4'>
          <Badge variant='destructive' className='mx-auto'>
            Restricted Area
          </Badge>
          <h1 className='text-2xl font-bold text-white'>Administrator access required</h1>
          <p className='text-sm text-slate-400'>
            Sign in with an account whose <code className='text-emerald-400'>isAdmin</code> value is enabled.
          </p>
          <Button onClick={() => navigate('/admin/login')} className='w-full'>
            Admin sign in
          </Button>
        </Card>
      </main>
    );
  }

  const selectedBus = buses.find((bus) => bus._id === selectedBusId);

  return (
    <main className='admin-page min-h-screen bg-slate-950 px-4 py-10 text-slate-100 md:px-8'>
      <div className='mx-auto max-w-7xl space-y-8'>
        <Card className='border-slate-800 bg-slate-900/90'>
          <CardContent className='p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
            <div>
              <div className='flex items-center gap-2.5'>
                <Badge variant='default' className='uppercase tracking-wider'>
                  TripTix Admin
                </Badge>
              </div>
              <h1 className='mt-2 text-3xl font-bold text-white'>Admin console</h1>
              <p className='mt-1 text-sm text-slate-400'>
                Manage route catalog, buses, physical seat layouts, and trips.
              </p>
            </div>
            <div className='flex gap-2.5'>
              <Button variant='outline' onClick={() => navigate('/')}>
                Customer site
              </Button>
              <Button
                variant='destructive'
                onClick={() => {
                  localStorage.removeItem('isAdmin');
                  logout();
                  toast.success('Signed out.');
                  navigate('/');
                }}
              >
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>

        <section className='admin-stat-strip' aria-label='Current catalog totals'>
          {[
            ['Routes', routes.length, 'Active in the catalog'],
            ['Buses', buses.length, 'Available to schedule'],
            ['Seat layouts', seats.length, selectedBus ? `For ${selectedBus.busNumber}` : 'Select a bus to inspect'],
            ['Trips', trips.length, selectedBus ? `For ${selectedBus.busNumber}` : 'Select a bus to inspect'],
          ].map(([label, value, note]) => (
            <Card key={label} className='admin-stat-card'>
              <CardContent className='p-5'>
                <p>{label}</p>
                <strong>{value}</strong>
                <span>{note}</span>
              </CardContent>
            </Card>
          ))}
        </section>

        <div className='admin-tab-bar flex flex-wrap gap-2' aria-label='Dashboard sections'>
          {tabs.map(([key, label]) => (
            <Button
              key={key}
              variant={activeTab === key ? 'default' : 'outline'}
              onClick={() => {
                setActiveTab(key);
                setEditingId(null);
              }}
            >
              {label}
            </Button>
          ))}
        </div>

        {activeTab === 'routes' && (
          <section className='grid gap-6 lg:grid-cols-[370px_1fr]'>
            <Card className='h-fit border-slate-800 bg-slate-900/90'>
              <CardHeader>
                <CardTitle>{editingId ? 'Edit route' : 'Add route'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveRoute();
                  }}
                  className='space-y-4'
                >
                  <Field label='Origin'>
                    <Input
                      required
                      value={routeForm.origin}
                      onChange={(e) => setRouteForm({ ...routeForm, origin: e.target.value })}
                    />
                  </Field>
                  <Field label='Destination'>
                    <Input
                      required
                      value={routeForm.destination}
                      onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })}
                    />
                  </Field>
                  <Field label='Distance (km)'>
                    <Input
                      required
                      type='number'
                      min='1'
                      value={routeForm.distance}
                      onChange={(e) => setRouteForm({ ...routeForm, distance: e.target.value })}
                    />
                  </Field>
                  <div className='pt-2 flex gap-2'>
                    <Button disabled={busy} type='submit'>
                      {editingId ? 'Save route' : 'Create route'}
                    </Button>
                    {editingId && (
                      <Button
                        type='button'
                        variant='outline'
                        onClick={() => {
                          setEditingId(null);
                          setRouteForm(emptyRoute);
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Table
              columns={['Origin', 'Destination', 'Distance', 'Actions']}
              rows={routes.map((route) => [
                <span className='font-medium text-white' key={`o-${route._id}`}>
                  {route.origin}
                </span>,
                <span className='font-medium text-white' key={`d-${route._id}`}>
                  {route.destination}
                </span>,
                `${route.distance} km`,
                <div className='flex gap-2' key={route._id}>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => {
                      setEditingId(route._id);
                      setRouteForm({
                        origin: route.origin,
                        destination: route.destination,
                        distance: route.distance,
                      });
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size='sm'
                    variant='destructive'
                    onClick={() =>
                      remove(`${Route_API.replace('?', '')}/${route._id}`, 'Route deleted.', loadCatalog)
                    }
                  >
                    Delete
                  </Button>
                </div>,
              ])}
              empty='No routes yet.'
            />
          </section>
        )}

        {activeTab === 'buses' && (
          <section className='grid gap-6 lg:grid-cols-[420px_1fr]'>
            <Card className='h-fit border-slate-800 bg-slate-900/90'>
              <CardHeader>
                <CardTitle>{editingId ? 'Edit bus' : 'Add bus'}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveBus();
                  }}
                  className='space-y-4'
                >
                  <div className='grid gap-4 sm:grid-cols-2'>
                    <Field label='Route'>
                      <select
                        required
                        value={busForm.routesId}
                        onChange={(e) => setBusForm({ ...busForm, routesId: e.target.value })}
                        className={selectClassName}
                      >
                        <option value=''>Select</option>
                        {routes.map((route) => (
                          <option key={route._id} value={route._id}>
                            {route.origin} → {route.destination}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label='Bus number'>
                      <Input
                        required
                        value={busForm.busNumber}
                        onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })}
                      />
                    </Field>
                    <Field label='Operator'>
                      <Input
                        required
                        value={busForm.operator}
                        onChange={(e) => setBusForm({ ...busForm, operator: e.target.value })}
                      />
                    </Field>
                    <Field label='Bus type'>
                      <Input
                        required
                        value={busForm.busType}
                        onChange={(e) => setBusForm({ ...busForm, busType: e.target.value })}
                      />
                    </Field>
                    <Field label='Departure'>
                      <Input
                        required
                        type='datetime-local'
                        value={busForm.dep_time}
                        onChange={(e) => setBusForm({ ...busForm, dep_time: e.target.value })}
                      />
                    </Field>
                    <Field label='Arrival'>
                      <Input
                        required
                        type='datetime-local'
                        value={busForm.arrivalTime}
                        onChange={(e) => setBusForm({ ...busForm, arrivalTime: e.target.value })}
                      />
                    </Field>
                    <Field label='Fare (₹)'>
                      <Input
                        required
                        type='number'
                        min='0'
                        value={busForm.price}
                        onChange={(e) => setBusForm({ ...busForm, price: e.target.value })}
                      />
                    </Field>
                    <Field label='Seats'>
                      <Input
                        required
                        type='number'
                        min='1'
                        value={busForm.totalSeat}
                        onChange={(e) => setBusForm({ ...busForm, totalSeat: e.target.value })}
                      />
                    </Field>
                  </div>

                  <div className='grid grid-cols-2 gap-3 pt-1'>
                    {[
                      ['isAc', 'Air conditioned'],
                      ['isSeater', 'Seater'],
                      ['isSleeper', 'Sleeper'],
                      ['isWifi', 'Wi-Fi'],
                    ].map(([key, label]) => (
                      <label className='flex items-center gap-2 text-sm text-slate-300 cursor-pointer' key={key}>
                        <Input
                          type='checkbox'
                          className='h-4 w-4 accent-emerald-500 rounded'
                          checked={busForm[key]}
                          onChange={(e) => setBusForm({ ...busForm, [key]: e.target.checked })}
                        />
                        {label}
                      </label>
                    ))}
                  </div>

                  <div className='pt-2 flex gap-2'>
                    <Button disabled={busy} type='submit'>
                      {editingId ? 'Save bus' : 'Create bus'}
                    </Button>
                    {editingId && (
                      <Button
                        type='button'
                        variant='outline'
                        onClick={() => {
                          setEditingId(null);
                          setBusForm(emptyBus);
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Table
              columns={['Bus', 'Route', 'Fare', 'Actions']}
              rows={buses.map((bus) => [
                <div key={bus._id}>
                  <strong className='text-white'>{bus.busNumber}</strong>
                  <div className='text-xs text-slate-400'>
                    {bus.operator} · {bus.busType}
                  </div>
                </div>,
                `${bus.routesId?.origin || 'Unknown'} → ${bus.routesId?.destination || 'route'}`,
                <span className='font-semibold text-emerald-400' key={`p-${bus._id}`}>
                  ₹{bus.price}
                </span>,
                <div className='flex gap-2' key={`a-${bus._id}`}>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => {
                      setEditingId(bus._id);
                      setBusForm({
                        routesId: bus.routesId?._id || bus.routesId,
                        busNumber: bus.busNumber,
                        busType: bus.busType,
                        operator: bus.operator,
                        dep_time: toDateTimeInput(bus.dep_time),
                        arrivalTime: toDateTimeInput(bus.arrivalTime),
                        isAc: bus.isAc,
                        isSleeper: bus.isSleeper,
                        isSeater: bus.isSeater,
                        isWifi: bus.isWifi,
                        price: bus.price,
                        totalSeat: bus.totalSeat,
                        rating: bus.rating || 1,
                      });
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size='sm'
                    variant='destructive'
                    onClick={() => remove(`${Bus_API}/${bus._id}`, 'Bus deleted.', loadCatalog)}
                  >
                    Delete
                  </Button>
                </div>,
              ])}
              empty='No buses yet. Add a route, then add a bus.'
            />
          </section>
        )}

        {(activeTab === 'seats' || activeTab === 'trips') && (
          <section className='space-y-6'>
            <Card className='border-slate-800 bg-slate-900/90'>
              <CardContent className='p-5 space-y-2'>
                <Field label='Selected bus'>
                  <select
                    value={selectedBusId}
                    onChange={(e) => selectBus(e.target.value)}
                    className={`${selectClassName} max-w-xl`}
                  >
                    <option value=''>Choose a bus</option>
                    {buses.map((bus) => (
                      <option key={bus._id} value={bus._id}>
                        {bus.busNumber} — {bus.operator}
                      </option>
                    ))}
                  </select>
                </Field>
                {selectedBus && (
                  <p className='text-sm text-slate-400'>
                    Managing <span className='font-semibold text-emerald-400'>{selectedBus.busNumber}</span>. Add its
                    physical seat layout before creating a trip.
                  </p>
                )}
              </CardContent>
            </Card>

            {activeTab === 'seats' && (
              <div className='grid gap-6 lg:grid-cols-[330px_1fr]'>
                <Card className='h-fit border-slate-800 bg-slate-900/90'>
                  <CardHeader>
                    <CardTitle>{editingId ? 'Edit seat' : 'Add physical seat'}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveSeat();
                      }}
                      className='space-y-4'
                    >
                      <Field label='Seat number'>
                        <Input
                          required
                          placeholder='A1'
                          value={seatForm.seatNumber}
                          onChange={(e) => setSeatForm({ ...seatForm, seatNumber: e.target.value })}
                        />
                      </Field>
                      <Field label='Preference'>
                        <select
                          value={seatForm.seatPreference}
                          onChange={(e) => setSeatForm({ ...seatForm, seatPreference: e.target.value })}
                          className={selectClassName}
                        >
                          <option value='window'>Window</option>
                          <option value='aisle'>Aisle</option>
                          <option value='middle'>Middle</option>
                        </select>
                      </Field>
                      <div className='pt-2 flex gap-2'>
                        <Button disabled={busy || !selectedBusId} type='submit'>
                          {editingId ? 'Save seat' : 'Add seat'}
                        </Button>
                        {editingId && (
                          <Button
                            type='button'
                            variant='outline'
                            onClick={() => {
                              setEditingId(null);
                              setSeatForm(emptySeat);
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <Table
                  columns={['Seat', 'Preference', 'Actions']}
                  rows={seats.map((seat) => [
                    <span className='font-semibold text-white' key={`sn-${seat._id}`}>
                      {seat.seatNumber}
                    </span>,
                    <Badge variant='secondary' className='capitalize' key={`sp-${seat._id}`}>
                      {seat.seatPreference}
                    </Badge>,
                    <div className='flex gap-2' key={seat._id}>
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => {
                          setEditingId(seat._id);
                          setSeatForm({
                            seatNumber: seat.seatNumber,
                            seatPreference: seat.seatPreference,
                          });
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size='sm'
                        variant='destructive'
                        onClick={() =>
                          remove(`${Seat_API}/${seat._id}`, 'Seat removed.', () =>
                            loadBusInventory(selectedBusId)
                          )
                        }
                      >
                        Delete
                      </Button>
                    </div>,
                  ])}
                  empty='Select a bus to manage its physical seat layout.'
                />
              </div>
            )}

            {activeTab === 'trips' && (
              <div className='grid gap-6 lg:grid-cols-[360px_1fr]'>
                <Card className='h-fit border-slate-800 bg-slate-900/90'>
                  <CardHeader>
                    <CardTitle>{editingId ? 'Edit trip' : 'Schedule trip'}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveTrip();
                      }}
                      className='space-y-4'
                    >
                      <Field label='Departure date and time'>
                        <Input
                          required
                          type='datetime-local'
                          value={tripDate}
                          onChange={(e) => setTripDate(e.target.value)}
                        />
                      </Field>
                      <div className='pt-2 flex gap-2'>
                        <Button disabled={busy || !selectedBusId} type='submit'>
                          {editingId ? 'Save trip' : 'Create trip inventory'}
                        </Button>
                        {editingId && (
                          <Button
                            type='button'
                            variant='outline'
                            onClick={() => {
                              setEditingId(null);
                              setTripDate('');
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <Table
                  columns={['Departure', 'Trip ID', 'Actions']}
                  rows={trips.map((trip) => [
                    <span className='font-medium text-white' key={`td-${trip._id}`}>
                      {new Date(trip.departureDate).toLocaleString()}
                    </span>,
                    <span className='font-mono text-xs text-slate-400' key={`ti-${trip._id}`}>
                      {trip._id}
                    </span>,
                    <div className='flex gap-2' key={trip._id}>
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => {
                          setEditingId(trip._id);
                          setTripDate(toDateTimeInput(trip.departureDate));
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size='sm'
                        variant='destructive'
                        onClick={() =>
                          remove(`${Trip_API}/${trip._id}`, 'Trip and its inventory deleted.', () =>
                            loadBusInventory(selectedBusId)
                          )
                        }
                      >
                        Delete
                      </Button>
                    </div>,
                  ])}
                  empty='Select a bus to see its trips.'
                />
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function Table({ columns, rows, empty }) {
  return (
    <Card className='overflow-hidden border-slate-800 bg-slate-900/90'>
      <div className='overflow-x-auto'>
        <table className='min-w-full text-left text-sm'>
          <thead className='bg-slate-950/60 text-xs font-semibold uppercase tracking-wider text-slate-400'>
            <tr>
              {columns.map((column) => (
                <th className='px-5 py-4' key={column}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className='divide-y divide-slate-800/80 text-slate-300'>
            {rows.length > 0 ? (
              rows.map((row, rowIndex) => (
                <tr key={rowIndex} className='hover:bg-slate-800/40 transition-colors'>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className='px-5 py-4'>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className='px-5 py-10 text-center text-slate-500'>
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
