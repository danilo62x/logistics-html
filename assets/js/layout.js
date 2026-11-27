/* ===== Logistics layout (three shells) + shared component library =====
   Renders a PUBLIC shell (navbar + footer), an APP shell (sidebar + topbar) for
   app-*.html, or a BLANK shell (auth / 404). Chooses by <body data-shell>.
   Exposes UI.* render helpers (kpiCard, dataTable, mapPanel, trackingTimeline,
   statusPill, serviceBadge, routeStatusPill, vehicleStatusPill, routeCard, stopList,
   driverCard, presenceDot, vehicleRow, etaBadge, avatar, badge, tabs, modal, drawer,
   pagination, filterBar, emptyState, toast, ...) and wires theme/lang/menu handlers.
   Mirrors the React layouts + lg components. No external map library. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'public').toLowerCase();

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }
  function fmtCurrency(v) { return Data.formatCurrency(v, lang()); }
  function fmtCompact(v) { return Data.formatCompact(v, lang()); }
  function fmtDate(v) { return Data.formatDate(v, lang()); }
  function fmtDateTime(v) { return Data.formatDateTime(v, lang()); }
  function fmtWeight(v) { return Data.formatWeight(v, lang()); }
  function fmtKm(v) { return Data.formatKm(v, lang()); }
  function fmtDuration(v) { return Data.formatDuration(v); }
  function fromNow(v) { return Data.fromNow(v, lang()); }

  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  // Load shared scripts once (pwa).
  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  // ============================================================
  // Generic helpers
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        `<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
          l.code === lang() ? 'font-medium text-brand-600' : 'text-body'
        }" data-action="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${l.label}${
          l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : ''
        }</button>`
    ).join('');
  }
  function langDropdown(id) {
    return (
      `<div class="relative" id="${id}"><button type="button" data-action="toggle-lang" data-menu="#${id}-menu" aria-label="${t(
        'common.theme'
      )}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800">${
        LANGS.find((l) => l.code === lang()).flag
      }</button><div id="${id}-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">${langMenu()}</div></div>`
    );
  }

  const AVATAR_SIZE = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-16 w-16 text-lg',
  };
  function initials(name) {
    if (!name) return '?';
    return name.trim().split(/\s+/).slice(0, 2).map((p) => (p[0] || '').toUpperCase()).join('');
  }
  // avatar(name, size) or avatar({ src, name, size })
  function avatar(a, size) {
    let src, name;
    if (a && typeof a === 'object') {
      src = a.src;
      name = a.name;
      size = a.size || size;
    } else {
      name = a;
    }
    const dims = AVATAR_SIZE[size] || AVATAR_SIZE.md;
    if (src) return `<img src="${src}" alt="${name || ''}" class="shrink-0 rounded-full object-cover ${dims}"/>`;
    return `<span class="flex shrink-0 items-center justify-center rounded-full bg-brand-500 font-bold text-white ${dims}">${initials(name)}</span>`;
  }

  // badge(label, color, icon?) — soft pill.
  const BADGE_COLORS = {
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  };
  function badge(label, color, ic) {
    color = color || 'gray';
    return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
      BADGE_COLORS[color] || BADGE_COLORS.gray
    }">${ic ? icon(ic, { size: 12 }) : ''}${label}</span>`;
  }

  // ---- Logistics pills ----
  const SHIPMENT_MAP = {
    criado: { color: 'gray', icon: 'package' },
    coletado: { color: 'brand', icon: 'box' },
    em_transito: { color: 'brand', icon: 'truck' },
    saiu_entrega: { color: 'warning', icon: 'navigation' },
    entregue: { color: 'success', icon: 'check' },
    falha: { color: 'error', icon: 'alert-triangle' },
  };
  function statusPill(status) {
    const cfg = SHIPMENT_MAP[status] || SHIPMENT_MAP.criado;
    return badge(t('shipmentStatus.' + status), cfg.color, cfg.icon);
  }
  function serviceBadge(service) {
    const color = service === 'expresso' ? 'brand' : service === 'carga' ? 'warning' : 'gray';
    const ic = service === 'expresso' ? 'zap' : service === 'carga' ? 'box' : 'package';
    return badge(t('service.' + service), color, ic);
  }
  const ROUTE_MAP = {
    planejada: { color: 'gray', icon: 'calendar' },
    em_andamento: { color: 'brand', icon: 'truck' },
    concluida: { color: 'success', icon: 'check' },
  };
  function routeStatusPill(status) {
    const cfg = ROUTE_MAP[status] || ROUTE_MAP.planejada;
    return badge(t('routeStatus.' + status), cfg.color, cfg.icon);
  }
  const VEHICLE_MAP = {
    ativo: { color: 'success', icon: 'check' },
    manutencao: { color: 'warning', icon: 'settings' },
    inativo: { color: 'gray', icon: 'x' },
  };
  function vehicleStatusPill(status) {
    const cfg = VEHICLE_MAP[status] || VEHICLE_MAP.ativo;
    return badge(t('vehicleStatus.' + status), cfg.color, cfg.icon);
  }

  // etaBadge(iso, status) — red/overdue only for still-open shipments past their ETA.
  function etaBadge(isoStr, status) {
    const e = Data.eta(isoStr, lang());
    const isOpen = status !== 'entregue' && status !== 'falha';
    const late = e.overdue && isOpen;
    return (
      `<span class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${
        late ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
      }">${icon(late ? 'alert-triangle' : 'clock', { size: 13 })}${late ? t('shipments.late') : t('shipments.etaLabel')}: ${e.label}</span>`
    );
  }

  // presenceDot(status, withLabel)
  const DRIVER_DOT = { disponivel: 'bg-success-500', em_rota: 'bg-brand-500', folga: 'bg-gray-400' };
  const DRIVER_TEXT = { disponivel: 'text-success-600', em_rota: 'text-brand-600 dark:text-brand-400', folga: 'text-muted' };
  function presenceDot(status, withLabel) {
    return (
      `<span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full ${DRIVER_DOT[status]}"></span>${
        withLabel ? `<span class="text-xs font-medium ${DRIVER_TEXT[status]}">${t('driverStatus.' + status)}</span>` : ''
      }</span>`
    );
  }

  // kpiCard(o) — o: { title, value, icon, accent, trend, trendValue, hint }
  const KPI_BG = {
    brand: 'bg-brand-50 dark:bg-brand-500/15',
    success: 'bg-success-50 dark:bg-success-500/15',
    warning: 'bg-warning-50 dark:bg-warning-500/15',
    error: 'bg-error-50 dark:bg-error-500/15',
    info: 'bg-blue-light-50 dark:bg-blue-light-500/15',
  };
  const KPI_FG = {
    brand: 'text-brand-500',
    success: 'text-success-600',
    warning: 'text-warning-600',
    error: 'text-error-500',
    info: 'text-blue-light-500',
  };
  function kpiCard(o) {
    const accent = o.accent || 'brand';
    const trendUp = o.trend === 'up';
    const trendCls = trendUp
      ? 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500'
      : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500';
    return (
      `<div class="surface-card rounded-2xl border p-5 shadow-theme-sm">` +
      `<div class="flex items-center justify-between">` +
      `<div class="flex h-11 w-11 items-center justify-center rounded-xl ${KPI_BG[accent] || KPI_BG.brand}">${icon(o.icon, { size: 20, className: KPI_FG[accent] || KPI_FG.brand })}</div>` +
      (o.trend
        ? `<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${trendCls}">${icon(trendUp ? 'arrow-up-right' : 'arrow-down-left', { size: 12, strokeWidth: 2.4 })}${o.trendValue || ''}</span>`
        : '') +
      `</div>` +
      `<p class="mt-4 text-sm text-muted">${o.title}</p>` +
      `<h4 class="mt-1 text-2xl font-bold tabular-nums text-heading">${o.value}</h4>` +
      (o.hint ? `<p class="mt-1 text-xs text-muted">${o.hint}</p>` : '') +
      `</div>`
    );
  }

  function emptyState(o) {
    o = o || {};
    return (
      `<div class="surface-card flex flex-col items-center justify-center rounded-2xl border py-16 text-center">` +
      `<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(o.icon || 'package', { size: 28 })}</span>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading">${o.title || ''}</h3>` +
      (o.description ? `<p class="mt-2 max-w-sm text-sm text-muted">${o.description}</p>` : '') +
      (o.action ? `<div class="mt-6">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function breadcrumb(items) {
    const lis = items
      .map((item, i) => {
        const last = i === items.length - 1;
        const content =
          item.href && !last
            ? `<a href="${item.href}" class="text-muted transition hover:text-brand-600 dark:hover:text-brand-400">${item.label}</a>`
            : `<span ${last ? 'aria-current="page"' : ''} class="${last ? 'font-medium text-heading' : 'text-muted'}">${item.label}</span>`;
        const sep = !last ? icon('chevron-right', { size: 14, className: 'text-gray-400' }) : '';
        return `<li class="flex items-center gap-1.5">${content}${sep}</li>`;
      })
      .join('');
    return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-1.5 text-sm">${lis}</ol></nav>`;
  }

  function pageHeader(o) {
    return (
      `<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">` +
      `<div>` +
      (o.crumbs && o.crumbs.length ? `<div class="mb-2">${breadcrumb(o.crumbs)}</div>` : '') +
      `<h1 class="text-2xl font-bold text-heading">${o.title}</h1>` +
      (o.subtitle ? `<p class="mt-1 text-sm text-muted">${o.subtitle}</p>` : '') +
      `</div>` +
      (o.action ? `<div class="shrink-0">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function switchToggle(checked, attrs) {
    return (
      `<button type="button" role="switch" aria-checked="${!!checked}" ${attrs || ''} class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
      }"><span class="inline-block h-4 w-4 transform rounded-full bg-white shadow-theme-xs transition ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }"></span></button>`
    );
  }

  // ============================================================
  // MapPanel — styled SVG/CSS map (NO external library)
  // mapPanel({ id, path:[coord], pins:[{coord,label,color,seq,kind,selected,onClick}],
  //            current:coord|null, height, className })
  // Each pin can carry data-pin="<id>" via the `data` field; click handling is
  // delegated through global.onMapPin(id).
  // ============================================================
  const PIN_COLOR = { brand: '#465fff', success: '#12b76a', warning: '#f79009', error: '#f04438', gray: '#667085' };

  function mapPanel(o) {
    o = o || {};
    const height = o.height == null ? 360 : o.height;
    const h = typeof height === 'number' ? `${height}px` : height;
    const path = o.path || [];
    const pins = o.pins || [];
    const current = o.current || null;
    const polyPoints = path.length > 1 ? path.map((c) => `${c.x},${c.y}`).join(' ') : '';

    const pinHtml = pins
      .map((pin) => {
        const color = PIN_COLOR[pin.color || 'brand'];
        const interactive = pin.data != null;
        const inner = pin.seq != null ? pin.seq : pin.kind === 'vehicle' ? '▲' : pin.kind === 'origin' ? 'A' : pin.kind === 'destination' ? 'B' : '';
        const label = pin.label != null ? pin.label : (pin.coord.label || '');
        return (
          `<button type="button" ${interactive ? `data-pin="${pin.data}"` : 'disabled'} class="group absolute -translate-x-1/2 -translate-y-full ${interactive ? 'cursor-pointer' : 'cursor-default'}" style="left:${pin.coord.x}%;top:${pin.coord.y}%" title="${label}">` +
          `<span class="flex items-center justify-center rounded-full text-[10px] font-bold text-white shadow-theme-md transition-transform ${pin.selected ? 'h-7 w-7 ring-4 ring-white/60' : 'h-6 w-6 group-hover:scale-110'}" style="background-color:${color}">${inner}</span>` +
          `<span class="mx-auto block h-1.5 w-1.5 -translate-y-0.5 rotate-45" style="background-color:${color}"></span>` +
          (label ? `<span class="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-themed bg-card-bg px-2 py-0.5 text-[10px] font-medium text-body opacity-0 shadow-theme-sm transition-opacity group-hover:opacity-100 surface-card">${label}</span>` : '') +
          `</button>`
        );
      })
      .join('');

    const currentHtml = current
      ? `<span class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style="left:${current.x}%;top:${current.y}%"><span class="relative flex h-4 w-4"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75"></span><span class="relative inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-brand-500 shadow-theme-md"></span></span></span>`
      : '';

    return (
      `<div ${o.id ? `id="${o.id}"` : ''} data-map class="relative overflow-hidden rounded-2xl border border-themed ${o.className || ''}" style="height:${h};background:radial-gradient(circle at 30% 20%, rgba(70,95,255,0.08), transparent 45%), radial-gradient(circle at 75% 80%, rgba(18,183,106,0.08), transparent 45%), var(--tx-card-bg)">` +
      `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 h-full w-full">` +
      `<defs><pattern id="lg-grid" width="6.25" height="6.25" patternUnits="userSpaceOnUse"><circle cx="0.6" cy="0.6" r="0.4" fill="currentColor" class="text-gray-300 dark:text-gray-700"/></pattern>` +
      `<linearGradient id="lg-route" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#465fff"/><stop offset="100%" stop-color="#12b76a"/></linearGradient></defs>` +
      `<rect width="100" height="100" fill="url(#lg-grid)"/>` +
      `<g class="text-brand-500/5" fill="currentColor"><path d="M10 30 Q30 10 50 25 T90 30 Q80 55 55 50 T15 55 Z" opacity="0.5"/><ellipse cx="70" cy="78" rx="22" ry="14" opacity="0.4"/></g>` +
      `</svg>` +
      `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 h-full w-full overflow-visible">` +
      (polyPoints
        ? `<polyline points="${polyPoints}" fill="none" stroke="url(#lg-route)" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2.4 1.6" vector-effect="non-scaling-stroke" style="filter:drop-shadow(0 1px 2px rgba(70,95,255,0.25))"/>`
        : '') +
      `</svg>` +
      pinHtml +
      currentHtml +
      `</div>`
    );
  }

  // trackingTimeline(events) — newest at top.
  const TL_ICON = { criado: 'package', coletado: 'box', em_transito: 'truck', saiu_entrega: 'navigation', entregue: 'check-circle', falha: 'alert-triangle' };
  const TL_ACCENT = {
    criado: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
    coletado: 'bg-brand-50 text-brand-500 dark:bg-brand-500/15',
    em_transito: 'bg-brand-50 text-brand-500 dark:bg-brand-500/15',
    saiu_entrega: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
    entregue: 'bg-success-50 text-success-600 dark:bg-success-500/15',
    falha: 'bg-error-50 text-error-500 dark:bg-error-500/15',
  };
  function trackingTimeline(events) {
    const ordered = [...events].reverse();
    const items = ordered
      .map((ev, i) => {
        const last = i === ordered.length - 1;
        const current = i === 0;
        return (
          `<li class="relative flex gap-4 pb-6 last:pb-0">` +
          (!last ? `<span class="absolute left-[18px] top-9 w-px" style="height:calc(100% - 1.5rem);background-color:var(--tx-border)"></span>` : '') +
          `<span class="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${TL_ACCENT[ev.status]} ${current ? 'ring-4 ring-brand-500/10' : ''}">${icon(TL_ICON[ev.status], { size: 16 })}</span>` +
          `<div class="flex-1 pt-0.5"><p class="text-sm font-medium ${current ? 'text-heading' : 'text-body'}">${t('shipmentStatus.' + ev.status)}</p>` +
          `<p class="text-xs text-muted">${ev.location}</p>` +
          (ev.note ? `<p class="mt-0.5 text-xs text-error-500">${ev.note}</p>` : '') +
          `<p class="mt-0.5 text-xs text-muted">${fmtDateTime(ev.at)}</p></div></li>`
        );
      })
      .join('');
    return `<ol class="relative space-y-0">${items}</ol>`;
  }

  // routeCard(route) — clickable; selected highlighted. data-route="<id>".
  function routeCard(route, selected) {
    const st = LG.get();
    const driver = st.drivers.find((d) => d.id === route.driverId);
    const doneCount = route.stops.filter((s) => s.done).length;
    const progress = route.stops.length === 0 ? 0 : Math.round((doneCount / route.stops.length) * 100);
    return (
      `<button type="button" data-route="${route.id}" class="surface-card w-full rounded-2xl border p-4 text-left shadow-theme-sm transition hover:border-brand-300 ${
        selected ? 'border-brand-500 ring-2 ring-brand-500/15' : ''
      }">` +
      `<div class="flex items-center justify-between"><span class="text-sm font-bold text-heading">${route.code}</span>${routeStatusPill(route.status)}</div>` +
      `<div class="mt-3 flex items-center gap-2">${avatar({ src: driver && driver.photo, name: driver && driver.name, size: 'xs' })}<span class="text-sm text-body">${Query.driverName(st.drivers, route.driverId)}</span>` +
      `<span class="ml-auto inline-flex items-center gap-1 text-xs text-muted">${icon('truck', { size: 13 })} ${Query.vehiclePlate(st.vehicles, route.vehicleId)}</span></div>` +
      `<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">` +
      `<span class="inline-flex items-center gap-1">${icon('map-pin', { size: 13 })} ${t('routes.stopsCount', { count: route.stops.length })}</span>` +
      `<span class="inline-flex items-center gap-1">${icon('route', { size: 13 })} ${fmtKm(route.distanceKm)}</span>` +
      `<span class="inline-flex items-center gap-1">${icon('clock', { size: 13 })} ${fmtDuration(route.durationMin)}</span>` +
      `<span class="inline-flex items-center gap-1">${icon('calendar', { size: 13 })} ${fmtDate(route.date)}</span></div>` +
      (route.status !== 'planejada'
        ? `<div class="mt-3"><div class="flex items-center justify-between text-xs text-muted"><span>${t('routes.progress')}</span><span class="font-medium text-body">${doneCount}/${route.stops.length}</span></div>` +
          `<div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div class="h-full rounded-full bg-brand-500 transition-all" style="width:${progress}%"></div></div></div>`
        : '') +
      `</button>`
    );
  }

  // stopList(route) — ordered stops; each clickable -> data-stop-shipment.
  function stopList(route) {
    const st = LG.get();
    const stops = Query.routeStops(route, st.shipments);
    if (stops.length === 0) return `<ol><li class="py-4 text-center text-sm text-muted">${t('routes.noStops')}</li></ol>`;
    const items = stops
      .map((stop, i) => {
        const last = i === stops.length - 1;
        const sh = stop.shipment;
        return (
          `<li class="relative flex gap-3 pb-5 last:pb-0">` +
          (!last ? `<span class="absolute left-[15px] top-8 w-px" style="height:calc(100% - 1.25rem);background-color:var(--tx-border)"></span>` : '') +
          `<span class="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            stop.done ? 'bg-success-500 text-white' : 'border-2 border-brand-500 bg-card-bg text-brand-600 surface-card dark:text-brand-400'
          }">${stop.done ? icon('check', { size: 15 }) : stop.seq}</span>` +
          `<button type="button" ${sh ? `data-stop-shipment="${sh.id}"` : ''} class="flex-1 rounded-lg p-2 text-left transition ${sh ? 'hover:bg-gray-50 dark:hover:bg-white/5' : ''}">` +
          `<div class="flex flex-wrap items-center justify-between gap-2"><p class="text-sm font-medium text-heading">${(sh && sh.destination.name) || '—'}</p><span class="text-xs text-muted">${stop.window}</span></div>` +
          `<p class="text-xs text-muted">${(sh && sh.destination.address) || ''}</p>` +
          `<div class="mt-1 flex items-center gap-2"><span class="text-xs font-medium text-brand-600 dark:text-brand-400">${(sh && sh.code) || ''}</span>${sh ? statusPill(sh.status) : ''}</div>` +
          `</button></li>`
        );
      })
      .join('');
    return `<ol class="space-y-0">${items}</ol>`;
  }

  // driverCard(driver)
  function driverCard(driver) {
    return (
      `<div class="surface-card flex items-center gap-4 rounded-2xl border p-4 shadow-theme-sm">` +
      avatar({ src: driver.photo, name: driver.name, size: 'lg' }) +
      `<div class="min-w-0 flex-1"><div class="flex items-center gap-2"><p class="truncate text-sm font-semibold text-heading">${driver.name}</p>${presenceDot(driver.status)}</div>` +
      `<p class="text-xs text-muted">CNH ${driver.cnhCategory} · ${driver.cnh}</p>` +
      `<div class="mt-1 flex items-center gap-3 text-xs text-muted"><span class="inline-flex items-center gap-1">${icon('package', { size: 13 })} ${t('drivers.deliveries', { count: driver.deliveries })}</span>` +
      `<span class="inline-flex items-center gap-1">${icon('check-circle', { size: 13 })} ${driver.onTimeRate}%</span></div></div></div>`
    );
  }

  // vehicleRow(vehicle) — <tr> for the fleet table.
  const VTYPE_ICON = { van: 'truck', truck: 'truck', carreta: 'truck', moto: 'navigation' };
  function vehicleRow(v) {
    const cap = v.capacityKg >= 1000 ? `${(v.capacityKg / 1000).toFixed(0)} t` : `${v.capacityKg} kg`;
    const fuelColor = v.fuel < 25 ? 'bg-error-500' : v.fuel < 50 ? 'bg-warning-500' : 'bg-success-500';
    return (
      `<tr class="border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5">` +
      `<td class="px-5 py-3"><div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(VTYPE_ICON[v.type], { size: 18 })}</span><div><p class="font-semibold text-heading">${v.plate}</p><p class="text-xs text-muted">${v.model}</p></div></div></td>` +
      `<td class="px-5 py-3 text-body">${t('vehicleType.' + v.type)}</td>` +
      `<td class="px-5 py-3 text-body">${cap}</td>` +
      `<td class="px-5 py-3 text-body">${fmtKm(v.km)}</td>` +
      `<td class="px-5 py-3"><div class="flex items-center gap-2"><div class="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div class="h-full rounded-full ${fuelColor}" style="width:${v.fuel}%"></div></div><span class="text-xs text-muted">${v.fuel}%</span></div></td>` +
      `<td class="px-5 py-3">${vehicleStatusPill(v.status)}</td>` +
      `</tr>`
    );
  }

  // filterBar(filters) — search + status/service/region/period selects. data-filter="<key>".
  const FILTER_STATUSES = ['criado', 'coletado', 'em_transito', 'saiu_entrega', 'entregue', 'falha'];
  const FILTER_SERVICES = ['expresso', 'economico', 'carga'];
  const FILTER_REGIONS = ['Sudeste', 'Sul', 'Nordeste', 'Centro-Oeste', 'Norte'];
  function filterBar(filters) {
    const selCls = 'h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body focus-ring';
    const hasFilters = JSON.stringify(filters) !== JSON.stringify(LG.EMPTY_FILTERS);
    const opt = (val, label, cur) => `<option value="${val}" ${cur === val ? 'selected' : ''}>${label}</option>`;
    return (
      `<div class="surface-card rounded-2xl border p-4"><div class="flex flex-col gap-3 lg:flex-row lg:items-center">` +
      `<div class="relative flex-1"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', { size: 16 })}</span>` +
      `<input data-filter="query" type="search" value="${filters.query || ''}" placeholder="${t('shipments.searchPlaceholder')}" class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"/></div>` +
      `<div class="flex flex-wrap items-center gap-2">` +
      `<select data-filter="status" class="${selCls}">${opt('', t('shipments.filters.allStatuses'), filters.status)}${FILTER_STATUSES.map((s) => opt(s, t('shipmentStatus.' + s), filters.status)).join('')}</select>` +
      `<select data-filter="service" class="${selCls}">${opt('', t('shipments.filters.allServices'), filters.service)}${FILTER_SERVICES.map((s) => opt(s, t('service.' + s), filters.service)).join('')}</select>` +
      `<select data-filter="region" class="${selCls}">${opt('', t('shipments.filters.allRegions'), filters.region)}${FILTER_REGIONS.map((r) => opt(r, r, filters.region)).join('')}</select>` +
      `<select data-filter="period" class="${selCls}">${opt('all', t('shipments.filters.allPeriods'), filters.period)}${opt('7d', t('shipments.filters.last7'), filters.period)}${opt('30d', t('shipments.filters.last30'), filters.period)}${opt('90d', t('shipments.filters.last90'), filters.period)}</select>` +
      (hasFilters ? `<button type="button" data-filter-clear class="flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon('x', { size: 15 })} ${t('shipments.filters.clear')}</button>` : '') +
      `</div></div></div>`
    );
  }

  // tabs(items) — items: [{ label, icon, content(HTML string) }]. Self-contained switcher.
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          `<button type="button" data-tab="${i}" class="-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            i === active ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700'
          }">${it.icon ? icon(it.icon, { size: 16 }) : ''}${it.label}</button>`
      )
      .join('');
    return (
      `<div data-tabs><div class="flex gap-1 overflow-x-auto border-b border-themed no-scrollbar" role="tablist">${heads}</div>` +
      `<div data-tab-panel class="pt-5 text-sm text-body" role="tabpanel">${items[active] ? items[active].content : ''}</div></div>`
    );
  }

  // modal(id, opts) — opts: { title, subtitle, body, footer, size }. Hidden by default.
  const MODAL_SIZE = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-5xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-modal>` +
      `<div class="absolute inset-0 bg-gray-900/50" data-modal-close></div>` +
      `<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ${MODAL_SIZE[opts.size] || MODAL_SIZE.md} rounded-2xl border shadow-theme-xl">` +
      `<div class="flex items-start justify-between border-b border-themed px-6 py-4"><div><h2 class="text-lg font-semibold text-heading">${opts.title || ''}</h2>${opts.subtitle ? `<p class="mt-0.5 text-sm text-muted">${opts.subtitle}</p>` : ''}</div>` +
      `<button type="button" data-modal-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading" aria-label="${t('common.cancel')}">${icon('x', { size: 20 })}</button></div>` +
      `<div class="px-6 py-5" data-modal-body>${opts.body || ''}</div>` +
      (opts.footer ? `<div class="flex justify-end gap-3 border-t border-themed px-6 py-4" data-modal-footer>${opts.footer}</div>` : '') +
      `</div></div></div>`
    );
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // drawer(id, opts) — opts: { title, body }. Right-side slide-over. Hidden by default.
  function drawer(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-drawer>` +
      `<div class="absolute inset-0 bg-gray-900/50" data-drawer-close></div>` +
      `<div class="absolute right-0 top-0 flex h-full w-full ${opts.width || 'max-w-lg'} flex-col surface-card border-l shadow-theme-xl">` +
      `<div class="flex items-center justify-between border-b border-themed px-6 py-4"><h2 class="text-lg font-semibold text-heading">${opts.title || ''}</h2>` +
      `<button type="button" data-drawer-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading" aria-label="${t('common.cancel')}">${icon('x', { size: 20 })}</button></div>` +
      `<div class="flex-1 overflow-y-auto px-6 py-5" data-drawer-body>${opts.body || ''}</div>` +
      `</div></div>`
    );
  }
  function openDrawer(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeDrawer(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // dataTable(opts) — opts: { id, columns:[{key,header,sortable,render}], rows, pageSize, searchable, searchKeys, onRowClick }
  const TABLES = {};
  function dataTable(opts) {
    TABLES[opts.id] = { ...opts, page: 1, sortKey: null, sortDir: 'asc', search: '' };
    return `<div id="${opts.id}" data-table></div>`;
  }
  function pagination(page, pages) {
    if (pages <= 1) return '';
    return (
      `<div class="flex items-center justify-between border-t border-themed px-5 py-3"><span class="text-xs text-muted">${page} / ${pages}</span><div class="flex gap-2"><button type="button" data-table-prev ${
        page <= 1 ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${icon('chevron-right', { size: 14, className: 'rotate-180' })}${t('common.previous')}</button><button type="button" data-table-next ${
        page >= pages ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${t('common.next')}${icon('chevron-right', { size: 14 })}</button></div></div>`
    );
  }
  function renderTable(id) {
    const cfg = TABLES[id];
    const wrap = document.getElementById(id);
    if (!cfg || !wrap) return;
    const pageSize = cfg.pageSize || 10;
    const searchable = cfg.searchable === true;
    const searchKeys = cfg.searchKeys || cfg.columns.filter((c) => c.key).map((c) => c.key);

    let rows = cfg.rows;
    if (searchable) rows = Query.searchRows(rows, cfg.search, searchKeys);
    rows = Query.sortRows(rows, cfg.sortKey, cfg.sortDir);
    const total = rows.length;
    const pages = Query.pageCount(total, pageSize);
    if (cfg.page > pages) cfg.page = pages;
    const view = Query.paginate(rows, cfg.page, pageSize);

    const head = cfg.columns
      .map((c) => {
        const sortable = c.sortable !== false && c.key;
        const arrow = sortable && cfg.sortKey === c.key ? icon(cfg.sortDir === 'asc' ? 'arrow-up' : 'arrow-down', { size: 12 }) : '';
        return `<th class="px-5 py-3.5 text-left font-medium text-muted ${sortable ? 'cursor-pointer select-none' : ''}" ${sortable ? `data-sort="${c.key}"` : ''}><span class="inline-flex items-center gap-1.5">${c.header}${arrow}</span></th>`;
      })
      .join('');

    const body = view.length
      ? view
          .map(
            (row) =>
              `<tr class="border-b border-themed last:border-0 ${cfg.onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5' : ''}" ${cfg.onRowClick ? `data-row="${row.id}"` : ''}>` +
              cfg.columns.map((c) => `<td class="px-5 py-3.5 text-sm text-body">${c.render ? c.render(row) : row[c.key]}</td>`).join('') +
              `</tr>`
          )
          .join('')
      : `<tr><td colspan="${cfg.columns.length}" class="px-5 py-12 text-center text-sm text-muted">${t('common.noResults')}</td></tr>`;

    wrap.innerHTML =
      (searchable
        ? `<div class="mb-4"><div class="relative max-w-xs"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', { size: 16 })}</span><input type="search" data-table-search value="${cfg.search}" placeholder="${t('common.search')}" class="h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body outline-none focus:border-brand-300 focus-ring"/></div></div>`
        : '') +
      `<div class="surface-card overflow-hidden rounded-2xl border"><div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b border-themed bg-gray-50/50 dark:bg-gray-900/30">${head}</tr></thead><tbody>${body}</tbody></table></div>${pagination(cfg.page, pages)}</div>`;
  }

  // ============================================================
  // Chrome: public navbar / footer
  // ============================================================
  function renderPublicNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const LINKS = [
      { href: 'rastrear.html', key: 'nav.track' },
      { href: 'servicos.html', key: 'nav.services' },
      { href: 'cotacao.html', key: 'nav.quote' },
      { href: 'sobre.html', key: 'nav.about' },
      { href: 'contato.html', key: 'nav.contact' },
    ];
    const links = LINKS.map((l) => `<a href="${l.href}" class="rounded-lg px-3 py-2 text-sm font-medium text-body transition hover:text-heading">${t(l.key)}</a>`).join('');
    const mobileLinks = LINKS.map((l) => `<a href="${l.href}" class="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t(l.key)}</a>`).join('');
    const cta = isAuth
      ? `<a href="app.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="hidden h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${t('nav.login')}</a><a href="cotacao.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.getQuote')}</a>`;
    const mobileCta = isAuth
      ? `<a href="app.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="flex h-11 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body">${t('nav.login')}</a><a href="cotacao.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.getQuote')}</a>`;

    return (
      `<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">` +
      `<a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-md">${icon('truck', { size: 18 })}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a>` +
      `<nav class="ml-6 hidden items-center gap-1 lg:flex">${links}</nav>` +
      `<div class="ml-auto flex items-center gap-1 sm:gap-2">` +
      `<button type="button" data-action="toggle-dark" aria-label="${t('common.theme')}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      langDropdown('tx-lang') +
      cta +
      `<button type="button" data-action="toggle-mobile-menu" class="flex h-10 w-10 items-center justify-center rounded-lg text-body lg:hidden" aria-label="Menu">${icon('menu', { size: 22 })}</button>` +
      `</div></div>` +
      `<div id="tx-mobile-menu" class="surface-card border-t border-themed lg:hidden hidden"><nav class="flex flex-col gap-1 px-4 py-4 sm:px-6">${mobileLinks}<div class="mt-2 flex flex-col gap-2 border-t border-themed pt-3">${mobileCta}</div></nav></div>`
    );
  }

  function renderPublicFooter() {
    const year = new Date().getFullYear();
    const links = [
      ['nav.track', 'rastrear.html'],
      ['nav.services', 'servicos.html'],
      ['nav.about', 'sobre.html'],
      ['nav.contact', 'contato.html'],
      ['landing.footer.privacy', '#'],
    ]
      .map((l) => `<a href="${l[1]}" class="text-muted transition hover:text-brand-600">${t(l[0])}</a>`)
      .join('');
    const social = ['github', 'slack', 'globe']
      .map((ic) => `<a href="#" aria-label="${ic}" class="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted transition hover:text-brand-500">${icon(ic, { size: 16 })}</a>`)
      .join('');
    return (
      `<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"><div class="flex flex-col items-start justify-between gap-8 lg:flex-row">` +
      `<div class="max-w-sm"><a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">${icon('truck', { size: 18 })}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a><p class="mt-4 text-sm text-muted">${t('landing.footer.tagline')}</p></div>` +
      `<div class="flex flex-wrap gap-x-10 gap-y-2 text-sm">${links}</div></div>` +
      `<div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row"><p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-3">${social}</div></div></div>`
    );
  }

  // ============================================================
  // Chrome: app sidebar / topbar / footer
  // ============================================================
  const APP_SECTIONS = [
    {
      titleKey: 'appNav.main',
      items: [
        { href: 'app.html', labelKey: 'appNav.dashboard', icon: 'dashboard' },
        { href: 'app-mapa.html', labelKey: 'appNav.liveMap', icon: 'map' },
      ],
    },
    {
      titleKey: 'appNav.operation',
      items: [
        { href: 'app-pedidos.html', labelKey: 'appNav.shipments', icon: 'package' },
        { href: 'app-rotas.html', labelKey: 'appNav.routes', icon: 'route' },
        { href: 'app-motoristas.html', labelKey: 'appNav.drivers', icon: 'wheel' },
      ],
    },
    {
      titleKey: 'appNav.system',
      items: [{ href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' }],
    },
  ];

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    const here = window.location.pathname.split('/').pop() || 'app.html';
    const navCls = (active) =>
      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${
        active ? 'is-sidebar-active' : 'is-sidebar-inactive'
      }`;

    const sections = APP_SECTIONS.map(
      (section) =>
        `<nav>${
          collapsed ? '' : `<h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">${t(section.titleKey)}</h3>`
        }<ul class="flex flex-col gap-1">${section.items
          .map((item) => {
            const active = item.href === here;
            return `<li><a href="${item.href}" class="${navCls(active)}" ${collapsed ? `title="${t(item.labelKey)}"` : ''}>${icon(item.icon, { size: 20 })}${collapsed ? '' : `<span class="flex-1">${t(item.labelKey)}</span>`}</a></li>`;
          })
          .join('')}</ul></nav>`
    ).join('');

    return (
      `<div class="flex items-center pt-7 pb-6 ${collapsed ? 'justify-center' : 'justify-between'}">` +
      `<a href="app.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">${icon('truck', { size: 18 })}</span>${collapsed ? '' : `<span data-brand-text class="text-lg font-semibold">${t('brand')}</span>`}</a>` +
      (collapsed
        ? ''
        : `<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="${t('appNav.collapse')}">${icon('chevron-right', { size: 14, className: 'rotate-180' })}</button>`) +
      `</div>` +
      `<div class="flex flex-col gap-5 overflow-y-auto no-scrollbar pb-4">${sections}</div>` +
      `<div class="mt-auto space-y-3 border-t border-themed py-4">` +
      (collapsed
        ? ''
        : `<div class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10"><p class="text-xs font-medium text-muted">${t('appNav.proTitle')}</p><p class="mt-0.5 text-sm font-semibold text-heading">${t('appNav.proDesc')}</p><a href="app-mapa.html" class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600">${t('appNav.viewMap')}</a></div>`) +
      `<button type="button" data-action="logout" class="${navCls(false)} w-full" ${collapsed ? `title="${t('appNav.logout')}"` : ''}>${icon('logout', { size: 20 })}${collapsed ? '' : `<span>${t('appNav.logout')}</span>`}</button>` +
      `</div>`
    );
  }

  const NOTIFICATIONS = [
    { id: 1, key: 'delivered', name: 'LG2026BR0006', time: 'Há 8 min', read: false },
    { id: 2, key: 'routeStarted', name: 'ROT-002', time: 'Há 41 min', read: false },
    { id: 3, key: 'late', name: 'LG2026BR0031', time: 'Há 1 hora', read: false },
  ];

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const notifs = NOTIFICATIONS.map(
      (n) =>
        `<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"><span class="mt-1 flex h-2 w-2 shrink-0 rounded-full ${
          n.read ? 'bg-gray-300' : 'bg-brand-500'
        }"></span><div class="flex-1"><p class="text-sm font-medium text-heading">${t('notifications.' + n.key, { name: n.name })}</p><p class="text-xs text-muted">${n.time}</p></div></li>`
    ).join('');

    return (
      `<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">` +
      `<div class="flex items-center gap-3">` +
      `<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Toggle sidebar">${icon('menu', { size: 20 })}</button>` +
      `<div class="hidden md:block"><div class="relative"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', { size: 18 })}</span><input type="text" placeholder="${t('appNav.searchPlaceholder')}" class="h-10 w-[260px] rounded-lg border border-themed bg-gray-50 pl-10 pr-12 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900 xl:w-[360px]"/><kbd class="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-themed bg-white px-1.5 py-0.5 text-xs text-muted dark:bg-gray-900">⌘ K</kbd></div></div>` +
      `</div>` +
      `<div class="flex items-center gap-2">` +
      langDropdown('tx-app-lang') +
      `<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('common.theme')}">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      `<div class="relative" id="tx-notif"><button type="button" data-action="toggle-menu" data-menu="#tx-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('appNav.notifications')}">${icon('bell', { size: 18 })}<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span></button><div id="tx-notif-menu" class="surface-card absolute right-0 mt-3 w-80 rounded-xl border shadow-theme-lg hidden z-50"><div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">${t('appNav.notifications')}</p></div><ul class="max-h-72 divide-themed overflow-y-auto">${notifs}</ul></div></div>` +
      `<div class="relative" id="tx-profile"><button type="button" data-action="toggle-menu" data-menu="#tx-profile-menu" class="ml-1 flex items-center gap-3"><span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">${
        (user && user.name) || 'Convidado'
      }</span><span class="block text-xs text-muted">${(user && user.role) || '—'}</span></span>${avatar((user && user.name) || '?', 'md')}${icon('chevron-down', { size: 16, className: 'text-muted' })}</button><div id="tx-profile-menu" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${
        (user && user.name) || 'Convidado'
      }</p><p class="text-xs text-muted">${(user && user.email) || ''}</p></div><ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon('settings', { size: 16 })} ${t('appNav.settings')}</a></li></ul><div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon('logout', { size: 16 })} ${t('appNav.logout')}</button></div></div></div>` +
      `</div></div>`
    );
  }

  function renderAppFooter() {
    const year = new Date().getFullYear();
    return (
      `<div class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center"><p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-4 text-xs text-muted"><a href="#" class="hover:text-brand-500">${t('landing.footer.docs')}</a><a href="#" class="hover:text-brand-500">${t('landing.footer.help')}</a></div></div>`
    );
  }

  // ============================================================
  // Cookie banner + toasts
  // ============================================================
  function renderCookieBanner() {
    const ui = UIState.get();
    if (ui.cookiesAccepted && !ui.showCookieBanner) return '';
    if (!ui.showCookieBanner && ui.cookiesAccepted) return '';
    return (
      `<div class="surface-card fixed bottom-4 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border p-5 shadow-theme-xl">` +
      `<div class="flex gap-3"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon('cookie', { size: 20 })}</span>` +
      `<div class="flex-1"><p class="text-sm font-semibold text-heading">${t('cookie.title')}</p><p class="mt-1 text-xs text-muted">${t('cookie.desc')} <a href="#" class="text-brand-500 hover:underline">${t('cookie.policy')}</a></p>` +
      `<div class="mt-3 flex gap-2"><button type="button" data-action="accept-cookies" class="h-9 rounded-lg bg-brand-500 px-4 text-xs font-medium text-white hover:bg-brand-600">${t('cookie.accept')}</button><button type="button" data-action="decline-cookies" class="h-9 rounded-lg border border-themed px-4 text-xs font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t('cookie.decline')}</button></div></div></div></div>`
    );
  }
  function updateCookieBanner() {
    const el = document.getElementById('tx-cookie');
    if (el) el.innerHTML = renderCookieBanner();
  }

  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check-circle', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('tx-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className = 'pointer-events-auto flex w-80 items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' + s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="flex-1"><p class="text-sm font-medium text-heading">' + message + '</p></div>' +
      '<button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' + icon('x', { size: 16 }) + '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // DOM update helpers
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('tx-navbar');
    if (el) el.innerHTML = renderPublicNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('tx-footer');
    if (el) el.innerHTML = renderPublicFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('tx-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('tx-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateAppFooter() {
    const el = document.getElementById('tx-app-footer');
    if (el) el.innerHTML = renderAppFooter();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('tx-sidebar');
    const overlay = document.getElementById('tx-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // ============================================================
  // Event delegation
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest(
      '[data-action], [data-sort], [data-table-prev], [data-table-next], [data-tab], [data-modal-close], [data-drawer-close], [data-row], [data-pin], [data-route], [data-stop-shipment], [data-filter-clear]'
    );

    if (!trigger || ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 && trigger.getAttribute('data-action') !== 'toggle-lang')) {
      closeAllMenus();
    }
    if (!trigger) return;

    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (wrap && typeof global.onTabChange === 'function') global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      return;
    }

    if (trigger.hasAttribute('data-row')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = wrap && TABLES[wrap.id];
      if (cfg && typeof cfg.onRowClick === 'function') cfg.onRowClick(Number(trigger.getAttribute('data-row')));
      return;
    }
    if (trigger.hasAttribute('data-pin')) {
      if (typeof global.onMapPin === 'function') global.onMapPin(Number(trigger.getAttribute('data-pin')));
      return;
    }
    if (trigger.hasAttribute('data-route')) {
      if (typeof global.onRouteSelect === 'function') global.onRouteSelect(Number(trigger.getAttribute('data-route')));
      return;
    }
    if (trigger.hasAttribute('data-stop-shipment')) {
      if (typeof global.onStopShipment === 'function') global.onStopShipment(Number(trigger.getAttribute('data-stop-shipment')));
      return;
    }
    if (trigger.hasAttribute('data-filter-clear')) {
      LG.resetFilters();
      if (typeof global.renderPage === 'function') global.renderPage();
      return;
    }

    if (trigger.hasAttribute('data-sort')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      const key = trigger.getAttribute('data-sort');
      if (cfg.sortKey === key) cfg.sortDir = cfg.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        cfg.sortKey = key;
        cfg.sortDir = 'asc';
      }
      renderTable(wrap.id);
      return;
    }
    if (trigger.hasAttribute('data-table-prev') || trigger.hasAttribute('data-table-next')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      cfg.page += trigger.hasAttribute('data-table-next') ? 1 : -1;
      renderTable(wrap.id);
      return;
    }

    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }
    if (trigger.hasAttribute('data-drawer-close')) {
      closeDrawer(trigger.closest('[data-drawer]'));
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'public') updateNavbar();
        else if (SHELL === 'app') updateTopbar();
        if (typeof global.onThemeChange === 'function') setTimeout(global.onThemeChange, 50);
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-mobile-menu':
        document.getElementById('tx-mobile-menu') && document.getElementById('tx-mobile-menu').classList.toggle('hidden');
        break;
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
      case 'accept-cookies':
        UIState.acceptCookies();
        updateCookieBanner();
        break;
      case 'decline-cookies':
        UIState.declineCookies();
        updateCookieBanner();
        break;
      case 'open-cookie-banner':
        UIState.openCookieBanner();
        updateCookieBanner();
        break;
    }
  }

  function handleInput(e) {
    const search = e.target.closest('[data-table-search]');
    if (search) {
      const wrap = search.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      cfg.search = search.value;
      cfg.page = 1;
      renderTable(wrap.id);
      const input = document.querySelector(`#${wrap.id} [data-table-search]`);
      if (input) {
        input.focus();
        const v = input.value;
        input.setSelectionRange(v.length, v.length);
      }
      return;
    }
    // Live filter bar (shipments page).
    const filter = e.target.closest('[data-filter]');
    if (filter) {
      const key = filter.getAttribute('data-filter');
      LG.setFilters({ [key]: filter.value });
      if (typeof global.onFilterChange === 'function') global.onFilterChange(key, filter.value);
      else if (typeof global.renderPage === 'function') global.renderPage();
    }
  }

  // ============================================================
  // Init
  // ============================================================
  function buildPublicShell(inner) {
    return (
      `<div class="flex min-h-screen flex-col" style="background-color:var(--tx-body-bg)">` +
      `<header id="tx-navbar" class="surface-header sticky top-0 z-40 border-b border-themed backdrop-blur"></header>` +
      `<main id="tx-main" class="flex-1">${inner}</main>` +
      `<footer id="tx-footer" class="border-t border-themed surface-card"></footer>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }
  function buildAppShell(inner) {
    return (
      `<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">` +
      `<aside id="tx-sidebar" class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>` +
      `<div id="tx-sidebar-overlay" class="fixed inset-0 z-40 bg-gray-900/50 lg:hidden hidden" data-action="close-sidebar-mobile"></div>` +
      `<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">` +
      `<header id="tx-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>` +
      `<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">${inner}</div></main>` +
      `<footer id="tx-app-footer" class="surface-header border-t px-4 py-4 md:px-6 2xl:px-10"></footer>` +
      `</div>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }
  function buildBlankShell(inner) {
    return inner + `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>`;
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildPublicShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'public') {
        updateNavbar();
        updateFooter();
        updateCookieBanner();
      } else if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateAppFooter();
        updateSidebarMobile();
        updateCookieBanner();
      }
    };
    renderChrome();

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        document.querySelectorAll('[data-modal]:not(.hidden), [data-drawer]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    if (global.I18n) global.I18n.whenReady(() => typeof global.renderPage === 'function' && global.renderPage());
    else if (typeof global.renderPage === 'function') global.renderPage();
  }

  // Expose helpers for pages.
  global.UI = {
    t,
    lang,
    icon,
    notify,
    fmtCurrency,
    fmtCompact,
    fmtDate,
    fmtDateTime,
    fmtWeight,
    fmtKm,
    fmtDuration,
    fromNow,
    avatar,
    badge,
    statusPill,
    serviceBadge,
    routeStatusPill,
    vehicleStatusPill,
    etaBadge,
    presenceDot,
    kpiCard,
    emptyState,
    breadcrumb,
    pageHeader,
    switchToggle,
    mapPanel,
    trackingTimeline,
    routeCard,
    stopList,
    driverCard,
    vehicleRow,
    filterBar,
    tabs,
    modal,
    openModal,
    closeModal,
    drawer,
    openDrawer,
    closeDrawer,
    dataTable,
    renderTable,
    pagination,
  };
  global.Layout = { init, updateSidebar, updateTopbar, updateNavbar, updateFooter };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
