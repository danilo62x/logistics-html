/* ===== Mock data + format helpers — ports React src/data/mock.ts + lib/format.ts =====
   i18n keys render translated labels; raw values (codes, names, coords, numbers, dates) live here.
   Coordinates are ABSTRACT 0–100 grid space (NOT geographic lat/lng) — they drive the
   no-library styled MapPanel. */
(function (global) {
  // Anchor "today" so the demo always looks fresh and deterministic.
  const TODAY = '2026-05-30';

  // Curated Unsplash sets por tema (IDs verificados). Motoristas mostram pessoas;
  // operações mostram caminhões, armazéns, contêineres e portos. Determinístico.
  const IMG = {
    logistics: ['1553413077-190dd305871c', '1519003722824-194d4455a60c', '1578575437130-527eed3abbec', '1591768793355-74d04bb6608f', '1565793298595-6a879b1d9492', '1616432043562-3671ea2e5242', '1532635042-a6f6ad4745f9', '1494412519320-aa613dfb7738', '1493946740644-2d8a1f1a6aff', '1587293852726-70cdb56c2866', '1589519160732-57fc498494f8'],
    people: ['1500648767791-00dcc994a43e', '1494790108377-be9c29b29330', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80', '1633332755192-727a05c4013d', '1573496359142-b8d87734a5a2'],
  };
  function imgHash(s) { s = String(s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function unsplash(id, w, h) { return 'https://images.unsplash.com/photo-' + id + '?w=' + w + '&h=' + h + '&fit=crop&q=70&auto=format'; }
  const photo = (seed) => unsplash(IMG.people[imgHash('driver-' + seed) % IMG.people.length], 120, 120);

  function iso(date, time) {
    return `${date}T${time || '08:00'}:00`;
  }
  function addDays(date, days) {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  // ---- Hubs / cities as abstract grid coordinates (0–100 space) ----
  const HUBS = {
    saoPaulo: { x: 58, y: 70, label: 'São Paulo, SP' },
    campinas: { x: 50, y: 64, label: 'Campinas, SP' },
    rio: { x: 70, y: 66, label: 'Rio de Janeiro, RJ' },
    bh: { x: 64, y: 54, label: 'Belo Horizonte, MG' },
    curitiba: { x: 52, y: 80, label: 'Curitiba, PR' },
    portoAlegre: { x: 46, y: 92, label: 'Porto Alegre, RS' },
    salvador: { x: 80, y: 34, label: 'Salvador, BA' },
    recife: { x: 88, y: 24, label: 'Recife, PE' },
    fortaleza: { x: 80, y: 14, label: 'Fortaleza, CE' },
    brasilia: { x: 56, y: 44, label: 'Brasília, DF' },
    goiania: { x: 50, y: 46, label: 'Goiânia, GO' },
    manaus: { x: 26, y: 16, label: 'Manaus, AM' },
  };

  const REGION_OF = {
    saoPaulo: 'Sudeste', campinas: 'Sudeste', rio: 'Sudeste', bh: 'Sudeste',
    curitiba: 'Sul', portoAlegre: 'Sul',
    salvador: 'Nordeste', recife: 'Nordeste', fortaleza: 'Nordeste',
    brasilia: 'Centro-Oeste', goiania: 'Centro-Oeste',
    manaus: 'Norte',
  };

  const STREETS = [
    'Av. Paulista, 1578', 'Rua das Acácias, 240', 'Rod. Anhanguera, km 32',
    'Av. Brasil, 4007', 'Rua XV de Novembro, 88', 'Av. Atlântica, 1702',
    'Rua do Comércio, 512', 'Av. das Nações, 900', 'Rua Marechal Deodoro, 67',
    'Av. Sete de Setembro, 1234',
  ];

  const NAMES = [
    'Mercado Aurora Ltda', 'TechParts Distribuidora', 'Farmácia Bem-Estar',
    'Móveis Horizonte', 'Loja Vista Verde', 'Auto Peças Centro',
    'Padaria Pão Quente', 'Eletro Mais Barato', 'Construrápido Materiais',
    'Boutique Estilo', 'Café Aroma', 'Papelaria Escreve Bem',
    'Pet Shop Amigo Fiel', 'Óptica Visão Clara', 'Decor & Casa',
  ];

  const SENDERS = [
    'Centro de Distribuição Sudeste', 'CD Norte — Manaus', 'Hub Sul — Curitiba',
    'Armazém Central SP', 'Fulfillment Nordeste',
  ];

  const SERVICES = ['expresso', 'economico', 'carga'];
  const HUB_KEYS = Object.keys(HUBS);

  // Deterministic pseudo-random so the dataset is stable build-to-build.
  function rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  const STATUS_FLOW = ['criado', 'coletado', 'em_transito', 'saiu_entrega', 'entregue'];

  function buildEvents(status, createdAt, originLabel, destLabel, failed) {
    const events = [];
    const flowIdx = status === 'falha' ? 3 : STATUS_FLOW.indexOf(status);
    const labels = [originLabel, originLabel, 'Centro de triagem', destLabel, destLabel];
    const times = ['08:12', '11:40', '15:05', '07:30', '12:18'];
    for (let i = 0; i <= flowIdx; i++) {
      events.push({
        at: iso(addDays(createdAt, i === 0 ? 0 : i - 1), times[i]),
        status: STATUS_FLOW[i],
        location: labels[i],
      });
    }
    if (failed) {
      events.push({ at: iso(addDays(createdAt, 3), '13:05'), status: 'falha', location: destLabel, note: 'Destinatário ausente' });
    }
    return events;
  }

  function midpoint(a, b, t, label) {
    return { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t), label };
  }

  function makeShipments() {
    const out = [];
    const rand = rng(42);
    const statusPlan = [
      'entregue', 'entregue', 'entregue', 'entregue', 'entregue', 'entregue', 'entregue', 'entregue',
      'entregue', 'entregue', 'entregue', 'entregue',
      'em_transito', 'em_transito', 'em_transito', 'em_transito', 'em_transito', 'em_transito',
      'saiu_entrega', 'saiu_entrega', 'saiu_entrega', 'saiu_entrega', 'saiu_entrega',
      'coletado', 'coletado', 'coletado', 'coletado',
      'criado', 'criado', 'criado',
      'falha', 'falha', 'falha',
      'em_transito', 'saiu_entrega', 'entregue', 'em_transito', 'saiu_entrega', 'coletado', 'em_transito',
    ];

    for (let i = 0; i < statusPlan.length; i++) {
      const id = i + 1;
      const status = statusPlan[i];
      const oKey = HUB_KEYS[Math.floor(rand() * HUB_KEYS.length)];
      let dKey = HUB_KEYS[Math.floor(rand() * HUB_KEYS.length)];
      if (dKey === oKey) dKey = HUB_KEYS[(HUB_KEYS.indexOf(oKey) + 3) % HUB_KEYS.length];
      const origin = HUBS[oKey];
      const dest = HUBS[dKey];
      const service = SERVICES[Math.floor(rand() * SERVICES.length)];

      const ageDays =
        status === 'criado' ? 0 : status === 'coletado' ? 1 : status === 'saiu_entrega' ? 2 : Math.floor(rand() * 8) + 2;
      const createdAt = addDays(TODAY, -ageDays);

      const failed = status === 'falha';
      const events = buildEvents(status, createdAt, origin.label, dest.label, failed);

      const weight = Math.round((rand() * (service === 'carga' ? 800 : 40) + 1) * 10) / 10;
      const volumes = service === 'carga' ? Math.floor(rand() * 12) + 3 : Math.floor(rand() * 4) + 1;
      const baseFreight = service === 'expresso' ? 70 : service === 'carga' ? 240 : 32;
      const freight = Math.round(baseFreight + weight * (service === 'carga' ? 1.4 : 3.2) + rand() * 40);

      const etaOffset = status === 'entregue' ? -1 : status === 'criado' ? 4 : status === 'coletado' ? 3 : 0;
      const eta = iso(addDays(createdAt, Math.max(1, ageDays + etaOffset)), status === 'saiu_entrega' ? '17:30' : '12:00');

      let currentCoord;
      if (status === 'em_transito') currentCoord = midpoint(origin, dest, 0.45 + rand() * 0.2, 'Em trânsito');
      else if (status === 'saiu_entrega') currentCoord = midpoint(origin, dest, 0.82, 'Saiu para entrega');

      const deliveredAt = status === 'entregue' ? events[events.length - 1].at : undefined;

      out.push({
        id,
        code: `LG2026BR${String(id).padStart(4, '0')}`,
        origin: {
          name: SENDERS[Math.floor(rand() * SENDERS.length)],
          address: STREETS[Math.floor(rand() * STREETS.length)],
          city: origin.label,
          coord: origin,
          phone: '(11) 4002-8922',
        },
        destination: {
          name: NAMES[Math.floor(rand() * NAMES.length)],
          address: STREETS[Math.floor(rand() * STREETS.length)],
          city: dest.label,
          coord: dest,
          phone: '(21) 3003-7700',
        },
        service, status, weight, volumes, freight,
        createdAt: iso(createdAt, '08:12'),
        eta, deliveredAt,
        region: REGION_OF[dKey],
        currentCoord,
        events,
      });
    }
    return out;
  }

  const SHIPMENTS = makeShipments();

  // ---- Drivers (~12) ----
  const DRIVER_NAMES = [
    'Carlos Eduardo Souza', 'Marina Lopes', 'Rafael Antunes', 'Patrícia Gomes',
    'Bruno Carvalho', 'Juliana Ferreira', 'André Nogueira', 'Tatiane Ribeiro',
    'Felipe Moraes', 'Larissa Pinto', 'Gustavo Almeida', 'Camila Duarte',
  ];

  const CNH_CATS = ['B', 'C', 'D', 'E'];
  const DRIVERS = DRIVER_NAMES.map((name, i) => {
    const status = i % 3 === 0 ? 'em_rota' : i % 5 === 0 ? 'folga' : 'disponivel';
    return {
      id: i + 1,
      name,
      photo: photo(i + 1),
      cnh: String(1234567890 + i * 137).padStart(11, '0'),
      cnhCategory: CNH_CATS[i % 4],
      phone: `(11) 9${String(8000 + i).padStart(4, '0')}-${String(1000 + i * 7).slice(0, 4)}`,
      status,
      deliveries: 40 + ((i * 13) % 80),
      onTimeRate: 88 + ((i * 7) % 11),
    };
  });

  // ---- Vehicles (~10) ----
  const PLATES = ['RGT2A45', 'BNZ7C19', 'FLX1D88', 'MPK4E22', 'QWE9F03', 'TYU3G77', 'LOG5H10', 'VAN8J61', 'CRG2K94', 'EXP6L37'];
  const MODELS = ['Mercedes Sprinter', 'Iveco Daily', 'VW Delivery', 'Fiat Fiorino', 'Honda CG 160', 'Scania R450', 'Ford Cargo', 'Renault Master', 'VW Constellation', 'Hyundai HR'];
  const VTYPES = ['van', 'van', 'truck', 'van', 'moto', 'carreta', 'truck', 'van', 'carreta', 'van'];

  const VEHICLES = PLATES.map((plate, i) => ({
    id: i + 1,
    plate: `${plate.slice(0, 3)}-${plate.slice(3)}`,
    type: VTYPES[i],
    capacityKg: VTYPES[i] === 'moto' ? 25 : VTYPES[i] === 'carreta' ? 27000 : VTYPES[i] === 'truck' ? 8000 : 1500,
    status: i === 4 || i === 8 ? 'manutencao' : i === 9 ? 'inativo' : 'ativo',
    km: 18000 + i * 9400,
    fuel: 35 + ((i * 17) % 60),
    model: MODELS[i],
  }));

  // ---- Routes (~10) ----
  function makeRoutes() {
    const out = [];
    const rand = rng(99);
    const statuses = [
      'em_andamento', 'em_andamento', 'em_andamento',
      'planejada', 'planejada', 'planejada',
      'concluida', 'concluida', 'concluida', 'em_andamento',
    ];
    let cursor = 0;
    for (let i = 0; i < statuses.length; i++) {
      const id = i + 1;
      const status = statuses[i];
      const stopCount = 3 + Math.floor(rand() * 3);
      const stops = [];
      let prev = null;
      let distance = 0;
      for (let s = 0; s < stopCount; s++) {
        const shp = SHIPMENTS[(cursor + s) % SHIPMENTS.length];
        const coord = shp.destination.coord;
        if (prev) distance += Math.round(Math.hypot(coord.x - prev.x, coord.y - prev.y) * 9);
        const done = status === 'concluida' || (status === 'em_andamento' && s < Math.ceil(stopCount / 2));
        stops.push({
          seq: s + 1,
          shipmentId: shp.id,
          coord,
          done,
          window: `${String(8 + s).padStart(2, '0')}:${s % 2 === 0 ? '00' : '30'}`,
        });
        prev = coord;
      }
      cursor += stopCount;

      let currentCoord;
      if (status === 'em_andamento') {
        const lastDone = [...stops].reverse().find((s) => s.done);
        const nextPending = stops.find((s) => !s.done);
        if (lastDone && nextPending) currentCoord = midpoint(lastDone.coord, nextPending.coord, 0.5, 'Veículo');
        else if (lastDone) currentCoord = { ...lastDone.coord, label: 'Veículo' };
      }

      const driver = DRIVERS[i % DRIVERS.length];
      const vehicle = VEHICLES[i % VEHICLES.length];

      out.push({
        id,
        code: `ROT-${String(id).padStart(3, '0')}`,
        driverId: driver.id,
        vehicleId: vehicle.id,
        date: status === 'concluida' ? addDays(TODAY, -1) : TODAY,
        status,
        stops,
        distanceKm: Math.max(12, distance),
        durationMin: Math.max(40, Math.round((Math.max(12, distance) / 38) * 60)),
        currentCoord,
      });
    }
    return out;
  }

  const ROUTES = makeRoutes();

  // ---- Dashboard series & region volume ----
  const DELIVERY_SERIES = {
    categories: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
    delivered: [82, 95, 88, 104, 121, 67, 38],
    dispatched: [98, 110, 102, 118, 130, 80, 52],
  };

  const REGION_VOLUME = [
    { region: 'Sudeste', volume: 1840 },
    { region: 'Sul', volume: 720 },
    { region: 'Nordeste', volume: 560 },
    { region: 'Centro-Oeste', volume: 410 },
    { region: 'Norte', volume: 190 },
  ];

  // ============================================================
  // Format helpers (ports lib/format.ts)
  // ============================================================
  const LOCALE_MAP = {
    'pt-BR': { locale: 'pt-BR', currency: 'BRL' },
    en: { locale: 'en-US', currency: 'USD' },
    es: { locale: 'es-ES', currency: 'EUR' },
  };
  function cfg(lang) {
    return LOCALE_MAP[lang] || LOCALE_MAP['pt-BR'];
  }
  function formatCurrency(value, lang) {
    return new Intl.NumberFormat(cfg(lang).locale, {
      style: 'currency',
      currency: cfg(lang).currency,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  }
  function formatCompact(value, lang) {
    return new Intl.NumberFormat(cfg(lang).locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  }
  function formatDate(isoStr, lang) {
    return new Intl.DateTimeFormat(cfg(lang).locale, { dateStyle: 'medium' }).format(new Date(isoStr));
  }
  function formatDateTime(isoStr, lang) {
    return new Intl.DateTimeFormat(cfg(lang).locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(isoStr));
  }
  function formatTime(isoStr, lang) {
    return new Intl.DateTimeFormat(cfg(lang).locale, { timeStyle: 'short' }).format(new Date(isoStr));
  }
  function formatWeight(kg, lang) {
    if (kg >= 1000) {
      return `${new Intl.NumberFormat(cfg(lang).locale, { maximumFractionDigits: 1 }).format(kg / 1000)} t`;
    }
    return `${new Intl.NumberFormat(cfg(lang).locale, { maximumFractionDigits: 1 }).format(kg)} kg`;
  }
  function formatKm(km, lang) {
    return `${new Intl.NumberFormat(cfg(lang).locale, { maximumFractionDigits: 0 }).format(km)} km`;
  }
  function formatDuration(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (h === 0) return `${m}min`;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
  }
  function eta(isoStr, lang) {
    const target = new Date(isoStr).getTime();
    return { label: formatDateTime(isoStr, lang), overdue: target < Date.now() };
  }
  function fromNow(isoStr, lang) {
    const rtf = new Intl.RelativeTimeFormat(cfg(lang).locale, { numeric: 'auto' });
    const diff = Date.now() - new Date(isoStr).getTime();
    const mins = Math.round(diff / 60000);
    if (Math.abs(mins) < 60) return rtf.format(-mins, 'minute');
    const hours = Math.round(mins / 60);
    if (Math.abs(hours) < 24) return rtf.format(-hours, 'hour');
    const days = Math.round(hours / 24);
    return rtf.format(-days, 'day');
  }

  global.Data = {
    TODAY,
    HUBS,
    SHIPMENTS,
    DRIVERS,
    VEHICLES,
    ROUTES,
    DELIVERY_SERIES,
    REGION_VOLUME,
    addDays,
    midpoint,
    // format helpers
    formatCurrency, formatCompact, formatDate, formatDateTime, formatTime,
    formatWeight, formatKm, formatDuration, eta, fromNow,
  };
})(window);
