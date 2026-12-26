/* FixAm custom SVG icons — 24px grid, 1.8 stroke, rounded caps. Zero emoji UI. */
(function () {
  "use strict";
  var P = {
    wrench: '<path d="M14.5 6.5a4.2 4.2 0 0 1 5.6-4L17.5 5l1.5 2.5 2.5.5a4.2 4.2 0 0 1-5.3 4.7L8 20.9a2.1 2.1 0 0 1-3-3l8.2-8.2a4.2 4.2 0 0 1 1.3-3.2z"/>',
    camera: '<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.5"/>',
    upload: '<path d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5"/><path d="M4 19h16"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4h-4"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M4 12h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    book: '<path d="M5 3.5h13a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H5z"/><path d="M5 3.5A1.5 1.5 0 0 0 3.5 5v14A1.5 1.5 0 0 0 5 20.5"/><path d="M8.5 8h6M8.5 12h6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
    cart: '<path d="M3 4h2.5l2.2 11h10.6l2-8H7"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    shield: '<path d="M12 3l7 2.5V11c0 4.8-3 8.4-7 10-4-1.6-7-5.2-7-10V5.5L12 3z"/><path d="M9 11.5l2 2 4-4.5"/>',
    alert: '<path d="M12 3.5L22 20H2L12 3.5z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    share: '<circle cx="6" cy="12" r="2.8"/><circle cx="17.5" cy="5.5" r="2.8"/><circle cx="17.5" cy="18.5" r="2.8"/><path d="M8.5 10.8l6.5-4M8.5 13.2l6.5 4"/>',
    history: '<path d="M4 12a8 8 0 1 1 2.3 5.6"/><path d="M4 21v-4h4"/><path d="M12 8v4.5l3 1.8"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M19 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5.5"/>',
    torch: '<path d="M9 3h6l-1 5h-4L9 3z"/><path d="M10 8h4v11a2 2 0 0 1-2 2 2 2 0 0 1-2-2V8z"/><path d="M12 12v3"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-3.5 1-6.5 4-7.5.8 3-1 6-4 7.5zM14 12c3.5 0 6.5 1 7.5 4-3 .8-6-1-7.5-4zM12 14c0 3.5-1 6.5-4 7.5-.8-3 1-6 4-7.5zM10 12c-3.5 0-6.5-1-7.5-4 3-.8 6 1 7.5 4z"/>',
    generator: '<rect x="3" y="8" width="18" height="10" rx="2"/><path d="M6 8V5.5h8V8M7 21v-3M17 21v-3"/><path d="M13 10.5L10.5 14H13l-1.5 3"/>',
    remote: '<rect x="8" y="2.5" width="8" height="19" rx="3"/><circle cx="12" cy="7" r="1.6"/><path d="M10.5 12h.01M13.5 12h.01M10.5 15.5h.01M13.5 15.5h.01"/>',
    earbuds: '<path d="M7 4a3.5 3.5 0 0 1 3.5 3.5c0 2.8-1.8 3.8-1.8 6.5a2.2 2.2 0 1 1-4.4 0C4.3 11 7 9.8 7 7z"/><path d="M17 4a3.5 3.5 0 0 0-3.5 3.5c0 2.8 1.8 3.8 1.8 6.5a2.2 2.2 0 1 0 4.4 0C19.7 11 17 9.8 17 7z"/>',
    laptop: '<rect x="5" y="4.5" width="14" height="10.5" rx="1.5"/><path d="M3 19h18l-1.8-4H4.8L3 19z"/>',
    appliance: '<rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M9 6.5h.01M12 6.5h4"/>',
    toy: '<circle cx="12" cy="10" r="5.5"/><path d="M7.5 6L5 3.5M16.5 6L19 3.5M9.5 9.5h.01M14.5 9.5h.01M10 12.5c.6.6 3.4.6 4 0"/><path d="M8 21c0-3 1.8-4.5 4-4.5s4 1.5 4 4.5"/>',
    battery: '<rect x="2.5" y="8" width="16" height="8.5" rx="2"/><path d="M21.5 11v2.5M6 11v2.5M9.5 11v2.5"/>',
    bolt: '<path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5L13 2z"/>',
    drop: '<path d="M12 3.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/>',
    flame: '<path d="M12 3s5.5 5 5.5 10a5.5 5.5 0 0 1-11 0c0-2 1-3.8 2.3-5.3.4 1.2 1.1 2 2 2.5C10.5 7.5 11 5 12 3z"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    screw: '<path d="M14 4l6 6-3 3-6-6 3-3z"/><path d="M11 7L4 14l-1.5 5.5L8 18l7-7"/><path d="M15.5 5.5l3 3"/>',
    layers: '<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12.5l9 4.5 9-4.5M3 17l9 4.5 9-4.5"/>',
    reverse: '<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 3v4h4"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 3.5 3L16 12l4.5 4"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    home: '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>',
    heart: '<path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>',
    gauge: '<path d="M4 19a9 9 0 1 1 16 0"/><path d="M12 15l4.5-5"/><circle cx="12" cy="15" r="1.4"/>',
    tag: '<path d="M3.5 12V4.5A1 1 0 0 1 4.5 3.5H12l8.5 8.5-7.5 7.5L3.5 12z"/><circle cx="8" cy="8" r="1.6"/>',
    eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3.2"/>',
    download: '<path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5"/><path d="M4 19h16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 1 0-6.4-6.4l-1.5 1.5"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 1 0 6.4 6.4l1.5-1.5"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 2-2s-.8-1.6-.8-2.6S14 14 15.5 14H17a4.5 4.5 0 0 0 4.5-4.5C21.5 5.6 17.2 3.5 12 3.5z"/><circle cx="7.5" cy="10" r="1.1"/><circle cx="11" cy="7" r="1.1"/><circle cx="15.5" cy="8.5" r="1.1"/>',
    cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 2.5V7M14 2.5V7M10 17v4.5M14 17v4.5M2.5 10H7M2.5 14H7M17 10h4.5M17 14h4.5"/>',
    images: '<rect x="3.5" y="7" width="13" height="13" rx="2"/><path d="M7 7V5a1.5 1.5 0 0 1 1.5-1.5H19a1.5 1.5 0 0 1 1.5 1.5v10.5A1.5 1.5 0 0 1 19 17h-2.5"/>',
    power: '<path d="M12 3v8"/><path d="M6.3 6.5a8 8 0 1 0 11.4 0"/>',
    thermo: '<path d="M10 4a2 2 0 0 1 4 0v9.3a4.5 4.5 0 1 1-4 0V4z"/><circle cx="12" cy="17.5" r="1.6"/><path d="M12 16V9"/>',
    volume: '<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z"/><path d="M16 9a4.2 4.2 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
    display: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20.5h6M12 16.5v4"/>',
    wind: '<path d="M3 8h9.5a2.8 2.8 0 1 0-2.8-2.8M3 12.5h14.5a2.8 2.8 0 1 1-2.8 2.8M3 17h7"/>',
    crack: '<path d="M13 2.5L9 9l4 3-5 4 3.5 3L8 21.5"/><path d="M9 9H3.5M13 12l5-2M8 16H3"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/><circle cx="12" cy="15.2" r="1.4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.2-3.1A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4.5"/>'
  };
  function icon(name, size) {
    var body = P[name] || P.wrench;
    return '<svg class="ic" width="' + (size || 20) + '" height="' + (size || 20) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  }
  function hydrate(scope) {
    (scope || document).querySelectorAll("[data-icon]").forEach(function (el) {
      if (el.dataset.done) return;
      el.innerHTML = icon(el.dataset.icon, el.dataset.size || 20);
      el.dataset.done = "1";
    });
  }
  window.FixAmIcons = { icon: icon, hydrate: hydrate, names: Object.keys(P) };
})();
