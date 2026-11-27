/* ===== Format helpers — ports React src/lib/format.ts =====
   Locale-aware currency / date / weight / km / duration / eta / relative-time.
   The implementations live in data.js (Data.*); this module re-exposes them as a
   dedicated Fmt namespace so pages can call them directly. */
(function (global) {
  const D = global.Data;
  global.Fmt = {
    formatCurrency: D.formatCurrency,
    formatCompact: D.formatCompact,
    formatDate: D.formatDate,
    formatDateTime: D.formatDateTime,
    formatTime: D.formatTime,
    formatWeight: D.formatWeight,
    formatKm: D.formatKm,
    formatDuration: D.formatDuration,
    eta: D.eta,
    fromNow: D.fromNow,
  };
})(window);
