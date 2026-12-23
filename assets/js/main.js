/**
 * Coqui Salón — Scroll Animations, WhatsApp Booking, Lightbox and Cookie Management
 */
(() => {
  'use strict';

  const SALON_WHATSAPP = '59898589767';
  const CONSENT_KEY = 'coqui_cookie_consent';
  const MAP_EMBED_URL =
    'https://maps.google.com/maps?q=Jaime+Zud%C3%A1%C3%B1ez+2605,+11300+Montevideo,+Uruguay&t=&z=16&ie=UTF8&iwloc=&output=embed';

  // 1. Dynamic year
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 2. Header scroll
  const header = document.getElementById('site-header');
  const onScrollHeader = () => {
    if (!header || header.classList.contains('legal-fixed')) return;
    header.classList.toggle('scrolled', window.scrollY > 24);
  };
  if (header && !document.querySelector('.legal-page')) {
    window.addEventListener('scroll', onScrollHeader, { passive: true });
    onScrollHeader();
  }

  // 3. Mobile menu
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const closeMenu = () => {
    if (!navToggle || !navMenu) return;
    navMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
    navMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('scroll', () => {
      if (navMenu.classList.contains('is-open')) closeMenu();
    }, { passive: true });
  }

  // 4. Scroll animations
  const revealItems = document.querySelectorAll('.reveal');
  if (revealItems.length > 0) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach((el) => el.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const delay = Number(entry.target.dataset.delay || 0);
            window.setTimeout(() => entry.target.classList.add('is-visible'), delay);
            obs.unobserve(entry.target);
          });
        },
        { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
      );
      revealItems.forEach((el) => observer.observe(el));
    }
  }

  // 5. Servicio preseleccionado desde las tarjetas
  const form = document.getElementById('booking-form');
  function selectService(value) {
    if (!form || !value) return;
    const radio = [...form.querySelectorAll('input[name="service"]')].find((r) => r.value === value);
    if (radio) radio.checked = true;
  }
  document.querySelectorAll('.service-link[data-service]').forEach((link) => {
    link.addEventListener('click', () => selectService(link.dataset.service));
  });

  // 6. Formulario por pasos (una pregunta a la vez) que arma el mensaje de WhatsApp
  const feedbackEl = document.getElementById('form-feedback');
  if (form) {
    const steps = [...form.querySelectorAll('.form-step')];
    const nextBtn = document.getElementById('form-next');
    const backBtn = document.getElementById('form-back');
    const submitBtn = document.getElementById('form-submit');
    const progress = document.getElementById('form-progress');
    const progressText = document.getElementById('form-progress-text');
    const progressFill = document.getElementById('form-progress-fill');
    const summaryEl = document.getElementById('form-summary');
    const nameInput = document.getElementById('client-name');
    const dateInput = document.getElementById('client-date');
    const notesInput = document.getElementById('client-notes');
    const consentInput = document.getElementById('client-consent');
    const last = steps.length - 1;
    let current = 0;

    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const limit = new Date(); limit.setDate(limit.getDate() + 120);
    dateInput.min = iso(tomorrow);
    dateInput.max = iso(limit);
    const parseDate = (v) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
    const longDate = (v) => parseDate(v).toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' });
    const checked = (name) => { const r = form.querySelector(`input[name="${name}"]:checked`); return r ? r.value : ''; };
    const say = (msg) => { if (feedbackEl) feedbackEl.textContent = msg; };

    function validate(i) {
      if (i === 0 && nameInput.value.trim().length < 2) return { msg: 'Escribí tu nombre para preparar la consulta.', field: nameInput };
      if (i === 1 && !checked('service')) return { msg: 'Elegí un servicio para continuar.', field: form.querySelector('input[name="service"]') };
      if (i === 2) {
        const v = dateInput.value;
        if (!v || Number.isNaN(parseDate(v).getTime())) return { msg: 'Elegí un día para tu consulta.', field: dateInput };
        if (v < dateInput.min) return { msg: 'Elegí una fecha desde mañana en adelante.', field: dateInput };
        if (parseDate(v).getDay() < 2) return { msg: 'Atendemos de martes a sábado. Elegí otro día.', field: dateInput };
      }
      if (i === 3 && !checked('time')) return { msg: 'Elegí una franja horaria.', field: form.querySelector('input[name="time"]') };
      if (i === 4 && !consentInput.checked) return { msg: 'Debés aceptar los Términos y Condiciones y la Política de Privacidad.', field: consentInput };
      return null;
    }

    function fillSummary() {
      summaryEl.textContent = '';
      [['Nombre', nameInput.value.trim()], ['Servicio', checked('service')], ['Día', longDate(dateInput.value)], ['Franja', checked('time')]].forEach(([k, v]) => {
        const li = document.createElement('li');
        const b = document.createElement('strong'); b.textContent = `${k}: `;
        li.append(b, document.createTextNode(v));
        summaryEl.append(li);
      });
    }

    function show(n, dir) {
      steps.forEach((s, k) => {
        s.classList.toggle('is-active', k === n);
        s.classList.remove('enter-next', 'enter-prev');
        if (k === n && dir) { void s.offsetWidth; s.classList.add(dir > 0 ? 'enter-next' : 'enter-prev'); }
      });
      current = n;
      if (n === last) fillSummary();
      progressText.textContent = `Paso ${n + 1} de ${steps.length}`;
      progressFill.style.width = `${((n + 1) / steps.length) * 100}%`;
      backBtn.hidden = n === 0;
      nextBtn.hidden = n === last;
      submitBtn.hidden = n !== last;
      if (dir) {
        const f = steps[n].querySelector('input:checked, input:not([type="radio"]), textarea, input[type="radio"]');
        if (f) f.focus({ preventScroll: true });
      }
    }

    function next() {
      const problem = validate(current);
      if (problem) { say(problem.msg); problem.field.focus(); return; }
      say('');
      if (current < last) show(current + 1, 1);
    }

    form.classList.add('is-stepper');
    progress.hidden = false;
    show(0, 0);

    nextBtn.addEventListener('click', next);
    backBtn.addEventListener('click', () => { say(''); if (current > 0) show(current - 1, -1); });
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && current < last) { e.preventDefault(); next(); }
    });
    // En las opciones grandes, tocar avanza solo (con teclado se usa "Siguiente")
    form.addEventListener('click', (e) => {
      if (e.target.matches('input[type="radio"]') && e.detail > 0 && (current === 1 || current === 3)) setTimeout(next, 220);
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      for (let i = 0; i <= last; i += 1) {
        const problem = validate(i);
        if (problem) { show(i, -1); say(problem.msg); problem.field.focus(); return; }
      }
      say('');
      const notes = notesInput.value.trim();
      const message =
        `Hola Coqui Salón! Mi nombre es ${nameInput.value.trim()}. ` +
        `Quisiera consultar disponibilidad para *${checked('service')}* ` +
        `el *${longDate(dateInput.value)}* en la franja de *${checked('time')}*.` +
        (notes ? ` Comentario: ${notes}.` : '') + ' Muchas gracias!';
      window.open(`https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    });
  }

  // 7. Gallery lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxCloseBtn = document.getElementById('lightbox-close');

  const closeLightbox = () => {
    if (!lightbox || !lightboxImg) return;
    lightbox.hidden = true;
    lightboxImg.src = '';
    lightboxImg.alt = '';
    document.body.style.overflow = '';
  };

  document.querySelectorAll('.gallery-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const img = btn.querySelector('img');
      if (!img || !lightbox || !lightboxImg || !lightboxCaption) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = btn.dataset.lightboxTitle || img.alt;
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      lightboxCloseBtn?.focus();
    });
  });

  lightbox?.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-lightbox-close')) closeLightbox();
  });
  lightboxCloseBtn?.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox();
  });

  // 8. Cookie management and conditional Google Maps loading
  const mapContainer = document.getElementById('map-container');
  const loadMapBtn = document.getElementById('load-map-btn');
  const cookieBanner = document.getElementById('cookie-banner');
  const cookieModal = document.getElementById('cookie-modal');
  const mapsToggle = document.getElementById('toggle-maps-cookies');

  const renderGoogleMap = () => {
    if (!mapContainer || mapContainer.querySelector('iframe')) return;
    const iframe = document.createElement('iframe');
    iframe.title = 'Mapa de ubicación de Coqui Salón en Jaime Zudáñez 2605, Montevideo';
    iframe.src = MAP_EMBED_URL;
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.allowFullscreen = true;
    mapContainer.replaceChildren(iframe);
  };

  const getStoredConsent = () => {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const saveConsent = (mapsAllowed) => {
    const payload = { essential: true, maps: Boolean(mapsAllowed), updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(payload));
    } catch {
      // Strict private mode (storage unavailable)
    }
    if (cookieBanner) cookieBanner.hidden = true;
    if (cookieModal) cookieModal.hidden = true;
    if (mapsAllowed) renderGoogleMap();
  };

  const openCookieModal = () => {
    if (!cookieModal) return;
    const current = getStoredConsent();
    if (mapsToggle) mapsToggle.checked = Boolean(current?.maps);
    cookieModal.hidden = false;
  };

  const stored = getStoredConsent();
  if (!stored) {
    if (cookieBanner) cookieBanner.hidden = false;
  } else if (stored.maps) {
    renderGoogleMap();
  }

  document.getElementById('cookie-accept-btn')?.addEventListener('click', () => saveConsent(true));
  document.getElementById('cookie-essential-btn')?.addEventListener('click', () => saveConsent(false));
  document.getElementById('cookie-config-btn')?.addEventListener('click', openCookieModal);
  document.getElementById('open-cookie-settings')?.addEventListener('click', openCookieModal);
  document.getElementById('open-cookie-settings-inline')?.addEventListener('click', openCookieModal);

  document.getElementById('cookie-save-btn')?.addEventListener('click', () => {
    saveConsent(Boolean(mapsToggle?.checked));
  });

  cookieModal?.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-cookie-close')) cookieModal.hidden = true;
  });

  loadMapBtn?.addEventListener('click', () => saveConsent(true));
})();

// Videos en bucle y sin sonido: versión ancha en pantallas grandes, vertical en celular.
// Se reproducen solo mientras están a la vista; respetan reduced-motion y ahorro de datos.
(function () {
  const vids = document.querySelectorAll('.video-card video');
  if (!vids.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const v = entry.target;
      if (entry.isIntersecting) {
        v.preload = 'auto';
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.4 });
  vids.forEach((v) => io.observe(v));
})();


// Cartel "abierto ahora": usa la hora de Montevideo, sin importar dónde esté el visitante.
(function () {
  const badge = document.getElementById('open-badge');
  const textEl = document.getElementById('open-badge-text');
  if (!badge || !textEl) return;
  const SCHEDULE = { 2: [12, 19], 3: [12, 19], 4: [12, 19], 5: [12, 19], 6: [12, 19] }; // 0 = domingo … 6 = sábado
  const CLOSED_DATES = []; // feriados o vacaciones, formato 'AAAA-MM-DD'
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Montevideo', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const dowOf = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const addDays = (s, k) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };
  function render() {
    const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const dow = dowOf[p.weekday];
    const today = `${p.year}-${p.month}-${p.day}`;
    const min = (Number(p.hour) % 24) * 60 + Number(p.minute);
    const sched = SCHEDULE[dow];
    let state; let text;
    if (sched && !CLOSED_DATES.includes(today) && min >= sched[0] * 60 && min < sched[1] * 60) {
      const left = sched[1] * 60 - min;
      if (left <= 60) { state = 'soon'; text = `Cierra pronto · en ${left} min`; }
      else { state = 'open'; text = `Abierto ahora · hasta las ${sched[1]}:00 hs`; }
    } else {
      state = 'closed'; text = 'Cerrado ahora';
      for (let k = 0; k <= 7; k += 1) {
        const d = (dow + k) % 7; const s = SCHEDULE[d];
        if (!s || CLOSED_DATES.includes(addDays(today, k))) continue;
        if (k === 0 && min >= s[0] * 60) continue;
        const when = k === 0 ? 'hoy' : k === 1 ? 'mañana' : `el ${DAYS[d]}`;
        text = `Cerrado ahora · abre ${when} a las ${s[0]}:00 hs`; break;
      }
    }
    badge.className = `open-badge is-${state}`;
    if (textEl.textContent !== text) textEl.textContent = text;
    badge.hidden = false;
  }
  render();
  setInterval(render, 60000);
})();
