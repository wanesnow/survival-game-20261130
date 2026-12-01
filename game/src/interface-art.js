export function inventoryGlyph(kind) {
  const shapes = {
    wood: '<path d="M8 27 23 7l6 5-15 21z" fill="#a8794e" stroke="#e5c18d"/><path d="m13 27 13-16M18 18l-7-2M22 14l5 4" fill="none" stroke="#e7cd99" stroke-width="2"/><ellipse cx="11" cy="29" rx="4" ry="3" fill="#dfbe84"/>',
    reed: '<path d="M18 33V8M18 27 8 18M18 22l9-9M18 17l-7-9" fill="none" stroke="#a8c596" stroke-width="2"/><path d="M16 4h4v8h-4zM5 13l4-2 4 7-4 2M25 7l4 2-4 8-4-2" fill="#e0cc8e"/>',
    berry: '<path d="M18 14c-5-11 6-13 11-11-1 8-6 12-11 11" fill="#8ea377" stroke="#c3d99e"/><circle cx="13" cy="23" r="9" fill="#ec9a76" stroke="#fbd8a4"/><circle cx="25" cy="25" r="7" fill="#d77d5b" stroke="#f3b67f"/><circle cx="11" cy="20" r="2" fill="#ffe2ad"/>',
    glass: '<path d="M6 27 9 15l8-11 10 13 4 13-14 5z" fill="#83c8bd" stroke="#d8f3d4" stroke-width="1.5"/><path d="m17 4 1 31M9 15l9 6 9-4M6 27l12-6 13 9" fill="none" stroke="#c5eedd"/>',
    coal: '<path d="M8 29c-5-9 7-13 6-22 8 4 1 10 8 13l4-9c6 6 6 16 1 20-6 5-14 4-19-2" fill="#efad5d" stroke="#ffd991"/><path d="M15 29c-3-4 2-7 5-12 0 8 9 11 2 15z" fill="#fff0b5"/>',
  };
  return `<svg viewBox="0 0 36 38" aria-hidden="true">${shapes[kind] || ''}</svg>`;
}
