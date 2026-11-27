/* ===== Query helpers — generic table search/sort/paginate + logistics filters & metrics =====
   Ports React src/data/query.ts. Backs DataTable, tracking lookup, dashboard metrics. */
(function (global) {
  const TODAY = Data.TODAY;

  // ---- Generic table helpers (search / sort / paginate) ----
  function getValue(row, key) {
    return key.split('.').reduce((o, k) => (o == null ? o : o[k]), row);
  }
  function searchRows(list, query, keys) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      keys.some((k) => {
        const v = getValue(row, k);
        return v != null && String(v).toLowerCase().includes(q);
      })
    );
  }
  function sortRows(list, key, dir) {
    if (!key) return list;
    const out = [...list];
    out.sort((a, b) => {
      const av = getValue(a, key);
      const bv = getValue(b, key);
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return dir === 'desc' ? bv - av : av - bv;
      const cmp = String(av).localeCompare(String(bv));
      return dir === 'desc' ? -cmp : cmp;
    });
    return out;
  }
  function paginate(list, page, perPage) {
    const start = (page - 1) * perPage;
    return list.slice(start, start + perPage);
  }
  function pageCount(total, perPage) {
    return Math.max(1, Math.ceil(total / perPage));
  }

  // ---- Shipment filtering / search ----
  function withinPeriod(isoStr, period) {
    if (period === 'all') return true;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const cutoff = new Date(`${TODAY}T23:59:59`).getTime() - days * 86400000;
    return new Date(isoStr).getTime() >= cutoff;
  }

  function searchShipments(list, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.destination.name.toLowerCase().includes(q) ||
        s.destination.city.toLowerCase().includes(q) ||
        s.origin.city.toLowerCase().includes(q) ||
        s.origin.name.toLowerCase().includes(q)
    );
  }

  function filterShipments(list, f) {
    f = f || {};
    let out = list;
    if (f.query) out = searchShipments(out, f.query);
    if (f.status) out = out.filter((s) => s.status === f.status);
    if (f.service) out = out.filter((s) => s.service === f.service);
    if (f.region) out = out.filter((s) => s.region === f.region);
    if (f.period && f.period !== 'all') out = out.filter((s) => withinPeriod(s.createdAt, f.period));
    return out;
  }

  // ---- Tracking lookup ----
  function findByCode(list, code) {
    const c = (code || '').trim().toLowerCase();
    if (!c) return undefined;
    return list.find((s) => s.code.toLowerCase() === c);
  }

  // ---- Route helpers ----
  function routeStops(route, shipments) {
    return route.stops.map((stop) => ({
      ...stop,
      shipment: shipments.find((s) => s.id === stop.shipmentId),
    }));
  }
  function activeRoutes(routes) {
    return routes.filter((r) => r.status === 'em_andamento');
  }
  function driverName(drivers, id) {
    const d = drivers.find((d) => d.id === id);
    return d ? d.name : '—';
  }
  function vehiclePlate(vehicles, id) {
    const v = vehicles.find((v) => v.id === id);
    return v ? v.plate : '—';
  }

  // ---- Dashboard metrics ----
  function isToday(isoStr) {
    return isoStr.slice(0, 10) === TODAY;
  }

  const IN_ROUTE_STATUSES = ['em_transito', 'saiu_entrega'];

  function computeMetrics(shipments) {
    const deliveriesToday = shipments.filter((s) => s.status === 'entregue' && s.deliveredAt && isToday(s.deliveredAt)).length;
    const inRoute = shipments.filter((s) => IN_ROUTE_STATUSES.includes(s.status)).length;
    const nowTs = new Date(`${TODAY}T23:59:59`).getTime();
    const late = shipments.filter(
      (s) => s.status !== 'entregue' && s.status !== 'falha' && new Date(s.eta).getTime() < nowTs
    ).length;

    const delivered = shipments.filter((s) => s.status === 'entregue' && s.deliveredAt);
    const onTime = delivered.filter((s) => new Date(s.deliveredAt).getTime() <= new Date(s.eta).getTime());
    const onTimeRate = delivered.length === 0 ? 0 : Math.round((onTime.length / delivered.length) * 100);

    return { deliveriesToday, inRoute, late, onTimeRate };
  }

  function byStatus(shipments) {
    const out = { criado: 0, coletado: 0, em_transito: 0, saiu_entrega: 0, entregue: 0, falha: 0 };
    for (const s of shipments) out[s.status]++;
    return out;
  }

  function byRegion(shipments) {
    const map = new Map();
    for (const s of shipments) map.set(s.region, (map.get(s.region) || 0) + 1);
    return [...map.entries()].map(([region, count]) => ({ region, count })).sort((a, b) => b.count - a.count);
  }

  global.Query = {
    searchRows,
    sortRows,
    paginate,
    pageCount,
    searchShipments,
    filterShipments,
    findByCode,
    routeStops,
    activeRoutes,
    driverName,
    vehiclePlate,
    computeMetrics,
    byStatus,
    byRegion,
  };
})(window);
