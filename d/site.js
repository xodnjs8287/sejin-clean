const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a link into the middle of a page opens right there; gliding is only for moves within the page
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('smooth'), 300));

// phone menu
(() => {
  const btn = document.querySelector('.menu-btn'), menu = document.getElementById('m-menu');
  const set = (open) => { btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); menu.hidden = !open; };
  btn.addEventListener('click', () => set(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
})();

(() => {
  const bar = document.querySelector('.callbar'), hero = document.querySelector('.hero .actions');
  if (!bar || !hero || !('IntersectionObserver' in window)) { bar && bar.classList.add('show'); return; }
  new IntersectionObserver(([en]) => bar.classList.toggle('show', !en.isIntersecting && en.boundingClientRect.top < 0)).observe(hero);
})();

// split h2 into lines for the slide-up
document.querySelectorAll('h2.up').forEach((h) => {
  h.classList.add('lines');
  h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map((l, n) => `<span class="ln" style="--n:${n}"><span>${l}</span></span>`).join('');
});

// before/after: starts as a rounded card, opens to full width as it scrolls up
(() => {
  const ba = document.getElementById('ba'); if (!ba) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    const gutter = vw <= 640 ? 20 : 24;
    const startX = Math.max(gutter, (vw - 1224) / 2);
    const r = ba.getBoundingClientRect();
    // 0 at the top of the page, 1 once the card has scrolled up to just under the header
    const startTop = r.top + scrollY, travel = Math.max(200, startTop - 80);
    let p = calm ? 0 : Math.min(1, Math.max(0, scrollY / travel));
    p = 1 - Math.pow(1 - p, 3);
    const key = p.toFixed(3); if (key === ba._last) return; ba._last = key;
    ba.style.setProperty('--ix', (startX * (1 - p)).toFixed(1) + 'px');
    ba.style.setProperty('--iy', (r.height * 0.04 * (1 - p)).toFixed(1) + 'px');
    ba.style.setProperty('--ir', ((vw <= 640 ? 28 : 40) * (1 - p)).toFixed(1) + 'px');
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); update();
})();

(() => {
  const els = document.querySelectorAll('.up');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('on')); return; }
  const io = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach((e) => io.observe(e));
})();

(() => {
  const ba = document.getElementById('ba'); if (!ba) return;
  const handle = ba.querySelector('.ba-handle');
  const track = ba.querySelector('.ba-track'), win = ba.querySelector('.ba-win'), after = ba.querySelector('.ba-after');
  let dragging = false, cur = 50, want = 50, frame = 0, rect = null;
  const paint = () => {
    frame = 0; cur = want;
    const t = 'translate3d(' + cur.toFixed(2) + '%,0,0)';
    track.style.transform = t; win.style.transform = t;
    after.style.transform = 'translate3d(' + (-cur).toFixed(2) + '%,0,0)';
    handle.setAttribute('aria-valuenow', Math.round(Math.min(100, Math.max(0, cur))));
  };
  const set = (v) => { want = v; if (!frame) frame = requestAnimationFrame(paint); };
  const band = (over) => (1 - 1 / (over * 0.55 / 100 + 1)) * 100 * 0.12;
  const fromEvent = (e) => {
    const raw = ((e.clientX - rect.left) / rect.width) * 100;
    if (raw < 0) return -band(-raw);
    if (raw > 100) return 100 + band(raw - 100);
    return raw;
  };
  ba.addEventListener('pointerdown', (e) => { dragging = true; rect = ba.getBoundingClientRect(); ba.classList.remove('settle'); ba.classList.add('drag'); ba.setPointerCapture(e.pointerId); set(fromEvent(e)); });
  ba.addEventListener('pointermove', (e) => { if (dragging) set(fromEvent(e)); });
  const end = () => {
    if (!dragging) return; dragging = false; ba.classList.remove('drag');
    if (want < 0 || want > 100) { ba.classList.add('settle'); set(Math.min(100, Math.max(0, want))); }
  };
  ba.addEventListener('pointerup', end); ba.addEventListener('pointercancel', end);
  // once, when the slider is first in view: swing the handle so it reads as draggable
  let touched = false;
  ba.addEventListener('pointerdown', () => { touched = true; }, { capture: true });
  handle.addEventListener('keydown', () => { touched = true; }, { capture: true });
  if (!calm && 'IntersectionObserver' in window) {
    const hint = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return; hint.disconnect();
      setTimeout(() => {
        if (touched) return;
        const keys = [[0, 50], [550, 36], [1150, 62], [1650, 50]];
        const t0 = performance.now();
        const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
        const step = (now) => {
          if (touched) return;
          const t = now - t0; let i = 1; while (i < keys.length - 1 && t > keys[i][0]) i++;
          const [ta, va] = keys[i - 1], [tb, vb] = keys[i];
          const k = Math.min(1, Math.max(0, (t - ta) / (tb - ta)));
          set(va + (vb - va) * ease(k));
          if (t < keys[keys.length - 1][0]) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 500);
    }, { threshold: 0.6 });
    hint.observe(ba);
  }
  handle.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { ba.classList.add('settle'); set(Math.max(0, want - step)); e.preventDefault(); }
    if (e.key === 'ArrowRight') { ba.classList.add('settle'); set(Math.min(100, want + step)); e.preventDefault(); }
  });
})();

