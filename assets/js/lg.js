/* ===== Logistics ops + track stores — mirror React stores/ops.ts + stores/track.ts =====
   lg-ops: shipments/routes/drivers/vehicles + filters; persisted (shipments, routes, filters).
   lg-track: lastCode persisted. */
(function (global) {
  const OPS_KEY = 'lg-ops';
  const TRACK_KEY = 'lg-track';

  const STATUS_LABEL = {
    criado: 'Pedido registrado',
    coletado: 'Coleta realizada',
    em_transito: 'Em trânsito',
    saiu_entrega: 'Saiu para entrega',
    entregue: 'Entregue ao destinatário',
    falha: 'Tentativa de entrega falhou',
  };

  const EMPTY_FILTERS = { query: '', status: '', service: '', region: '', period: 'all' };

  // Deep-clone the seed data so edits never mutate Data.*.
  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  let state = {
    shipments: clone(Data.SHIPMENTS),
    routes: clone(Data.ROUTES),
    drivers: clone(Data.DRIVERS),
    vehicles: clone(Data.VEHICLES),
    filters: { ...EMPTY_FILTERS },
  };

  let routeSeq = state.routes.length;
  const listeners = new Set();

  function loadOps() {
    try {
      const raw = localStorage.getItem(OPS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (Array.isArray(p.shipments)) state.shipments = p.shipments;
        if (Array.isArray(p.routes)) {
          state.routes = p.routes;
          routeSeq = state.routes.reduce((m, r) => Math.max(m, r.id), 0);
        }
        if (p.filters) state.filters = { ...EMPTY_FILTERS, ...p.filters };
      }
    } catch (_) {}
  }

  function persistOps() {
    try {
      localStorage.setItem(OPS_KEY, JSON.stringify({ shipments: state.shipments, routes: state.routes, filters: state.filters }));
    } catch (_) {}
  }

  function emit() {
    listeners.forEach((cb) => cb(state));
  }
  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  function get() {
    return state;
  }

  // ---- filters ----
  function setFilters(patch) {
    state.filters = { ...state.filters, ...patch };
    persistOps();
    emit();
  }
  function resetFilters() {
    state.filters = { ...EMPTY_FILTERS };
    persistOps();
    emit();
  }

  // ---- shipments ----
  function setShipmentStatus(id, status, location) {
    const now = new Date().toISOString();
    state.shipments = state.shipments.map((s) => {
      if (s.id !== id) return s;
      const event = { at: now, status, location: location || STATUS_LABEL[status] };
      return {
        ...s,
        status,
        deliveredAt: status === 'entregue' ? now : s.deliveredAt,
        events: [...s.events, event],
      };
    });
    persistOps();
    emit();
  }

  // ---- routes ----
  function createRoute(input) {
    const id = ++routeSeq;
    const shipments = state.shipments;
    const stops = input.shipmentIds.map((sid, i) => {
      const shp = shipments.find((s) => s.id === sid);
      const coord = (shp && shp.destination.coord) || { x: 50, y: 50, label: '—' };
      return { seq: i + 1, shipmentId: sid, coord, done: false, window: `${String(8 + i).padStart(2, '0')}:00` };
    });
    let distanceKm = 0;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1].coord;
      const b = stops[i].coord;
      distanceKm += Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 9);
    }
    distanceKm = Math.max(12, distanceKm);
    const route = {
      id,
      code: `ROT-${String(id).padStart(3, '0')}`,
      driverId: input.driverId,
      vehicleId: input.vehicleId,
      date: input.date,
      status: 'planejada',
      stops,
      distanceKm,
      durationMin: Math.max(40, Math.round((distanceKm / 38) * 60)),
    };
    state.routes = [route, ...state.routes];
    persistOps();
    emit();
    return route;
  }

  function setRouteStatus(id, status) {
    state.routes = state.routes.map((r) =>
      r.id === id
        ? { ...r, status, stops: status === 'concluida' ? r.stops.map((s) => ({ ...s, done: true })) : r.stops }
        : r
    );
    persistOps();
    emit();
  }

  function assignDriver(routeId, driverId) {
    state.routes = state.routes.map((r) => (r.id === routeId ? { ...r, driverId } : r));
    persistOps();
    emit();
  }

  function reset() {
    state.shipments = clone(Data.SHIPMENTS);
    state.routes = clone(Data.ROUTES);
    state.drivers = clone(Data.DRIVERS);
    state.vehicles = clone(Data.VEHICLES);
    state.filters = { ...EMPTY_FILTERS };
    routeSeq = state.routes.length;
    persistOps();
    emit();
  }

  loadOps();

  // ---- track store (lg-track) ----
  let track = { draft: '', lastCode: '' };
  try {
    const raw = localStorage.getItem(TRACK_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      track.lastCode = p.lastCode || '';
      track.draft = track.lastCode;
    }
  } catch (_) {}

  function persistTrack() {
    try {
      localStorage.setItem(TRACK_KEY, JSON.stringify({ lastCode: track.lastCode }));
    } catch (_) {}
  }

  const Track = {
    getDraft: () => track.draft,
    getLastCode: () => track.lastCode,
    setDraft(v) {
      track.draft = v;
    },
    setLastCode(code) {
      track.lastCode = code;
      track.draft = code;
      persistTrack();
    },
    clear() {
      track.draft = '';
      track.lastCode = '';
      persistTrack();
    },
  };

  global.LG = {
    EMPTY_FILTERS,
    get,
    subscribe,
    setFilters,
    resetFilters,
    setShipmentStatus,
    createRoute,
    setRouteStatus,
    assignDriver,
    reset,
    Track,
  };
})(window);
