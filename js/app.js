(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Menu */
  const header = $('.header'), nav = $('#navbar'), menu = $('#menu-btn');
  const setMenu = open => {
    nav.classList.toggle('active', open);
    menu.setAttribute('aria-expanded', open);
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('active')));
  nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  document.addEventListener('click', e => header.contains(e.target) || setMenu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('active')) { setMenu(false); menu.focus(); }
  });

  /* Scroll: progress line, compact header, active link, photo drift */
  const links = $$('a', nav), parts = links.map(a => $(a.getAttribute('href')));
  const photo = $('.photo'), float = $('.float'), contact = $('#contact');
  let queued = false;
  const onScroll = () => {
    queued = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    header.style.setProperty('--p', max > 0 ? Math.min(1, y / max) : 0);
    header.classList.toggle('active', y > 30);
    float.classList.toggle('show', y > 500 && contact.getBoundingClientRect().top > innerHeight * .7);
    let now = -1;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) now = i; });
    if (max > 0 && y >= max - 4) now = parts.length - 1;
    links.forEach((a, i) => a.classList.toggle('on', i === now));
    if (!calm) {
      const r = photo.getBoundingClientRect();
      const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      photo.style.setProperty('--shift', Math.max(-1, Math.min(1, t)) * -4.5 + '%');
    }
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* Reveal */
  const reveal = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    reveal.unobserve(e.target);
  }), { threshold: .12 });
  $$('[data-reveal]').forEach(el => {
    const row = [...el.parentNode.children].filter(c => c.matches('[data-reveal]'));
    el.style.setProperty('--d', (row.indexOf(el) % 3) * .1 + 's');
    reveal.observe(el);
  });
  reveal.observe($('.doctor'));

  /* Hero: brush again on hover or tap */
  const art = $('.art');
  art.addEventListener('pointerenter', () => art.classList.contains('ready') && art.classList.add('rub'));
  $('.brush').addEventListener('animationend', e => {
    if (e.animationName === 'scrub') art.classList.add('ready');
    if (e.animationName === 'rub') art.classList.remove('rub');
  });

  /* Brush the tooth */
  {
    const stage = $('.stage'), cv = $('canvas', stage), cx = cv.getContext('2d', { willReadFrequently: true });
    const tooth = new Path2D($('#tooth-path').getAttribute('d'));
    const msg = $('#polish-msg'), btn = $('#polish-btn'), meter = $('.meter'), burst = $('.burst');
    const start = msg.textContent;
    let total = 1, last = null, done = false, auto = 0, n = 0;

    const count = () => {
      const d = cx.getImageData(0, 0, cv.width, cv.height).data;
      let k = 0;
      for (let y = 0; y < cv.height; y += 16) for (let x = 0; x < cv.width; x += 16) if (d[(y * cv.width + x) * 4 + 3] > 90) k++;
      return k;
    };
    const place = (x, y) => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--bx', x / 400 * r.width - r.width * .08 + 'px');
      stage.style.setProperty('--by', y / 460 * r.height - r.height * .03 + 'px');
    };
    const reset = () => {
      cancelAnimationFrame(auto);
      done = false; last = null;
      cx.setTransform(2, 0, 0, 2, 0, 0);
      cx.globalCompositeOperation = 'source-over';
      cx.clearRect(0, 0, 400, 460);
      cx.save(); cx.clip(tooth);
      cx.fillStyle = '#f0d897'; cx.fillRect(0, 0, 400, 460);
      [[90, 120, 62], [300, 110, 70], [200, 210, 80], [110, 300, 46], [300, 300, 50], [120, 400, 34], [285, 400, 34]].forEach(([x, y, r], i) => {
        const g = cx.createRadialGradient(x, y, 0, x, y, r * 1.5);
        g.addColorStop(0, i % 2 ? 'rgba(196,150,58,.75)' : 'rgba(180,130,44,.8)');
        g.addColorStop(1, 'rgba(196,150,58,0)');
        cx.fillStyle = g; cx.fillRect(0, 0, 400, 460);
      });
      cx.restore();
      total = count() || 1;
      meter.style.setProperty('--clean', 0);
      stage.classList.remove('done'); burst.replaceChildren();
      msg.textContent = start; btn.textContent = 'Brush it for me';
      place(250, 330);
    };
    const finish = () => {
      done = true; last = null;
      cancelAnimationFrame(auto);
      cx.clearRect(0, 0, 400, 460);
      meter.style.setProperty('--clean', 1);
      stage.classList.add('done');
      msg.textContent = 'Spotless! Brush twice a day, and leave the hard-to-reach spots to us.';
      btn.textContent = 'Start again';
      if (!calm) [[18, 14], [84, 10], [50, 34], [10, 58], [90, 52], [30, 84], [72, 88]].forEach(([x, y], i) => {
        const s = document.createElement('i');
        s.style.cssText = `left:${x}%;top:${y}%;animation-delay:${i * .09}s`;
        burst.append(s);
      });
    };
    const measure = () => {
      const clean = 1 - count() / total;
      meter.style.setProperty('--clean', clean);
      if (clean > .93) finish();
    };
    const wipe = (x, y) => {
      place(x, y);
      if (done) return;
      cx.globalCompositeOperation = 'destination-out';
      cx.lineWidth = 74; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(...(last || [x, y])); cx.lineTo(x + .1, y); cx.stroke();
      last = [x, y];
      if (++n % 5 === 0) measure();
    };
    const at = e => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 460];
    };
    cv.addEventListener('pointerdown', e => { cancelAnimationFrame(auto); cv.setPointerCapture(e.pointerId); last = null; wipe(...at(e)); });
    cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') wipe(...at(e)); else place(...at(e)); });
    cv.addEventListener('pointerup', () => { last = null; if (!done) measure(); });
    btn.addEventListener('click', () => {
      if (done) return reset();
      cancelAnimationFrame(auto);
      if (calm) return finish();
      last = null;
      const t0 = performance.now();
      const step = t => {
        const p = Math.max(0, Math.min(1, (t - t0) / 2600));
        wipe(200 + Math.sin(p * Math.PI * 15) * 175, 50 + p * 385);
        if (done) return;
        if (p < 1) auto = requestAnimationFrame(step); else finish();
      };
      auto = requestAnimationFrame(step);
    });
    addEventListener('resize', () => { if (!last) place(250, 330); });
    reset();
  }

  /* Appointment form: opens WhatsApp with the message written */
  {
    const form = $('#book'), date = form.elements.date, note = $('#f-note');
    const d = new Date(), two = v => String(v).padStart(2, '0');
    date.min = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    const day = () => date.value ? new Date(date.value + 'T12:00') : null;
    const check = () => {
      const closed = [0, 6].includes(day()?.getDay());
      note.textContent = closed ? 'We are open Monday to Friday. Please pick another day.' : '';
      return !closed;
    };
    date.addEventListener('change', check);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!check()) return date.focus();
      const f = form.elements, lines = [
        'Hello Ayesha Dental Clinic, I would like to make an appointment.',
        'Name: ' + f.name.value.trim(),
        'Treatment: ' + f.service.value
      ];
      if (day()) lines.push('Preferred day: ' + day().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
      if (f.message.value.trim()) lines.push('Note: ' + f.message.value.trim());
      open('https://wa.me/923111579491?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }
})();
