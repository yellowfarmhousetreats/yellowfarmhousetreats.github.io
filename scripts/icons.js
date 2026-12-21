/**
 * The site's icons: simple line drawings that take the color of the text around them, in place of emoji.
 *
 * In a page: <i data-icon="phone"></i> is filled in when this script loads. In a script: icon("phone") gives the
 * markup. Each drawing is on a 24 by 24 grid, stroked, never filled, so one CSS color rule styles them all.
 */

const ICONS = {
  phone:
    '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 5.1 5.1l1.4-2.3 4.5 1.8V18a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  cart: '<path d="M2.5 3.5h3l2.4 11.2a1.2 1.2 0 0 0 1.2 1h8.3a1.2 1.2 0 0 0 1.2-.9L20.5 7H6.3"/><circle cx="9.5" cy="20" r="1.2"/><circle cx="17.5" cy="20" r="1.2"/>',
  heart:
    '<path d="M12 20s-7.5-4.6-9.2-9.3A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9.2 4.1C19.5 15.4 12 20 12 20z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5"/><path d="M12 17.3v.01"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6 10-8"/>',
  wheat:
    '<path d="M12 21V8"/><path d="M12 8c-2.5-.6-3.8-2.7-3.8-5 2.5.3 3.8 2.4 3.8 5zm0 0c2.5-.6 3.8-2.7 3.8-5-2.5.3-3.8 2.4-3.8 5z"/><path d="M12 13.5c-2.5-.6-3.8-2.5-3.8-4.6 2.5.3 3.8 2.2 3.8 4.6zm0 0c2.5-.6 3.8-2.5 3.8-4.6-2.5.3-3.8 2.2-3.8 4.6z"/>',
  candy:
    '<circle cx="12" cy="12" r="4"/><path d="M8.3 10.5 4 7.5v9l4.3-3M15.7 10.5 20 7.5v9l-4.3-3"/>',
  truck:
    '<path d="M2 6h12v10H2zM14 9.5h4l3 3.2V16h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
  box: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>',
  cookie:
    '<path d="M20.5 12A8.5 8.5 0 1 1 12 3.5a3 3 0 0 0 3.5 3.5 3 3 0 0 0 5 5z"/><path d="M8.5 9v.01M8 14v.01M12.5 12.5v.01M15.5 16v.01M11.5 17v.01"/>',
  gift: '<path d="M3.5 8.5h17v3.5h-17zM5 12v8.5h14V12M12 8.5v12"/><path d="M12 8.5c-1.5-3.5-5.5-4-5.5-1.5S12 8.5 12 8.5zm0 0c1.5-3.5 5.5-4 5.5-1.5S12 8.5 12 8.5z"/>',
  plate: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  chat: '<path d="M4 5h16v10.5H9.5L5 19.5V15.5H4z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/>',
  wallet:
    '<path d="M4 6.5h14.5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18V6.5zm0 0 2-2h10"/><path d="M15.5 13.5h.01"/>',
  mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  bank: '<path d="M3 9.5 12 4l9 5.5M5 10v7.5M9.7 10v7.5M14.3 10v7.5M19 10v7.5M3 20.5h18"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.7v.01"/>',
  sparkle:
    '<path d="M12 3.5c.7 4.4 2.4 6.3 7 7-4.6.7-6.3 2.6-7 7-.7-4.4-2.4-6.3-7-7 4.6-.7 6.3-2.6 7-7z"/>',
};

/** An icon's markup by name, for scripts that build HTML; none for a name it does not know. */
function icon(name, className = "") {
  const drawing = ICONS[name];
  if (!drawing) return "";
  return `<svg class="icon${className ? ` ${className}` : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
}

/** Every <i data-icon="..."> in the page, drawn. */
function drawIcons(root = document) {
  for (const el of root.querySelectorAll("i[data-icon]")) {
    el.outerHTML = icon(el.dataset.icon, el.className);
  }
}

drawIcons();
document.addEventListener("DOMContentLoaded", () => drawIcons());

globalThis.icon = icon;
globalThis.drawIcons = drawIcons;
