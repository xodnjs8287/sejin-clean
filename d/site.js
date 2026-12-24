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

// "문의" tab: choose how to ask without leaving the page (old phones just follow the link)
(() => {
  const sheet = document.getElementById('sheet'), ask = document.getElementById('ask');
  if (!sheet || !sheet.showModal) return;
  ask.addEventListener('click', (e) => { e.preventDefault(); sheet.showModal(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a, button')) sheet.close(); });
})();

// short notice that goes away by itself
const toast = (() => {
  const el = document.createElement('p'); let t;
  el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el);
  return (msg) => { el.textContent = msg; el.classList.add('on'); clearTimeout(t); t = setTimeout(() => el.classList.remove('on'), 3000); };
})();
const copy = async (text, what) => {
  let ok = true;
  try { await navigator.clipboard.writeText(text); }
  catch { // in-app browsers (KakaoTalk and such) may refuse the new way
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    ok = document.execCommand('copy'); t.remove();
  }
  toast(ok ? what + ' 복사했습니다' : '복사하지 못했습니다. 글을 직접 선택해 복사해 주세요');
};
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy, '주소를')));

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

// forms: the quote request (type and count can arrive as ?type=&qty=) and the question post
document.querySelectorAll('form[data-send]').forEach((form) => {
const asked = new URLSearchParams(location.search);
for (const k of ['type', 'qty']) {
  const i = form.elements[k] && asked.has(k) ? [...form.elements[k].options].findIndex((o) => o.text.startsWith(asked.get(k))) : -1;
  if (i >= 0) form.elements[k].selectedIndex = i;
}
const status = form.querySelector('.status'), fields = [...form.elements].filter((el) => el.name);
const flag = (el, msg) => { if (at) go(+el.closest('.field').dataset.step); el.closest('.field').append(status); status.textContent = ''; void status.offsetWidth; status.textContent = msg; el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); el.focus(); };
const valid = (list) => {
  for (const el of list) {
    if (el.dataset.need && !el.value.trim()) { flag(el, el.dataset.need); return false; }
    if (el.type === 'tel' && !/^[0-9\-\s]{9,}$/.test(el.value.trim())) { flag(el, '연락받을 번호를 다시 확인해 주세요.\n예: 010-1234-5678'); return false; }
  }
  return true;
};

// phones: the quote form in three short steps (site.css shows them only on narrow screens)
const stepper = form.querySelector('.stepper'), names = ['기종과 대수', '지역과 요청 사항', '연락처'];
const narrow = matchMedia('(max-width: 640px)'), stepping = () => stepper && narrow.matches;
const ofStep = (n) => fields.filter((el) => +el.closest('.field').dataset.step === n);
let at = 0;
const go = (n, move) => {
  at = n; form.dataset.at = n; status.textContent = '';
  const title = stepper.querySelector('p');
  title.textContent = `${n} / 3  ${names[n - 1]}`;
  if (move) { form.scrollIntoView({ behavior: 'instant', block: 'start' }); title.focus({ preventScroll: true }); }
};
if (stepper) {
  go(asked.has('qty') ? 2 : 1); // type and count already picked on the first page
  form.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const d = +b.dataset.go;
    if (d < 0 || valid(ofStep(at))) go(at + d, true);
  }));
}

form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  fields.forEach((el) => el.classList.remove('bad'));
  if (stepping() && at < 3) { if (valid(ofStep(at))) go(at + 1, true); return; } // Enter moves on
  if (!valid(fields)) return;
  status.textContent = '';
  const kind = '[' + form.dataset.send + ']';
  const body = fields.map((el) => el.tagName === 'TEXTAREA' ? '\n' + el.value.trim() : el.labels[0].textContent + ': ' + el.value.trim()).join('\n');
  const sms = matchMedia('(pointer: coarse)').matches && !(ev.submitter && ev.submitter.value === 'mail'); // Enter on a computer means mail
  location.href = sms
    ? 'sms:01056999063?&body=' + encodeURIComponent(kind + '\n' + body)
    : 'mailto:sejin11137@naver.com?subject=' + encodeURIComponent(kind + ' ' + fields[0].value.trim()) + '&body=' + encodeURIComponent(body);
  const done = form.querySelector('.done');
  done.querySelectorAll('.app').forEach((x) => { x.textContent = sms ? '문자' : '메일'; });
  done.querySelector('.to').textContent = sms ? '010-5699-9063' : 'sejin11137@naver.com';
  done.querySelector('button').onclick = () => copy(kind + '\n' + body, '적은 내용을');
  done.hidden = false; done.classList.remove('in'); void done.offsetWidth; done.classList.add('in');
});

form.addEventListener('input', (e) => { form.querySelector('.done').hidden = true; // what it would copy is now out of date
  e.target.classList.remove('bad'); if (e.target.parentNode.contains(status)) status.textContent = ''; });
});

// text buttons open with a short form already typed in
document.querySelectorAll('a[href="sms:01056999063"]').forEach((a) => {
  a.href += '?&body=' + encodeURIComponent('[냉난방기 세척 문의]\n업체 이름: \n지역: \n기종: \n대수: \n(현장 사진을 같이 보내 주시면 견적이 빨라집니다)');
});
