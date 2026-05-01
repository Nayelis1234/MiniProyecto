import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  MapPin,
  Plane,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  XCircle
} from 'lucide-react';
import { hasSupabaseConfig, supabase } from './lib/supabase';

const STORAGE_KEYS = {
  flights: 'aerolinea_flights',
  reservations: 'aerolinea_reservations',
  users: 'aerolinea_users',
  session: 'aerolinea_session'
};

const INITIAL_ADMIN = {
  id: 'admin-principal',
  email: 'admin@aerolinea.com',
  password: 'Admin123',
  nombre: 'Administrador Principal',
  rol: 'admin',
  fixed: true
};

const emptyFlight = {
  origen: '',
  destino: '',
  fecha: '',
  hora: '',
  precio: '',
  capacidad: ''
};

const emptyReservation = {
  nombre_pasajero: '',
  pasajeros: 1
};

const initialFlights = [
  {
    id: 1,
    origen: 'Santo Domingo',
    destino: 'Punta Cana',
    fecha_salida: '2026-05-08T09:30:00',
    precio: 95,
    capacidad: 42
  },
  {
    id: 2,
    origen: 'Santo Domingo',
    destino: 'Madrid',
    fecha_salida: '2026-05-12T20:45:00',
    precio: 780,
    capacidad: 118
  },
  {
    id: 3,
    origen: 'Santiago',
    destino: 'Nueva York',
    fecha_salida: '2026-05-16T07:15:00',
    precio: 420,
    capacidad: 86
  },
  {
    id: 4,
    origen: 'Santo Domingo',
    destino: 'Miami',
    fecha_salida: '2026-05-20T13:10:00',
    precio: 265,
    capacidad: 74
  }
];

const destinationCards = [
  {
    city: 'Punta Cana',
    copy: 'Playas abiertas, hoteles frente al mar y salidas frecuentes.',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80'
  },
  {
    city: 'Madrid',
    copy: 'Conexiones internacionales para viajes de trabajo o vacaciones.',
    image: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=900&q=80'
  },
  {
    city: 'Nueva York',
    copy: 'Rutas directas, horarios flexibles y reservas en minutos.',
    image: 'https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?auto=format&fit=crop&w=900&q=80'
  }
];

