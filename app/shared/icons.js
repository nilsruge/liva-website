// Line icons for request categories and controls (24 px grid, stroke = currentColor).

const P = {
  groceries: '<path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  appointment: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  transport: '<path d="M5 16V11.5L7 6.5h10l2 5V16"/><path d="M3.5 16h17v2.5H3.5z"/><circle cx="7.5" cy="13.2" r=".6"/><circle cx="16.5" cy="13.2" r=".6"/><path d="M6 18.5V20M18 18.5V20"/>',
  household: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z"/>',
  company: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  other: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  mic: '<rect x="8.5" y="3" width="7" height="11.5" rx="3.5"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  reply: '<path d="M4 5h16v11H9l-5 4z"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  camera: '<rect x="3" y="7" width="13" height="10" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/>',
  remote: '<rect x="8" y="2.5" width="8" height="19" rx="3"/><circle cx="12" cy="9" r="2"/><path d="M11 16h2"/>',
};

export function icon(name, size = 24, stroke = 1.8) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.other}</svg>`;
}

export const CATEGORY_COLOURS = {
  groceries: '#5FD3A8',
  appointment: '#5AA8F5',
  transport: '#FFC94D',
  household: '#A982F0',
  company: '#FF7EB9',
  other: '#8C9098',
};
