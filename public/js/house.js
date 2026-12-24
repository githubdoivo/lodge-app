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
const head = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-24" r="14"/><path d="M-26 24Q-26 -7 0 -7T26 24Z"/></g>`;
// who is at the window when it is lit
const INSIDE = {
  plaza: '<path d="M20 22h34v44H20z" transform="rotate(-6 37 44)"/><path d="M66 26h36v30H66z" transform="rotate(5 84 41)"/><path d="M50 64h28v24H50z" transform="rotate(-3 64 76)"/>',
  chat: head(38, 78, 1.1) + head(84, 78, 1.1),
  memo: `${head(34, 60, 0.95)}<path d="M40 34h22v16H40z"/>`,
  rata: '<path d="M10 82Q8 50 40 50Q58 50 72 66L84 78Q80 84 70 84H18Q10 84 10 82Z"/><circle cx="58" cy="50" r="9"/><path d="M14 82Q0 60 12 40Q20 28 12 16" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  outfit: `${head(46, 76, 1.15)}<path d="M29 34V12l10 9 7-13 7 13 10-9v22z"/>`,
};
function drawing(lit = [], { door = false, memo = true } = {}) {
  const panes = Object.entries(WINDOWS).map(([id, [x, y, wd, h]]) => {
    if (id === 'memo') {
      const on = memo && lit.includes(id), r = wd / 2;
      return `<g transform="translate(${x} ${y})" class="h-win h-${id}${on ? ' is-lit' : ''}"><clipPath id="h-round"><circle cx="${r}" cy="${r}" r="${r}"/></clipPath><circle class="h-glass" cx="${r}" cy="${r}" r="${r}"/><path class="h-bar" d="M${r} 0V${h}M0 ${r}H${wd}"/><g class="h-in" clip-path="url(#h-round)">${on ? INSIDE[id] : ''}</g><circle class="h-frame" cx="${r}" cy="${r}" r="${r}"/></g>`;
    }
    const on = lit.includes(id);
    return `<g transform="translate(${x} ${y})" class="h-win h-${id}${on ? ' is-lit' : ''}"><rect class="h-glass" width="${wd}" height="${h}"/><path class="h-bar" d="M${wd / 2} 0V${h}M0 ${h / 2}H${wd}"/><svg class="h-in" width="${wd}" height="${h}">${on ? INSIDE[id] : ''}</svg><rect class="h-frame" width="${wd}" height="${h}"/></g>`;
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
  const bar = app.querySelector('.topbar'); bar.prepend(back); bar.after(say, nav, ground, name);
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
      const first = !room; room = last = id; root.dataset.room = id; watch(false); words(); window.scrollTo(0, 0);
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