function readStorage(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function formatDate(value) {
  return new Intl.DateTimeFormat('es-DO', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

function formatMoney(value) {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'USD'
  }).format(Number(value));
}

function makeCode() {
  return `AC-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function buildProfile(user) {
  return {
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    rol: user.rol
  };
}

function getLocalUsers() {
  const users = readStorage(STORAGE_KEYS.users, []);
  const hasInitialAdmin = users.some((user) => user.email === INITIAL_ADMIN.email);
  const nextUsers = hasInitialAdmin ? users : [INITIAL_ADMIN, ...users];
  if (!hasInitialAdmin) writeStorage(STORAGE_KEYS.users, nextUsers);
  return nextUsers;
}

export default function App() {
  const [session, setSession] = useState(() => (!hasSupabaseConfig ? readStorage(STORAGE_KEYS.session, null) : null));
  const [profile, setProfile] = useState(() => (!hasSupabaseConfig ? readStorage(STORAGE_KEYS.session, null)?.user?.profile ?? null : null));
  const [flights, setFlights] = useState(() => (!hasSupabaseConfig ? readStorage(STORAGE_KEYS.flights, initialFlights) : []));
  const [reservations, setReservations] = useState(() => (!hasSupabaseConfig ? readStorage(STORAGE_KEYS.reservations, []) : []));
  const [localUsers, setLocalUsers] = useState(() => (!hasSupabaseConfig ? getLocalUsers() : []));
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ nombre: '', email: '', password: '' });
  const [userForm, setUserForm] = useState({ nombre: '', email: '', password: '', rol: 'cliente' });
  const [editingUserId, setEditingUserId] = useState(null);
  const [flightForm, setFlightForm] = useState(emptyFlight);
  const [reservationForm, setReservationForm] = useState(emptyReservation);
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [editingFlightId, setEditingFlightId] = useState(null);
  const [filters, setFilters] = useState({ origen: '', destino: '', fecha: '' });
  const [loading, setLoading] = useState(hasSupabaseConfig);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(
    hasSupabaseConfig
      ? ''
      : 'Sistema local activo. Clientes se registran y el administrador inicial gestiona usuarios, vuelos y reservas.'
  );

  const isAdmin = profile?.rol === 'admin';

  const reservedSeatsByFlight = useMemo(() => {
    return reservations.reduce((totals, reservation) => {
      if (reservation.estado !== 'cancelado') {
        const flightId = reservation.vuelos?.id ?? reservation.vuelo_id;
        totals[flightId] = (totals[flightId] ?? 0) + Number(reservation.pasajeros ?? 1);
      }
      return totals;
    }, {});
  }, [reservations]);

  const filteredFlights = useMemo(() => {
    return flights
      .filter((flight) => {
        const fromMatch = flight.origen.toLowerCase().includes(filters.origen.toLowerCase());
        const toMatch = flight.destino.toLowerCase().includes(filters.destino.toLowerCase());
        const dateMatch = !filters.fecha || flight.fecha_salida.slice(0, 10) === filters.fecha;
        return fromMatch && toMatch && dateMatch;
      })
      .sort((a, b) => new Date(a.fecha_salida) - new Date(b.fecha_salida));
  }, [flights, filters]);

  const visibleReservations = useMemo(
    () =>
      isAdmin
        ? reservations
        : reservations.filter((reservation) => reservation.usuario_id === session?.user?.id),
    [isAdmin, reservations, session?.user?.id]
  );

  const visibleActiveReservations = useMemo(
    () => visibleReservations.filter((reservation) => reservation.estado !== 'cancelado'),
    [visibleReservations]
  );

  useEffect(() => {
    if (hasSupabaseConfig) return;
    writeStorage(STORAGE_KEYS.flights, flights);
  }, [flights]);

  useEffect(() => {
    if (hasSupabaseConfig) return;
    writeStorage(STORAGE_KEYS.reservations, reservations);
  }, [reservations]);

  useEffect(() => {
    if (hasSupabaseConfig) return;
    writeStorage(STORAGE_KEYS.users, localUsers);
  }, [localUsers]);

  useEffect(() => {
    if (hasSupabaseConfig) return;
    if (session) {
      writeStorage(STORAGE_KEYS.session, session);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.session);
    }
  }, [session]);

  useEffect(() => {
    if (!hasSupabaseConfig) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!hasSupabaseConfig) return;
    loadFlights();
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      if (hasSupabaseConfig) setReservations([]);
      loadFlights();
      return;
    }

    if (!hasSupabaseConfig) {
      setProfile(session.user.profile);
      loadFlights();
      return;
    }

    loadProfile();
    loadFlights();
  }, [session?.user?.id]);

  async function loadProfile() {
    const { data, error } = await supabase
      .from('perfiles')
      .select('id, nombre, rol')
      .eq('id', session.user.id)
      .single();

    if (error) {
      setMessage(error.message);
      return;
    }

    const nextProfile = { ...data, email: session.user.email };
    setProfile(nextProfile);
    loadReservations(nextProfile.rol);
  }

  async function loadFlights() {
    if (!hasSupabaseConfig) {
      setFlights((currentFlights) => [...currentFlights].sort((a, b) => new Date(a.fecha_salida) - new Date(b.fecha_salida)));
      setMessage('Vuelos actualizados.');
      return;
    }

    const { data, error } = await supabase
      .from('vuelos')
      .select('*')
      .order('fecha_salida', { ascending: true });

    if (error) {
      setMessage(error.message);
      return;
    }

    setFlights(data ?? []);
  }

  async function loadReservations(role = profile?.rol) {
    let query = supabase
      .from('reservas')
      .select('id, estado, fecha_reserva, codigo, pasajeros, nombre_pasajero, usuario_id, vuelo_id, vuelos(id, origen, destino, fecha_salida, precio, capacidad)')
      .order('fecha_reserva', { ascending: false });

    if (role !== 'admin') {
      query = query.eq('usuario_id', session.user.id);
    }

    const { data, error } = await query;

    if (error) {
      setMessage(error.message);
      return;
    }

    setReservations(data ?? []);
  }

  async function handleAuth(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    const email = authForm.email.trim().toLowerCase();
    const name = authForm.nombre.trim();
    const credentials = {
      email,
      password: authForm.password
    };

    if (!hasSupabaseConfig) {
      const users = localUsers.length ? localUsers : getLocalUsers();
      const existingUser = users.find((user) => user.email === email);

      if (authMode === 'signup' && existingUser) {
        setSaving(false);
        setMessage('Ese correo ya existe. Inicia sesión.');
        return;
      }

      if (authMode === 'login' && (!existingUser || existingUser.password !== authForm.password)) {
        setSaving(false);
        setMessage('Correo o contraseña incorrectos.');
        return;
      }

      const nextUser =
        existingUser ??
        {
          id: `user-${Date.now()}`,
          email,
          password: authForm.password,
          nombre: name || email,
          rol: 'cliente'
        };

      if (!existingUser) {
        setLocalUsers([...users, nextUser]);
      }

      const nextProfile = buildProfile(nextUser);
      setSession({ user: { id: nextUser.id, email, profile: nextProfile } });
      setProfile(nextProfile);
      setAuthForm({ nombre: '', email: '', password: '' });
      setSaving(false);
      setMessage(`Sesión iniciada como ${nextProfile.rol}.`);
      return;
    }

    const response =
      authMode === 'login'
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp({
            ...credentials,
            options: { data: { nombre: name } }
          });

    setSaving(false);

    if (response.error) {
      setMessage(response.error.message);
      return;
    }

    setAuthForm({ nombre: '', email: '', password: '' });
    setMessage(authMode === 'login' ? 'Sesión iniciada.' : 'Cuenta creada. Revisa tu correo si Supabase requiere confirmación.');
  }

  async function signOut() {
    if (hasSupabaseConfig) {
      await supabase.auth.signOut();
    }

    setSession(null);
    setProfile(null);
    setSelectedFlight(null);
    setFilters({ origen: '', destino: '', fecha: '' });
    if (!hasSupabaseConfig) {
      setFlights(readStorage(STORAGE_KEYS.flights, initialFlights));
    }
    setMessage('Sesión cerrada.');
  }

  function openReservation(flight) {
    if (!session?.user) {
      setMessage('Inicia sesión para reservar.');
      return;
    }

    setSelectedFlight(flight);
    setReservationForm({
      nombre_pasajero: profile?.nombre || session.user.email || '',
      pasajeros: 1
    });
    setMessage('');
  }

  async function reserveFlight(event) {
    event.preventDefault();
    if (!selectedFlight) return;

    const seatsRequested = Number(reservationForm.pasajeros);
    const availableSeats = selectedFlight.capacidad - (reservedSeatsByFlight[selectedFlight.id] ?? 0);

    if (!reservationForm.nombre_pasajero.trim() || seatsRequested < 1) {
      setMessage('Completa el nombre del pasajero y la cantidad de asientos.');
      return;
    }

    if (seatsRequested > availableSeats) {
      setMessage(`Solo quedan ${availableSeats} asientos disponibles para este vuelo.`);
      return;
    }

    setSaving(true);
    const code = makeCode();

    if (!hasSupabaseConfig) {
      setReservations((currentReservations) => [
        {
          id: Date.now(),
          codigo: code,
          estado: 'confirmado',
          fecha_reserva: new Date().toISOString(),
          usuario_id: session.user.id,
          usuario_email: session.user.email,
          vuelo_id: selectedFlight.id,
          nombre_pasajero: reservationForm.nombre_pasajero.trim(),
          pasajeros: seatsRequested,
          vuelos: selectedFlight
        },
        ...currentReservations
      ]);
      setSelectedFlight(null);
      setSaving(false);
      setMessage(`Reserva confirmada. Código ${code}.`);
      return;
    }

    const { error } = await supabase.from('reservas').insert({
      usuario_id: session.user.id,
      vuelo_id: selectedFlight.id,
      estado: 'confirmado',
      codigo: code,
      pasajeros: seatsRequested,
      nombre_pasajero: reservationForm.nombre_pasajero.trim()
    });
    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setSelectedFlight(null);
    setMessage(`Reserva confirmada. Código ${code}.`);
    loadReservations(profile?.rol);
  }

  async function cancelReservation(id) {
    setSaving(true);

    if (!hasSupabaseConfig) {
      setReservations((currentReservations) =>
        currentReservations.map((reservation) =>
          reservation.id === id ? { ...reservation, estado: 'cancelado' } : reservation
        )
      );
      setSaving(false);
      setMessage('Reserva cancelada.');
      return;
    }

    const { error } = await supabase.from('reservas').update({ estado: 'cancelado' }).eq('id', id);
    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage('Reserva cancelada.');
    loadReservations(profile?.rol);
  }

  async function saveFlight(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    const payload = {
      origen: flightForm.origen.trim(),
      destino: flightForm.destino.trim(),
      fecha_salida: flightForm.fecha && flightForm.hora ? `${flightForm.fecha}T${flightForm.hora}` : '',
      precio: Number(flightForm.precio),
      capacidad: Number(flightForm.capacidad)
    };

    if (!payload.origen || !payload.destino || !payload.fecha_salida || payload.precio <= 0 || payload.capacidad <= 0) {
      setSaving(false);
      setMessage('Completa el vuelo con precio y capacidad válidos.');
      return;
    }

    if (!hasSupabaseConfig) {
      setFlights((currentFlights) => {
        const nextFlight = {
          ...payload,
          id: editingFlightId ?? Math.max(0, ...currentFlights.map((flight) => Number(flight.id))) + 1
        };

        const nextFlights = editingFlightId
          ? currentFlights.map((flight) => (flight.id === editingFlightId ? nextFlight : flight))
          : [...currentFlights, nextFlight];

        return nextFlights.sort((a, b) => new Date(a.fecha_salida) - new Date(b.fecha_salida));
      });
      setReservations((currentReservations) =>
        currentReservations.map((reservation) =>
          reservation.vuelo_id === editingFlightId ? { ...reservation, vuelos: { ...reservation.vuelos, ...payload } } : reservation
        )
      );
      setFlightForm(emptyFlight);
      setEditingFlightId(null);
      setFilters({ origen: '', destino: '', fecha: '' });
      setSaving(false);
      setMessage(editingFlightId ? 'Vuelo actualizado.' : 'Vuelo creado.');
      return;
    }

    const request = editingFlightId
      ? supabase.from('vuelos').update(payload).eq('id', editingFlightId)
      : supabase.from('vuelos').insert(payload);

    const { error } = await request;
    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setFlightForm(emptyFlight);
    setEditingFlightId(null);
    setFilters({ origen: '', destino: '', fecha: '' });
    setMessage(editingFlightId ? 'Vuelo actualizado.' : 'Vuelo creado.');
    loadFlights();
  }

  async function deleteFlight(id) {
    const confirmed = window.confirm('¿Eliminar este vuelo? También se cancelarán sus reservas asociadas.');
    if (!confirmed) return;

    setSaving(true);

    if (!hasSupabaseConfig) {
      setFlights((currentFlights) => currentFlights.filter((flight) => flight.id !== id));
      setReservations((currentReservations) =>
        currentReservations.map((reservation) =>
          reservation.vuelo_id === id ? { ...reservation, estado: 'cancelado' } : reservation
        )
      );
      setSaving(false);
      setMessage('Vuelo eliminado.');
      return;
    }

    const { error } = await supabase.from('vuelos').delete().eq('id', id);
    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage('Vuelo eliminado.');
    loadFlights();
  }

  async function saveUser(event) {
    event.preventDefault();
    if (!isAdmin) return;

    const payload = {
      nombre: userForm.nombre.trim(),
      email: userForm.email.trim().toLowerCase(),
      password: userForm.password,
      rol: userForm.rol
    };

    if (!payload.nombre || !payload.email || (!editingUserId && payload.password.length < 6)) {
      setMessage('Completa nombre, correo y una contraseña de mínimo 6 caracteres.');
      return;
    }

    if (hasSupabaseConfig) {
      if (!editingUserId) {
        setMessage('En Supabase, crea el usuario en Auth y luego cambia su rol desde el panel de perfiles.');
        return;
      }

      const { error } = await supabase
        .from('perfiles')
        .update({ nombre: payload.nombre, rol: payload.rol })
        .eq('id', editingUserId);

      if (error) {
        setMessage(error.message);
        return;
      }

      setUserForm({ nombre: '', email: '', password: '', rol: 'cliente' });
      setEditingUserId(null);
      setMessage('Usuario actualizado.');
      return;
    }

    const duplicate = localUsers.some((user) => user.email === payload.email && user.id !== editingUserId);
    if (duplicate) {
      setMessage('Ya existe un usuario con ese correo.');
      return;
    }

    setLocalUsers((currentUsers) => {
      if (editingUserId) {
        return currentUsers.map((user) =>
          user.id === editingUserId
            ? {
                ...user,
                nombre: payload.nombre,
                email: user.fixed ? user.email : payload.email,
                password: payload.password || user.password,
                rol: user.fixed ? 'admin' : payload.rol
              }
            : user
        );
      }

      return [
        ...currentUsers,
        {
          id: `user-${Date.now()}`,
          ...payload,
          fixed: false
        }
      ];
    });

    if (editingUserId === session?.user?.id) {
      const currentUser = localUsers.find((user) => user.id === editingUserId);
      const nextProfile = {
        id: editingUserId,
        email: currentUser?.fixed ? currentUser.email : payload.email,
        nombre: payload.nombre,
        rol: currentUser?.fixed ? 'admin' : payload.rol
      };
      setProfile(nextProfile);
      setSession({ user: { id: editingUserId, email: payload.email, profile: nextProfile } });
    }

    setUserForm({ nombre: '', email: '', password: '', rol: 'cliente' });
    setEditingUserId(null);
    setMessage(editingUserId ? 'Usuario actualizado.' : 'Usuario creado.');
  }

  function editUser(user) {
    setEditingUserId(user.id);
    setUserForm({
      nombre: user.nombre,
      email: user.email,
      password: '',
      rol: user.rol
    });
  }

  function deleteUser(id) {
    const user = localUsers.find((currentUser) => currentUser.id === id);
    if (!user || user.fixed) {
      setMessage('El administrador principal no se puede eliminar.');
      return;
    }

    if (id === session?.user?.id) {
      setMessage('No puedes eliminar el usuario con la sesión abierta.');
      return;
    }

    const confirmed = window.confirm(`¿Eliminar el usuario ${user.email}? Sus reservas quedarán canceladas.`);
    if (!confirmed) return;

    setLocalUsers((currentUsers) => currentUsers.filter((currentUser) => currentUser.id !== id));
    setReservations((currentReservations) =>
      currentReservations.map((reservation) =>
        reservation.usuario_id === id ? { ...reservation, estado: 'cancelado' } : reservation
      )
    );
    setMessage('Usuario eliminado.');
  }

  function editFlight(flight) {
    setEditingFlightId(flight.id);
    setFlightForm({
      origen: flight.origen,
      destino: flight.destino,
      fecha: flight.fecha_salida.slice(0, 10),
      hora: flight.fecha_salida.slice(11, 16),
      precio: flight.precio,
      capacidad: flight.capacidad
    });
  }

  function resetSystemData() {
    window.localStorage.removeItem(STORAGE_KEYS.flights);
    window.localStorage.removeItem(STORAGE_KEYS.reservations);
    setFlights(initialFlights);
    setReservations([]);
    setSelectedFlight(null);
    setMessage('Datos del sistema reiniciados.');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#inicio">
          <span className="brand-mark">
            <Plane size={24} />
          </span>
          <span>
            <strong>Aerolínea Caribe</strong>
            <small>Operaciones y reservas</small>
          </span>
        </a>

        <nav className="nav-links" aria-label="Navegación principal">
          <a href="#vuelos">Vuelos</a>
          <a href="#reservas">Reservas</a>
          <a href="#destinos">Destinos</a>
        </nav>

        <div className="session-area">
          {profile && (
            <span className="role-pill">
              {isAdmin ? <ShieldCheck size={16} /> : <Ticket size={16} />}
              {profile.nombre || session.user.email} · {profile.rol}
            </span>
          )}
          {session && (
            <button className="icon-button" type="button" onClick={signOut} title="Cerrar sesión">
              <LogOut size={18} />
            </button>
          )}
        </div>
      </header>

      {message && <div className="notice">{message}</div>}

      <section className="hero" id="inicio">
        <div className="hero-content">
          <span className="eyebrow">
            <Plane size={16} />
            Aerolínea Caribe
          </span>
          <h1>Reserva vuelos y administra rutas desde un panel completo.</h1>
          <p>Clientes se registran para reservar. Administradores gestionan vuelos, reservas y usuarios con permisos separados.</p>
          <div className="hero-actions">
            <a className="primary-link" href="#vuelos">
              <Search size={18} />
              Buscar vuelos
            </a>
            <a className="secondary-link" href="#reservas">
              <Ticket size={18} />
              Mis reservas
            </a>
          </div>
        </div>

        <form className="booking-strip" onSubmit={(event) => event.preventDefault()}>
          <label>
            <span>Origen</span>
            <input
              value={filters.origen}
              onChange={(event) => setFilters({ ...filters, origen: event.target.value })}
              placeholder="Santo Domingo"
            />
          </label>
          <label>
            <span>Destino</span>
            <input
              value={filters.destino}
              onChange={(event) => setFilters({ ...filters, destino: event.target.value })}
              placeholder="Madrid"
            />
          </label>
          <label>
            <span>Fecha</span>
            <input
              type="date"
              value={filters.fecha}
              onChange={(event) => setFilters({ ...filters, fecha: event.target.value })}
            />
          </label>
          <a className="search-link" href="#vuelos">
            <Search size={18} />
            Disponibilidad
          </a>
        </form>
      </section>

      <section className="stats-band" aria-label="Resumen de la plataforma">
        <div>
          <strong>{flights.length}</strong>
          <span>vuelos activos</span>
        </div>
        <div>
          <strong>{visibleActiveReservations.length}</strong>
          <span>{isAdmin ? 'reservas del sistema' : 'reservas tuyas'}</span>
        </div>
        <div>
          <strong>{visibleActiveReservations.reduce((total, reservation) => total + Number(reservation.pasajeros ?? 1), 0)}</strong>
          <span>{isAdmin ? 'asientos vendidos' : 'asientos tuyos'}</span>
        </div>
        <div>
          <strong>{isAdmin ? 'Admin' : 'Cliente'}</strong>
          <span>panel actual</span>
        </div>
      </section>

      <main className="layout">
        <section className="main-column" id="vuelos">
          <div className="toolbar">
            <div>
              <h2>Vuelos disponibles</h2>
              <p>{filteredFlights.length} rutas encontradas</p>
            </div>
            <button className="ghost-button" type="button" onClick={loadFlights}>
              <RefreshCw size={17} />
              Actualizar
            </button>
          </div>

          <div className="filters">
            <label>
              <Search size={17} />
              <input
                value={filters.origen}
                onChange={(event) => setFilters({ ...filters, origen: event.target.value })}
                placeholder="Filtrar origen"
              />
            </label>
            <label>
              <Search size={17} />
              <input
                value={filters.destino}
                onChange={(event) => setFilters({ ...filters, destino: event.target.value })}
                placeholder="Filtrar destino"
              />
            </label>
            <label>
              <CalendarDays size={17} />
              <input
                type="date"
                value={filters.fecha}
                onChange={(event) => setFilters({ ...filters, fecha: event.target.value })}
              />
            </label>
          </div>

          <div className="flight-grid">
            {loading && <p className="empty-state">Cargando vuelos...</p>}
            {!loading && filteredFlights.length === 0 && <p className="empty-state">No hay vuelos con esos filtros.</p>}
            {filteredFlights.map((flight) => {
              const reservedSeats = reservedSeatsByFlight[flight.id] ?? 0;
              const availableSeats = Math.max(0, flight.capacidad - reservedSeats);
              const soldOut = availableSeats === 0;

              return (
                <article className="flight-card" key={flight.id}>
                  <div className="route">
                    <strong>{flight.origen}</strong>
                    <Plane size={18} />
                    <strong>{flight.destino}</strong>
                  </div>
                  <div className="flight-meta">
                    <span>
                      <CalendarDays size={16} />
                      {formatDate(flight.fecha_salida)}
                    </span>
                    <span>
                      <Users size={16} />
                      {availableSeats} disponibles
                    </span>
                    <span className="price">{formatMoney(flight.precio)}</span>
                  </div>
                  <div className="seat-meter" aria-label={`${availableSeats} asientos disponibles`}>
                    <span style={{ width: `${Math.min(100, (reservedSeats / flight.capacidad) * 100)}%` }} />
                  </div>
                  <div className="card-actions">
                    {!isAdmin && (
                      <button type="button" onClick={() => openReservation(flight)} disabled={saving || soldOut}>
                        <Ticket size={17} />
                        {soldOut ? 'Agotado' : 'Reservar'}
                      </button>
                    )}
                    {isAdmin && (
                      <>
                        <button className="secondary-button" type="button" onClick={() => editFlight(flight)}>
                          Editar
                        </button>
                        <button className="danger-button" type="button" onClick={() => deleteFlight(flight.id)} title="Eliminar vuelo">
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <aside className="side-column" id="reservas">
          {!session ? (
            <section className="panel">
              <div className="panel-heading">
                {authMode === 'login' ? <LogIn size={22} /> : <UserPlus size={22} />}
                <h2>{authMode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</h2>
              </div>
              <form className="stack-form" onSubmit={handleAuth}>
                {authMode === 'signup' && (
                  <input
                    required
                    value={authForm.nombre}
                    onChange={(event) => setAuthForm({ ...authForm, nombre: event.target.value })}
                    placeholder="Nombre"
                  />
                )}
                <input
                  required
                  type="email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                  placeholder="Correo"
                />
                <input
                  required
                  minLength={6}
                  type="password"
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  placeholder="Contraseña"
                />
                <button type="submit" disabled={saving}>
                  {authMode === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
                  {authMode === 'login' ? 'Entrar' : 'Registrarme'}
                </button>
              </form>
              <button
                className="text-button"
                type="button"
                onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              >
                {authMode === 'login' ? 'Crear una cuenta nueva' : 'Ya tengo cuenta'}
              </button>

            </section>
          ) : (
            <>
              {selectedFlight && (
                <section className="panel booking-panel">
                  <div className="panel-heading">
                    <Ticket size={22} />
                    <h2>Confirmar reserva</h2>
                  </div>
                  <div className="selected-flight">
                    <strong>
                      {selectedFlight.origen} a {selectedFlight.destino}
                    </strong>
                    <span>{formatDate(selectedFlight.fecha_salida)}</span>
                    <span>{formatMoney(selectedFlight.precio)} por asiento</span>
                  </div>
                  <form className="stack-form" onSubmit={reserveFlight}>
                    <input
                      required
                      value={reservationForm.nombre_pasajero}
                      onChange={(event) => setReservationForm({ ...reservationForm, nombre_pasajero: event.target.value })}
                      placeholder="Nombre del pasajero"
                    />
                    <input
                      required
                      min="1"
                      type="number"
                      value={reservationForm.pasajeros}
                      onChange={(event) => setReservationForm({ ...reservationForm, pasajeros: event.target.value })}
                      placeholder="Asientos"
                    />
                    <button type="submit" disabled={saving}>
                      <CheckCircle2 size={17} />
                      Confirmar reserva
                    </button>
                    <button className="secondary-button" type="button" onClick={() => setSelectedFlight(null)}>
                      Cancelar
                    </button>
                  </form>
                </section>
              )}

              <section className="panel">
                <div className="panel-heading">
                  <Ticket size={22} />
                  <h2>{isAdmin ? 'Todas las reservas' : 'Mis reservas'}</h2>
                </div>
                <div className="reservation-list">
                  {visibleReservations.length === 0 && (
                    <p className="empty-state">{isAdmin ? 'No hay reservas registradas.' : 'Todavía no tienes reservas.'}</p>
                  )}
                  {visibleReservations.map((reservation) => (
                    <article className="reservation-item" key={reservation.id}>
                      <div>
                        <strong>
                          {reservation.vuelos?.origen} a {reservation.vuelos?.destino}
                        </strong>
                        <span>{reservation.vuelos && formatDate(reservation.vuelos.fecha_salida)}</span>
                      </div>
                      <div className="reservation-details">
                        <span>{reservation.codigo || 'Sin código'}</span>
                        <span>{reservation.pasajeros ?? 1} asiento(s)</span>
                        <span>{reservation.nombre_pasajero}</span>
                        {isAdmin && <span>{reservation.usuario_email || reservation.usuario_id}</span>}
                      </div>
                      <div className="reservation-footer">
                        <span className={`status ${reservation.estado}`}>{reservation.estado}</span>
                        {reservation.estado !== 'cancelado' && (
                          <button
                            className="text-danger-button"
                            type="button"
                            onClick={() => cancelReservation(reservation.id)}
                            disabled={saving}
                          >
                            <XCircle size={16} />
                            Cancelar
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          {isAdmin && (
            <section className="panel">
              <div className="panel-heading">
                <Plus size={22} />
                <h2>{editingFlightId ? 'Editar vuelo' : 'Nuevo vuelo'}</h2>
              </div>
              <form className="stack-form" onSubmit={saveFlight}>
                <input
                  required
                  value={flightForm.origen}
                  onChange={(event) => setFlightForm({ ...flightForm, origen: event.target.value })}
                  placeholder="Origen"
                />
                <input
                  required
                  value={flightForm.destino}
                  onChange={(event) => setFlightForm({ ...flightForm, destino: event.target.value })}
                  placeholder="Destino"
                />
                <div className="form-row">
                  <label>
                    <span>Fecha</span>
                    <input
                      required
                      type="date"
                      value={flightForm.fecha}
                      onChange={(event) => setFlightForm({ ...flightForm, fecha: event.target.value })}
                    />
                  </label>
                  <label>
                    <span>Hora</span>
                    <input
                      required
                      type="time"
                      value={flightForm.hora}
                      onChange={(event) => setFlightForm({ ...flightForm, hora: event.target.value })}
                    />
                  </label>
                </div>
                <input
                  required
                  min="1"
                  step="0.01"
                  type="number"
                  value={flightForm.precio}
                  onChange={(event) => setFlightForm({ ...flightForm, precio: event.target.value })}
                  placeholder="Precio"
                />
                <input
                  required
                  min="1"
                  type="number"
                  value={flightForm.capacidad}
                  onChange={(event) => setFlightForm({ ...flightForm, capacidad: event.target.value })}
                  placeholder="Capacidad"
                />
                <button type="submit" disabled={saving}>
                  <Plus size={17} />
                  {editingFlightId ? 'Guardar cambios' : 'Crear vuelo'}
                </button>
                {editingFlightId && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => {
                      setEditingFlightId(null);
                      setFlightForm(emptyFlight);
                    }}
                  >
                    Cancelar edición
                  </button>
                )}
                {!hasSupabaseConfig && (
                  <button className="text-button" type="button" onClick={resetSystemData}>
                    Reiniciar vuelos y reservas
                  </button>
                )}
              </form>
            </section>
          )}

          {isAdmin && (
            <section className="panel">
              <div className="panel-heading">
                <UserCog size={22} />
                <h2>{editingUserId ? 'Editar usuario' : 'Nuevo usuario'}</h2>
              </div>
              <form className="stack-form" onSubmit={saveUser}>
                <input
                  required
                  value={userForm.nombre}
                  onChange={(event) => setUserForm({ ...userForm, nombre: event.target.value })}
                  placeholder="Nombre"
                />
                <input
                  required
                  type="email"
                  value={userForm.email}
                  onChange={(event) => setUserForm({ ...userForm, email: event.target.value })}
                  placeholder="Correo"
                  disabled={
                    (hasSupabaseConfig && Boolean(editingUserId)) ||
                    localUsers.some((user) => user.id === editingUserId && user.fixed)
                  }
                />
                <input
                  minLength={6}
                  required={!editingUserId}
                  type="password"
                  value={userForm.password}
                  onChange={(event) => setUserForm({ ...userForm, password: event.target.value })}
                  placeholder={editingUserId ? 'Nueva contraseña opcional' : 'Contraseña'}
                  disabled={hasSupabaseConfig}
                />
                <select
                  value={userForm.rol}
                  onChange={(event) => setUserForm({ ...userForm, rol: event.target.value })}
                  disabled={localUsers.some((user) => user.id === editingUserId && user.fixed)}
                >
                  <option value="cliente">Cliente</option>
                  <option value="admin">Administrador</option>
                </select>
                <button type="submit" disabled={saving}>
                  <UserPlus size={17} />
                  {editingUserId ? 'Guardar usuario' : 'Crear usuario'}
                </button>
                {editingUserId && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => {
                      setEditingUserId(null);
                      setUserForm({ nombre: '', email: '', password: '', rol: 'cliente' });
                    }}
                  >
                    Cancelar edición
                  </button>
                )}
              </form>

              <div className="user-list">
                {!hasSupabaseConfig &&
                  localUsers.map((user) => (
                    <article className="user-item" key={user.id}>
                      <div>
                        <strong>{user.nombre}</strong>
                        <span>{user.email}</span>
                      </div>
                      <span className={`status ${user.rol}`}>{user.rol}</span>
                      <div className="mini-actions">
                        <button className="secondary-button" type="button" onClick={() => editUser(user)}>
                          Editar
                        </button>
                        <button
                          className="danger-button"
                          type="button"
                          onClick={() => deleteUser(user.id)}
                          disabled={user.fixed || user.id === session?.user?.id}
                          title="Eliminar usuario"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
                {hasSupabaseConfig && (
                  <p className="empty-state">
                    En Supabase, crea usuarios en Auth. Desde este panel puedes cambiar el rol de perfiles existentes.
                  </p>
                )}
              </div>
            </section>
          )}
        </aside>
      </main>

      <section className="destinations-section" id="destinos">
        <div className="section-heading">
          <span className="eyebrow dark">
            <MapPin size={16} />
            Destinos destacados
          </span>
          <h2>Rutas listas para vender desde el primer día</h2>
        </div>
        <div className="destination-grid">
          {destinationCards.map((destination) => (
            <article className="destination-card" key={destination.city}>
              <img src={destination.image} alt={destination.city} />
              <div>
                <h3>{destination.city}</h3>
                <p>{destination.copy}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="service-band">
        <div>
          <Clock3 size={22} />
          <h2>Lista para presentar y probar</h2>
          <p>
            Incluye registro de clientes, administrador inicial, CRUD de usuarios, control de roles, vuelos, reservas y capacidad.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div>
          <strong>Aerolínea Caribe</strong>
          <span>Aplicación web con React, Vite y Supabase.</span>
        </div>
        <span>Santo Domingo · Reservas online</span>
      </footer>
    </div>
  );
}
