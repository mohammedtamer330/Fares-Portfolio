import gsap from 'gsap';

// The video player. It grows out of the picture that was clicked, and has a link of its own: #v=<Drive id>
export function createPlayer({ el, onOpen, onClose }) {
  const $ = (s) => el.querySelector(s);
  const frame = $('#pFrame'), video = $('#pVideo'), drive = $('#pDrive'), status = $('#pStatus');
  let list = [], at = 0;

  function show(i) {
    at = (i + list.length) % list.length;
    const v = list[at];
    // clips straight off a camera have no name of their own, so the section they belong to stands in
    const named = v.title && v.title !== 'Untitled clip', title = named ? v.title : v.label || v.client || 'Untitled clip';
    $('#pTitle').textContent = title;
    $('#pClient').textContent = [v.client || v.label].find((x) => x && x !== title) || '';
    $('#pCount').textContent = `${at + 1} of ${list.length}`;
    $('#pOriginal').href = `https://drive.google.com/file/d/${v.id}/view`;
    $('#pCopy').textContent = 'Copy link';
    status.textContent = '';
    drive.hidden = true; drive.removeAttribute('src'); video.hidden = false;
    frame.style.setProperty('--ratio', v.ratio || 0.5625);
    frame.classList.toggle('wide', (v.ratio || 0.5625) > 1);
    video.poster = v.poster; video.src = v.src; video.muted = false;
    video.play().catch(() => { status.textContent = 'Press play to start.'; });
    history.replaceState(null, '', `#v=${v.id}`);
  }
  video.addEventListener('playing', () => { status.textContent = ''; frame.classList.remove('wait'); if (video.videoWidth) { frame.style.setProperty('--ratio', video.videoWidth / video.videoHeight); frame.classList.toggle('wide', video.videoWidth > video.videoHeight); } });
  video.addEventListener('waiting', () => frame.classList.add('wait'));
  // a format this browser cannot play, or a copy that is missing: Drive's own player takes over
  const useDrive = () => {
    if (!video.getAttribute('src') || !el.open) return;
    video.pause();
    video.hidden = true; frame.classList.remove('wait');
    drive.allow = 'autoplay; fullscreen'; drive.src = `https://drive.google.com/file/d/${list[at].id}/preview`; drive.hidden = false;
  };
  video.addEventListener('error', useDrive);
  // iPhone footage (HEVC) plays as sound without a picture in some browsers
  video.addEventListener('loadeddata', () => { if (!video.videoWidth) useDrive(); });
  $('#pPrev').onclick = () => show(at - 1);
  $('#pNext').onclick = () => show(at + 1);
  $('#pClose').onclick = () => el.close();
  el.addEventListener('click', (e) => { if (e.target === el) el.close(); });
  $('#pCopy').onclick = async (e) => {
    const link = location.href;
    try { await navigator.clipboard.writeText(link); e.target.textContent = 'Copied'; } catch { e.target.textContent = link; }
  };
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' && e.target !== video) { e.preventDefault(); show(at + 1); }
    if (e.key === 'ArrowLeft' && e.target !== video) { e.preventDefault(); show(at - 1); }
  });
  let x0 = null;
  frame.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  frame.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - (x0 ?? 0); if (x0 != null && Math.abs(dx) > 70) show(at - Math.sign(dx)); x0 = null; }, { passive: true });
  el.addEventListener('close', () => {
    video.pause(); video.removeAttribute('src'); video.load(); drive.removeAttribute('src');
    history.replaceState(null, '', location.pathname + location.search);
    onClose?.();
  });
  return {
    get open() { return el.open; },
    start(items, id, from) {
      list = items;
      el.showModal(); onOpen?.();
      show(Math.max(0, items.findIndex((v) => v.id === id)));
      if (!from) return;
      const a = from.getBoundingClientRect(), b = frame.getBoundingClientRect();
      if (!a.width || !b.width) return;
      gsap.fromTo(frame, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, scale: Math.max(0.05, a.height / b.height) }, { x: 0, y: 0, scale: 1, duration: 0.75, ease: 'expo.out', clearProps: 'transform' });
      gsap.fromTo('.p-side > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, delay: 0.15, ease: 'power3.out', clearProps: 'transform,opacity' });
    },
  };
}