// header hairline appears once the page has scrolled
(() => {
  const nav = document.querySelector('.nav'); let on = null;
  const f = () => { const v = scrollY > 8; if (v !== on) { nav.classList.toggle('scrolled', v); on = v; } };
  addEventListener('scroll', f, { passive: true }); f();
})();

// case strip: arrows move one card and switch off at each end
(() => {
  const strip = document.querySelector('.gal-strip'); if (!strip) return;
  const [prev, next] = document.querySelectorAll('.gal-nav button');
  const sync = () => { prev.disabled = strip.scrollLeft < 8; next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8; };
  [prev, next].forEach((b) => b.addEventListener('click', () =>
    strip.scrollBy({ left: b.dataset.dir * (strip.querySelector('.card').offsetWidth + 16), behavior: calm ? 'auto' : 'smooth' })));
  strip.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();
})();

// quote form: type and count can arrive in the address (?type=&qty=) from the other pages
(() => {
const form = document.getElementById('quote'); if (!form) return;
const asked = new URLSearchParams(location.search);
for (const k of ['type', 'qty']) {
  const i = asked.has(k) ? [...form.elements[k].options].findIndex((o) => o.text.startsWith(asked.get(k))) : -1;
  if (i >= 0) form.elements[k].selectedIndex = i;
}
const status = form.querySelector('.status');
form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const need = [['org', '기관이나 업체 이름을 적어 주세요.'], ['name', '담당자 성함을 적어 주세요.'], ['area', '현장 지역을 적어 주세요.\n예: 경남 김해시']];
  const flag = (el, msg) => { el.closest('.field').append(status); status.textContent = ''; void status.offsetWidth; status.textContent = msg; el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); el.focus(); };
  form.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
  for (const [k, msg] of need) { const el = form.elements[k]; if (!el.value.trim()) { flag(el, msg); return; } }
  const tel = form.elements.tel;
  if (!/^[0-9\-\s]{9,}$/.test(tel.value.trim())) { flag(tel, '연락받을 번호를 다시 확인해 주세요.\n예: 010-1234-5678'); return; }
  status.textContent = '';
  const v = (k) => (form.elements[k].value || '').trim();
  const body = ['기관, 업체명: ' + v('org'), '담당자: ' + v('name'), '연락처: ' + v('tel'), '현장 지역: ' + v('area'), '주요 기종: ' + v('type'), '대략 대수: ' + v('qty'), '', v('msg')].join('\n');
  const sms = matchMedia('(pointer: coarse)').matches && !(ev.submitter && ev.submitter.value === 'mail'); // Enter on a computer means mail
  location.href = sms
    ? 'sms:01056999063?&body=' + encodeURIComponent('[견적 요청]\n' + body)
    : 'mailto:sejin11137@naver.com?subject=' + encodeURIComponent('[견적 요청] ' + v('org')) + '&body=' + encodeURIComponent(body);
  const done = form.querySelector('.done');
  done.querySelectorAll('.app').forEach((x) => { x.textContent = sms ? '문자' : '메일'; });
  done.hidden = false; done.classList.remove('in'); void done.offsetWidth; done.classList.add('in');
});

form.addEventListener('input', (e) => { e.target.classList.remove('bad'); if (e.target.parentNode.contains(status)) status.textContent = ''; });
})();
