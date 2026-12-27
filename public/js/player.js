// The video player, drawn by us like the rest of the house (Ivo, 27 Dec 2026): tap the picture to play or stop, drag the bar to move,
// one button for the whole screen. One listener for the whole page, because the lists it lives in are rebuilt all the time.
import { t } from './i18n.js';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg>';
const FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg>';
/** src must already be safe for an attribute, as both callers build it from ids. */
export const playerHtml = (src, cls, preload = 'metadata') => `<div class="own-video"><video class="${cls}" playsinline preload="${preload}" src="${src}"></video>
  <button type="button" class="ov-tap" aria-label="${t('video_play')}">${PLAY}</button>
  <input type="range" class="ov-bar" min="0" max="1000" value="0" aria-label="${t('video_place')}" disabled />
  <button type="button" class="ov-full" aria-label="${t('video_full')}">${FULL}</button></div>`;
const parts = (el) => { const box = el.closest?.('.own-video'); return box && { box, video: box.querySelector('video'), tap: box.querySelector('.ov-tap'), bar: box.querySelector('.ov-bar') }; };
document.addEventListener('click', (e) => {
  const p = parts(e.target); if (!p) return;
  if (e.target.closest('.ov-tap')) { if (p.video.paused) p.video.play().catch(() => {}); else p.video.pause(); }
  else if (e.target.closest('.ov-full')) { if (document.fullscreenElement) document.exitFullscreen(); else if (p.box.requestFullscreen) p.box.requestFullscreen().catch(() => {}); else p.video.webkitEnterFullscreen?.(); }
});
document.addEventListener('input', (e) => { if (!e.target.classList?.contains('ov-bar')) return; const { video, bar } = parts(e.target); if (video.duration) video.currentTime = (bar.value / 1000) * video.duration; });
// a video's own events do not travel up the page, but they are seen on the way down
for (const name of ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata']) document.addEventListener(name, (e) => {
  const p = parts(e.target); if (!p) return;
  const on = !p.video.paused && !p.video.ended; p.box.classList.toggle('is-playing', on); p.tap.setAttribute('aria-label', t(on ? 'video_pause' : 'video_play'));
  p.bar.disabled = !Number.isFinite(p.video.duration); if (p.video.duration) p.bar.value = Math.round((p.video.currentTime / p.video.duration) * 1000);
}, true);
