// The preview look (?look=next, look.js decides): the app is a house at night, and a lit window is something happening.
// Each window is a room, lit in that room's own colour; going in is tapping it. What is lit comes only from what
// the person can already read in the rooms (same endpoints), never from anything new.
import { api } from './api.js';
import { getLang } from './i18n.js';

export const NEXT = document.documentElement.dataset.look === 'next';
const root = document.documentElement;

export const WORDS = {
  pt: {
    home: 'a casa', nav: 'as salas da casa', rooms: { plaza: 'wall', chat: 'plaza', memo: 'memo', rata: 'rata', outfit: 'snatch' },
    lit: 'janela acesa', dark: 'às escuras',
    count: ['a casa dorme', 'uma janela acesa', 'duas janelas acesas', 'três janelas acesas', 'quatro janelas acesas', 'a casa toda acesa'],
    memo: 'há um momento por tirar', vote: 'a votação está aberta', register: 'há inscrições no snatch', rata: 'a rata anda à solta', chat: 'há gente na plaza', plaza: 'há novidades no wall', none: 'bate a uma janela',
    sky: 'dia ou noite',
  },
  en: {
    home: 'the house', nav: 'the rooms of the house', rooms: { plaza: 'wall', chat: 'plaza', memo: 'memo', rata: 'rata', outfit: 'snatch' },
    lit: 'lit window', dark: 'dark',
    count: ['the house is asleep', 'one window lit', 'two windows lit', 'three windows lit', 'four windows lit', 'the whole house is lit'],
    memo: 'a moment is waiting for its photo', vote: 'the vote is open', register: 'snatch is taking entries', rata: 'the rat is loose', chat: 'there are people in the plaza', plaza: 'there is news on the wall', none: 'knock on a window',
    sky: 'day or night',
  },
};
const w = () => WORDS[getLang()] || WORDS.pt;

