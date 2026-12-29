import gsap from 'gsap';
import { make, still, minutes, clamp } from './util.js';
import { slug } from './drive.js';

// The video player. It grows out of the picture that was clicked, and every video has an address of its own: /w/<client-title>
export const nameOf = (v) => v.title || v.label || v.client || 'Untitled clip';
export function createPlayer({ el, onOpen, onClose }) {
  const $ = (s) => el.querySelector(s);
  const frame = $('#pFrame'), video = $('#pVideo'), drive = $('#pDrive'), status = $('#pStatus'), poster = $('#pPoster'), seek = $('#pSeek'), reel = $('#pReel'), big = $('#pBig');
  let list = [], at = 0, slow, dragging = false;
  const mode = (m) => { el.dataset.mode = m; }; // loading, ready, live, paused, drive, image

  function shape(r) { frame.style.setProperty('--ratio', r); frame.classList.toggle('wide', r > 1); }
  function show(i) {
    at = (i + list.length) % list.length;
    const v = list[at], title = nameOf(v), client = [v.client, v.label].find((x) => x && x !== title) ?? '';
    $('#pTitle').textContent = title; $('#pTitle').dir = 'auto';
    $('#pClient').textContent = client; $('#pGhost').textContent = v.client || v.label || '';
    $('#pOriginal').href = `https://drive.google.com/file/d/${v.id}/view`;
    $('#pShare').textContent = 'Share this video';
    status.textContent = ''; seek.value = 0; seek.style.setProperty('--p', 0); $('#pTime').textContent = v.dur ? `0:00 / ${minutes(v.dur)}` : '0:00';
    drive.hidden = true; drive.removeAttribute('src'); video.hidden = false;
    shape(v.ratio || 0.5625);
    poster.src = v.type === 'image' ? v.src : v.poster;
    [...reel.children].forEach((b, n) => b.setAttribute('aria-current', n === at));
    const now = reel.children[at]; if (now) reel.scrollTo({ left: now.offsetLeft - reel.clientWidth / 2 + now.offsetWidth / 2, behavior: 'smooth' });
    history.replaceState(null, '', `/w/${slug(v)}`);
    clearTimeout(slow);
    if (v.type === 'image') { video.pause(); video.removeAttribute('src'); video.load(); mode('image'); return; }
    mode('loading');
    video.src = v.src; video.muted = false; $('#pMute').textContent = 'Mute';
    play();
    slow = setTimeout(() => { if (el.dataset.mode === 'loading') status.textContent = 'Still loading. The connection looks slow.'; }, 9000);
  }
  const play = () => video.play().catch((e) => { if (e.name === 'NotAllowedError' && el.open) mode('ready'); });
  const toggle = () => (video.paused ? play() : video.pause());

  poster.addEventListener('load', () => { if (!list[at]?.ratio && poster.naturalWidth) shape(poster.naturalWidth / poster.naturalHeight); });
  video.addEventListener('playing', () => { clearTimeout(slow); status.textContent = ''; if (video.videoWidth) mode('live'); $('#pPlay').textContent = 'Pause'; });
  video.addEventListener('pause', () => { if (el.dataset.mode === 'live') mode('paused'); $('#pPlay').textContent = 'Play'; });
  video.addEventListener('waiting', () => { if (el.dataset.mode === 'live') el.classList.add('wait'); });
  for (const e of ['playing', 'canplay', 'emptied']) video.addEventListener(e, () => el.classList.remove('wait'));
  video.addEventListener('ended', () => show(at + 1));
  // a format this browser cannot play, or a copy that is missing: Drive's own player takes over
  const useDrive = () => {
    if (!video.getAttribute('src') || !el.open) return;
    clearTimeout(slow); video.pause(); video.hidden = true; mode('drive'); status.textContent = '';
    drive.allow = 'autoplay; fullscreen'; drive.src = `https://drive.google.com/file/d/${list[at].id}/preview`; drive.hidden = false;
  };
  video.addEventListener('error', useDrive);
  // iPhone footage (HEVC) plays as sound without a picture in some browsers
  video.addEventListener('loadeddata', () => { if (!video.videoWidth) useDrive(); else shape(video.videoWidth / video.videoHeight); });
  video.addEventListener('timeupdate', () => {
    if (dragging || !video.duration) return;
    const p = video.currentTime / video.duration; seek.value = p * 1000; seek.style.setProperty('--p', p);
    $('#pTime').textContent = `${minutes(video.currentTime)} / ${minutes(video.duration)}`;
  });
  seek.addEventListener('input', () => { dragging = true; seek.style.setProperty('--p', seek.value / 1000); if (video.duration) video.currentTime = (seek.value / 1000) * video.duration; });
  seek.addEventListener('change', () => { dragging = false; });
  $('#pPlay').onclick = toggle; big.onclick = toggle;
  $('#pMute').onclick = (e) => { video.muted = !video.muted; e.target.textContent = video.muted ? 'Unmute' : 'Mute'; };
  $('#pFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (frame.requestFullscreen) frame.requestFullscreen().catch(() => {}); else video.webkitEnterFullscreen?.(); };
  $('#pClose').onclick = () => el.close();
  el.addEventListener('click', (e) => { if (e.target === el) el.close(); });
  $('#pShare').onclick = async (e) => {
    const url = location.href, title = `${nameOf(list[at])}, Fares Elsbaey`, b = e.currentTarget;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch { b.textContent = url; }
  };
  el.addEventListener('keydown', (e) => {
    if (e.target === seek) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
  });
  // on touch the picture follows the finger, and lets go into the next or the previous video
  let x0 = null, dx = 0;
  frame.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; x0 = e.clientX; dx = 0; });
  addEventListener('pointermove', (e) => { if (x0 == null) return; dx = e.clientX - x0; gsap.set(frame, { x: dx * 0.8, rotation: clamp(dx / 60, -5, 5) }); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => {
    if (x0 == null) return; x0 = null;
    if (Math.abs(dx) > 70 && list.length > 1) { const to = Math.sign(dx); gsap.to(frame, { x: to * innerWidth, duration: 0.2, ease: 'power2.in', onComplete: () => { show(at - to); gsap.fromTo(frame, { x: -to * innerWidth }, { x: 0, rotation: 0, duration: 0.4, ease: 'expo.out' }); } }); } else gsap.to(frame, { x: 0, rotation: 0, duration: 0.4, ease: 'expo.out' });
  });
  video.addEventListener('click', () => { if (Math.abs(dx) < 8) toggle(); });
  el.addEventListener('close', () => {
    clearTimeout(slow); video.pause(); video.removeAttribute('src'); video.load(); drive.removeAttribute('src'); gsap.set(frame, { clearProps: 'transform' });
    history.replaceState(null, '', `/${location.search}`);
    onClose?.();
  });
  return {
    get open() { return el.open; },
    start(items, id, from) {
      list = items;
      reel.hidden = items.length < 2;
      reel.replaceChildren(...items.map((v, i) => { const b = make('button', { type: 'button', ariaLabel: `${v.client ? `${v.client}, ` : ''}${nameOf(v)}` }, still(v.poster)); b.onclick = () => show(i); return b; }));
      el.showModal(); onOpen?.();
      show(Math.max(0, items.findIndex((v) => v.id === id)));
      if (!from) return;
      const a = from.getBoundingClientRect(), b = frame.getBoundingClientRect();
      if (!a.width || !b.width) return;
      gsap.fromTo(frame, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, scale: Math.max(0.05, a.height / b.height) }, { x: 0, y: 0, scale: 1, duration: 0.75, ease: 'expo.out', clearProps: 'transform' });
      gsap.fromTo('.p-side > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, delay: 0.15, ease: 'power3.out', clearProps: 'transform,opacity' });
      gsap.fromTo('.p-ghost', { xPercent: 12, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' });
    },
  };
}
