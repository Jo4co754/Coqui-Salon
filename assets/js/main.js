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

  // 5. Service auto-selection
  const serviceSelect = document.getElementById('client-service');
  document.querySelectorAll('.service-link[data-service]').forEach((link) => {
    link.addEventListener('click', () => {
      if (serviceSelect && link.dataset.service) {
        serviceSelect.value = link.dataset.service;
      }
    });
  });

  // 6. WhatsApp pre-booking form + consent validation
  const bookingForm = document.getElementById('booking-form');
  const feedbackEl = document.getElementById('form-feedback');

  if (bookingForm) {
    bookingForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const nameInput = document.getElementById('client-name');
      const dayInput = document.getElementById('client-day');
      const timeInput = document.getElementById('client-time');
      const consentInput = document.getElementById('client-consent');

      const name = (nameInput?.value || '').trim();
      const service = (serviceSelect?.value || 'Consulta general').trim();
      const day = (dayInput?.value || '').trim();
      const time = (timeInput?.value || '').trim();

      if (name.length < 2) {
        if (feedbackEl) feedbackEl.textContent = 'Por favor, ingresá tu nombre para preparar la consulta.';
        nameInput?.focus();
        return;
      }

      if (!consentInput?.checked) {
        if (feedbackEl) {
          feedbackEl.textContent = 'Debés aceptar los Términos y Condiciones y la Política de Privacidad.';
        }
        consentInput?.focus();
        return;
      }

      if (feedbackEl) feedbackEl.textContent = '';

      const message =
        `Hola Coqui Salón! Mi nombre es ${name}. ` +
        `Quisiera consultar disponibilidad para *${service}* ` +
        `el día *${day}* en la franja de *${time}*. Muchas gracias!`;

      const whatsappUrl = `https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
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
    iframe.loading = 'lazy';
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
  if (window.matchMedia('(min-width: 700px)').matches) {
    vids.forEach((v) => {
      if (v.dataset.wide) { v.poster = v.dataset.posterWide; v.src = v.dataset.wide; }
    });
  }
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