// ---------- the drawing: a box of 393 x 480, its feet on the ground ----------
const WINDOWS = { memo: [162, 58, 69, 69], plaza: [58, 172, 122, 100], chat: [213, 172, 122, 100], rata: [56, 324, 92, 96], outfit: [245, 324, 92, 96] };
// What each room is for, one object to a window, always there: grey-green while the room sleeps, in colour when it is lit (Ivo, 27 Dec 2026).
// Plain fill is the ink, .c is cut out of it (the glass shows), .a is the second colour.
const THINGS = {
  // the wall: a note and a poll, pinned up
  plaza: '<g transform="rotate(-5 40 50)"><path d="M14 16h50v70H14z"/><path class="c-line" d="M23 40h32M23 53h32M23 66h20"/><circle class="a" cx="39" cy="19" r="7"/></g><g transform="rotate(6 90 52)"><path class="a" d="M73 26h35v50H73z"/><path class="c-line" d="M81 66V52M91 66V38M101 66V58"/><circle cx="90" cy="27" r="6"/></g>',
  // the plaza: two people talking
  chat: '<path d="M10 12h70v42H42L26 69V54H10z"/><g class="c"><circle cx="29" cy="33" r="5"/><circle cx="45" cy="33" r="5"/><circle cx="61" cy="33" r="5"/></g><path class="a edge" d="M56 47h56v32h-9v14L88 79H56z"/>',
  // memo: the camera
  memo: '<path d="M25 24l4-8h12l4 8h12v28H12V24z"/><circle class="c" cx="35" cy="38" r="11"/><circle class="a" cx="35" cy="38" r="6.500"/><circle class="c" cx="51.500" cy="29.500" r="2.500"/>',
  // rata: the rat, and the note it brings
  rata: '<g transform="translate(8 5) scale(.86)"><path d="M8 84Q6 50 36 48Q42 34 54 40Q60 44 58 52Q74 60 86 78Q84 84 74 84z"/><path d="M12 82Q0 60 10 42Q18 28 9 14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle class="c" cx="65" cy="66" r="3.500"/><circle class="c" cx="50" cy="48" r="4"/><g transform="rotate(8 66 21)"><path class="a" d="M50 6h32v28H50z"/><path class="c-line" d="M66 11v10M66 28v.500"/></g></g>',
  // snatch: the outfit, with the star of the night
  outfit: '<g transform="translate(5.500 8) scale(.88)"><path d="M46 27V20Q54 18 54 11.500Q53 4.500 46 4.500Q39 5 38.500 11.500" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/><path d="M46 22L64 33L58 50L72 88H20L34 50L28 33z"/><path class="c" d="M37 26.500Q46 40 55 26.500L46 28z"/><path class="a" d="M46 53l4 9 10 1-7.500 6.500 2.500 10-9-5.500-9 5.500 2.500-10L32 63l10-1z"/></g>',
};
const thing = (id) => { const [, , wd, h] = WINDOWS[id]; return `<svg class="room-thing-drawing" viewBox="0 0 ${wd} ${h}" aria-hidden="true">${THINGS[id]}</svg>`; };
function drawing(lit = [], { door = false, memo = true } = {}) {
  const panes = Object.entries(WINDOWS).map(([id, [x, y, wd, h]]) => {
    if (id === 'memo') {
      const on = memo && lit.includes(id), r = wd / 2;
      return `<g transform="translate(${x} ${y})" class="h-win h-${id}${on ? ' is-lit' : ''}"><clipPath id="h-round"><circle cx="${r}" cy="${r}" r="${r}"/></clipPath><circle class="h-glass" cx="${r}" cy="${r}" r="${r}"/><path class="h-bar" d="M${r} 0V${h}M0 ${r}H${wd}"/><g class="h-in" clip-path="url(#h-round)">${THINGS[id]}</g><circle class="h-frame" cx="${r}" cy="${r}" r="${r}"/></g>`;
    }
    const on = lit.includes(id);
    return `<g transform="translate(${x} ${y})" class="h-win h-${id}${on ? ' is-lit' : ''}"><rect class="h-glass" width="${wd}" height="${h}"/><path class="h-bar" d="M${wd / 2} 0V${h}M0 ${h / 2}H${wd}"/><svg class="h-in" width="${wd}" height="${h}">${THINGS[id]}</svg><rect class="h-frame" width="${wd}" height="${h}"/></g>`;
  }).join('');
  return `<svg class="house-drawing" viewBox="0 0 393 480" aria-hidden="true"><path class="h-dark" d="M282 26h38v90h-38z"/><path class="h-wall" d="M38 146L196 14L355 146V480H38Z"/><path class="h-line" d="M14 160L196.500 14L379 160"/>${panes}
    <g transform="translate(160 326)" class="h-door${door ? ' is-lit' : ''}"><path class="h-post" d="M0 154V36.500A36.500 36.500 0 0 1 73 36.500V154Z"/><path class="h-leaf" d="M9 154V37A27.500 27.500 0 0 1 64 37V154Z"/><circle class="h-knob" cx="54" cy="96" r="5"/></g></svg>`;
}

// ---------- what is happening ----------
const ago = (ts) => Date.now() - new Date(String(ts).replace(' ', 'T') + (/Z|[+-]\d\d:?\d\d$/.test(ts) ? '' : 'Z')).getTime();
const HOUR = 3600e3;
// one room failing to answer never darkens the others
const ask = (path) => api(path).catch(() => null);
export function read({ wall, chat, memo, rata, nights }) {
  const lit = [];
  if (memo?.slots?.some((s) => s.status === 'open')) lit.push('memo');
  const open = nights.some((n) => n?.status === 'open'), register = nights.some((n) => n?.status === 'registration');
  if (open || register) lit.push('outfit');
  if (rata?.current && ago(rata.current.revealed_at) < 6 * HOUR) lit.push('rata');   // a new one comes every 3 hours
  if (chat?.messages?.some((m) => ago(m.created_at) < 2 * HOUR)) lit.push('chat');
  if (wall?.posts?.some((p) => ago(p.created_at) < 24 * HOUR)) lit.push('plaza');
  // the most pressing one is said in words: something with a clock on it first
  return { lit, say: lit[0] === 'outfit' ? (open ? 'vote' : 'register') : lit[0] || 'none' };
}

