/**
 * The line icons used by row actions across the admin pages.
 *
 * Drawn to match the topbar's existing icons (see index.html): 24x24 box,
 * no fill, `currentColor` stroke at 1.8 with round caps and joins, so an
 * icon inherits whatever colour the button it sits in already has - the
 * destructive ones go red without a second copy of the artwork.
 *
 * Every icon here replaces a word, so nothing may use one without an
 * accessible name: iconButton() below is the only intended way to build
 * one, and it always sets both aria-label and title.
 */

const svg = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" `
  + `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const ICONS = {
  // Pencil, nib down - "edit".
  edit: svg('<path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z"/>'),
  // Bin with a lid and two staves - "remove".
  remove: svg('<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'),
  // Drawing pin seen head-on - "pin to the top".
  pin: svg('<path d="M9 4h6l-1 6 4 3v2H6v-2l4-3-1-6ZM12 15v5"/>'),
  // The same pin struck through - "unpin". A different icon rather than a
  // state on the same one: the two actions are opposites, and a pinned
  // post's button is the one you press to undo it.
  unpin: svg('<path d="M9 4h6l-1 6 4 3v2h-5M12 15v5M8 15H6v-2l2.4-1.8M4 4l16 16"/>'),
  // A key - "issue a new access key".
  // Ring widened and the teeth shortened: at r=3.4 with long teeth this read
  // as a lighter drawing than the icons either side of it, which is what
  // Ivo spotted - the weight has to match, not just the stroke width.
  key: svg('<circle cx="8.5" cy="12" r="3.9"/><path d="M12.4 12H20.5M18.2 12v3M15.3 12v2.4"/>'),
  // Tick - "approve".
  // face id (APP-LG-001): a face inside scan corners
  faceid: svg('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.5 1.2 3.5 1.2 5 0"/>'),
  approve: svg('<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>'),
  // Arrow curling back on itself - "reset to a new one".
  reset: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5"/>'),
  // The same arrow with a cross through it - "reset everything, contestants
  // included". Deliberately the reset icon plus something, so the pair
  // reads as the smaller and the larger version of one action.
  resetAll: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5"/><path d="M9.6 9.6l4.8 4.8M14.4 9.6l-4.8 4.8"/>'),
  // A triangle - "begin". The one phase step that is not "carry on".
  start: svg('<path d="M8 5.5l10 6.5-10 6.5z" fill="currentColor" stroke-linejoin="round"/>'),
  // Forward - "next phase". The card names the phase it is in right above
  // this, so the button only has to mean "advance", which it means at every
  // stage. That is the whole reason an arrow works here where a picture of
  // each phase would not: three different icons for start/close/reveal
  // would each have to be learnt, and getting one wrong mid-party is
  // expensive.
  advance: svg('<path d="M4.5 12h14M13 6.5l5.5 5.5L13 17.5"/>'),
  // Forward into a wall - "end this phase". The transport-control reading
  // everyone already has: play to begin, arrow to carry on, arrow-into-a-bar
  // to stop. Three shapes from one family, so the row says "move the night
  // along" and only the direction of travel changes.
  close: svg('<path d="M3.5 12h11M10 6.5l5.5 5.5L10 17.5M20 5v14"/>'),
  // The role a button hands out, as two different drawings rather than one
  // drawing in two states: a shield to make someone an admin, a plain
  // person to make them a guest again. Filled-versus-outline needs both
  // versions side by side to be read, and a list shows one at a time.
  // Note these name the role being GIVEN, not the one the row currently
  // holds - see the toggle in settings.js.
  roleAdmin: svg('<path d="M12 3l7 3v5.5c0 4.2-3 7.4-7 8.5-4-1.1-7-4.3-7-8.5V6z"/>'),
  roleUser: svg('<circle cx="12" cy="8.4" r="3.6"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>'),
  // Scales - "break the tie". Only ever shown when there is one.
  runoff: svg('<path d="M12 4.5V20M7.5 20h9M4 9h16M4 9l-2.4 5a2.9 2.9 0 0 0 4.8 0Zm16 0l2.4 5a2.9 2.9 0 0 1-4.8 0Z"/><path d="M9 6.6l6-1.4"/>'),
};

/* The two lead actions get artwork from their own section rather than a
   generic control glyph - they are the one thing their card is for, and
   both sections already have a world to draw from. Solid rather than
   outlined: at this size a filled shape reads as an object, an outline
   reads as another button. */
export const LEAD_ICONS = {
  // A rat's paw - the Rata's own mark, and the reveal is the whole game.
  paw: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
    + '<ellipse cx="6.6" cy="10.4" rx="2.1" ry="2.6"/>'
    + '<ellipse cx="10.4" cy="7.2" rx="2.1" ry="2.7"/>'
    + '<ellipse cx="14.6" cy="7.4" rx="2.1" ry="2.7"/>'
    + '<ellipse cx="18.2" cy="10.8" rx="2" ry="2.5"/>'
    + '<path d="M12.4 11.6c3.3 0 5.6 2.2 5.6 4.7 0 2.2-1.9 3.5-4 3.5-1 0-1.4-.3-2.2-.3s-1.2.3-2.2.3c-2.1 0-3.9-1.3-3.9-3.5 0-2.5 2.3-4.7 5.6-4.7Z"/>'
    + '</svg>',
  // A camera's shutter release - ring and core. Chosen over the aperture
  // and over Memo's own lens-and-frames motif for being unmistakably a
  // thing you press: this button throws the next moment open to fifty
  // people at once, and is not the place to make anyone work out what the
  // drawing means.
  shutter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<circle cx="12" cy="12" r="9.2"/>'
    + '<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>'
    + '</svg>',
};

/**
 * Builds an icon-only action button. `label` is what the word used to say -
 * it becomes the button's accessible name and its tooltip, so the action is
 * never nameless just because it stopped being written out.
 *
 * `attrs` carries whatever data-* the handlers already look for.
 */
export function iconButton(icon, label, attrs = '', extraClass = '') {
  return `<button type="button" class="icon-action${extraClass ? ` ${extraClass}` : ''}" `
    + `aria-label="${label}" title="${label}" ${attrs}>${ICONS[icon]}</button>`;
}

/**
 * The pictures beside a link, the medals and the crown, drawn by the same hand as the house: one flat ink, no phone emoji
 * (Ivo, 27 Dec 2026: "os emojis da apple já não combinam"). What is stored stays the emoji the admin typed; it only chooses
 * the drawing, and one without a drawing gets the chain. The painted cottage (?look=old) keeps its emoji.
 */
const HOUSE = typeof document !== 'undefined' && document.documentElement.dataset.look === 'next';
const solid = (paths) => `<svg class="mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${paths}</svg>`;
const cut = 'fill="none" stroke="var(--bg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const DRAWN = {
  form: solid(`<path d="M4 2h16v20H4z"/><path ${cut} d="M8 8h8M8 12h8M8 16h5"/>`),
  house: solid('<path d="M12 2L1.500 11.500H5V22h5v-6h4v6h5V11.500h3.500z"/>'),
  music: solid('<path d="M8 3l13-2v15.500a3.700 3.500 0 1 1-3-3.400V6.500L11 7.600V19a3.700 3.500 0 1 1-3-3.400z"/>'),
  camera: solid(`<path d="M7.500 6L9 3h6l1.500 3H23v15H1V6z"/><circle cx="12" cy="13" r="4" ${cut}/>`),
  link: `<svg class="mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14L14 10M8 10.500L5.200 13.300a3.900 3.900 0 0 0 5.500 5.500L13.500 16M10.500 8l2.800-2.800a3.900 3.900 0 0 1 5.500 5.500L16 13.500"/></svg>`,
  pin: solid('<path d="M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8z"/><circle cx="12" cy="9" r="3" fill="var(--bg)"/>'),
  car: solid('<path d="M5 5h14l3 7v7h-3v2h-4v-2H9v2H5v-2H2v-7z"/><path fill="var(--bg)" d="M6.500 7.500h11l1.500 4H5zM5 14h3v2H5zM16 14h3v2h-3z"/>'),
  food: solid('<path d="M3 2h2v6h1V2h2v6h1V2h2v8l-2.500 2V22h-3V12L3 10zM15 2q6 1 6 11h-3v9h-3z"/>'),
  day: solid(`<path d="M2 4h4V1h3v3h6V1h3v3h4v18H2z"/><path ${cut} d="M6 10h12"/><path fill="var(--bg)" d="M6 13h4v4H6z"/>`),
  gift: solid(`<path d="M2 7h20v5H2zM3.500 13.500h17V22h-17z"/><path d="M12 7C8 7 5 6 6 3.500S11 2 12 7c1-5 5-6 6-3.500S16 7 12 7z"/><path ${cut} d="M12 8v14"/>`),
};
const FROM = { form: '📃📄📋📝🧾🗒✍', house: '🏠🏡🏘🏰🛖', music: '🎹🎵🎶🎧🎤🎸🎼', camera: '📷📸🎞🖼🎥📹', pin: '📍📌🗺🧭', car: '🚗🚙🚕🚌🚆✈', food: '🍽🍴🍕🍔🍷🍻🍺🥂🍰🎂', day: '📅📆🗓⏰🕐', gift: '🎁🎀💝' };
const plain = (e) => String(e ?? '').replace(/\uFE0F/g, '').trim();
export function linkMark(emoji, esc) {
  if (!plain(emoji)) return '';
  if (!HOUSE) return esc(emoji);
  const first = [...plain(emoji)][0];
  return DRAWN[Object.keys(FROM).find((k) => [...FROM[k]].includes(first)) ?? 'link'];
}
const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };
export function medalMark(rank) {
  if (!MEDAL[rank]) return '';
  if (!HOUSE) return MEDAL[rank];
  return solid(`<path d="M5 1h5l2 5 2-5h5l-4 9H9z"/><circle cx="12" cy="15.500" r="8"/><text x="12" y="19.500" text-anchor="middle" font-size="11" font-weight="800" fill="var(--bg)">${Number(rank)}</text>`);
}
export const crownMark = () => (HOUSE ? solid('<path d="M2 20V6l5.500 5L12 3l4.500 8L22 6v14z"/>') : '👑');