// ---------- the house in the page ----------
export function makeHouse({ plaza, memo, enter, leave }) {
  const app = document.getElementById('app'), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const rooms = Object.keys(WINDOWS).sort((a, b) => ['plaza', 'chat', 'memo', 'rata', 'outfit'].indexOf(a) - ['plaza', 'chat', 'memo', 'rata', 'outfit'].indexOf(b)).filter((id) => (id !== 'memo' || memo) && (id !== 'plaza' || plaza));
  const say = el('p', 'house-say'); say.setAttribute('role', 'status'); const count = el('b'), line = el('span'); say.append(count, line);
  const nav = el('nav', 'house'), picture = el('div', 'house-picture'); nav.append(picture);
  const buttons = Object.fromEntries(rooms.map((id) => { const b = el('button', 'window'), [x, y, wd, h] = WINDOWS[id]; b.type = 'button'; b.dataset.window = id; b.append(el('span', 'window-name'));
    b.style.cssText = `left:${x / 3.93}%;top:${y / 4.8}%;width:${wd / 3.93}%;height:${(h + (id === 'memo' ? 34 : 40)) / 4.8}%`; b.addEventListener('click', () => enter(id)); nav.append(b); return [id, b]; }));
  const ground = el('div', 'house-ground');
  const back = el('button', 'to-house'); back.type = 'button'; const mark = el('span'); mark.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12L12 4l9 8M6 10v10h12V10"/></svg>'; const backWord = el('span'); back.append(mark, backWord);
  const name = el('h1', 'room-name'); name.tabIndex = -1;
  const inRoom = el('div', 'room-thing'); inRoom.setAttribute('aria-hidden', 'true');
  const bar = app.querySelector('.topbar'); bar.prepend(back); bar.after(say, nav, ground, name, inRoom);
  let state = { lit: [], say: 'none' }, room = null, pushed = false, timer = null, last = null;
  function words() {
    const t = w(); nav.setAttribute('aria-label', t.nav); backWord.textContent = t.home; name.textContent = room ? t.rooms[room] : '';
    count.textContent = t.count[state.lit.length === rooms.length ? 5 : state.lit.length]; line.textContent = t[state.say];
    for (const id of rooms) { buttons[id].firstChild.textContent = t.rooms[id]; buttons[id].setAttribute('aria-label', `${t.rooms[id]}, ${state.lit.includes(id) ? t.lit : t.dark}`); buttons[id].classList.toggle('is-lit', state.lit.includes(id)); }
  }
  async function look() {
    const [wall, chat, slots, rata, ...nights] = await Promise.all([plaza ? ask('/plaza-posts') : null, ask('/chat/messages'), memo ? ask('/memo/today') : null, ask('/consequences/current'), ...['furnished', 'swamp'].map((n) => ask('/votes/status?night=' + n))]);
    if (![wall, chat, slots, rata, ...nights].some(Boolean)) return;   // no connection: the house stays as it was
    const next = read({ wall, chat, memo: slots, rata, nights });
    if (picture.firstChild && next.lit.join() === state.lit.join() && next.say === state.say) return;
    state = next; picture.innerHTML = drawing(state.lit, { memo }); words();
  }
  const watch = (on) => { clearInterval(timer); timer = on ? setInterval(() => { if (!document.hidden) look(); }, 15000) : null; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !room) look(); });
  function home() {
    room = null; root.dataset.room = 'home'; window.scrollTo(0, 0); leave(); words(); look(); watch(true);
    if (last) buttons[last]?.focus({ preventScroll: true });
  }
  // the phone's own "back" goes out of the room, not out of the app
  window.addEventListener('popstate', () => { pushed = false; if (room) home(); });
  back.addEventListener('click', () => { if (pushed) history.back(); else home(); });
  picture.innerHTML = drawing([], { memo }); words();
  return {
    words, home,
    entered(id) {
      const first = !room; room = last = id; root.dataset.room = id; inRoom.innerHTML = thing(id); watch(false); words(); window.scrollTo(0, 0);
      if (first && !pushed) { history.pushState({ room: id }, ''); pushed = true; }
      name.focus({ preventScroll: true });
    },
  };
}

// ---------- the front door: the sign-in stands in front of the same house, asleep, with the door lit ----------
if (NEXT && document.getElementById('login')) {
  const cover = document.querySelector('#login .cover'), house = document.createElement('div'), ground = document.createElement('div');
  house.className = 'door-house'; house.innerHTML = drawing([], { door: true }).replace(/h-round/g, 'h-round-door'); ground.className = 'door-ground';
  cover.querySelector('.greeting').after(house); house.after(ground);
  while (ground.nextSibling) ground.append(ground.nextSibling);
}
