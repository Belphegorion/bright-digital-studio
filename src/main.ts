import Lenis from 'lenis';
import { HeroStage } from './animations/hero';
import { NavbarController } from './animations/navbar';
import { ParallaxController } from './animations/parallax';
import { RevealController } from './animations/reveal';
import { ALL_PHOTOS, cloudUrl, STUDIO } from './data/studio';

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initSmoothScroll(): Lenis | null {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }

  const lenis = new Lenis({
    autoRaf: true,
    duration: 1.1,
    smoothWheel: true,
  });

  document.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    const anchor = target?.closest('a[href^="#"]:not([data-open-booking])');
    if (!anchor) return;
    const id = anchor.getAttribute('href')?.slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el);
  });

  return lenis;
}

function initThemeToggle(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  if (!buttons.length) return;

  const getCurrentTheme = (): 'dark' | 'light' =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

  const syncLabels = (theme: 'dark' | 'light') => {
    const label = theme === 'dark' ? 'Light' : 'Dark';
    const aria = theme === 'dark' ? 'Light — Switch to light theme' : 'Dark — Switch to dark theme';

    buttons.forEach((btn) => {
      btn.setAttribute('aria-label', aria);
      const trackLines = btn.querySelectorAll<HTMLElement>('.troll__line');
      if (trackLines.length) {
        trackLines.forEach((line) => {
          line.textContent = label;
        });
        btn.querySelector<HTMLElement>('.troll')?.setAttribute('aria-label', label);
      } else {
        btn.textContent = label;
      }
    });
  };

  const applyTheme = (theme: 'dark' | 'light') => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('bds_theme', theme);
    syncLabels(theme);
  };

  syncLabels(getCurrentTheme());

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark');
    });
  });
}

function initModalsAndLightbox(lenis: Lenis | null): void {
  const galleryModal = document.getElementById('all-gallery-modal');
  const allGalleryContainer = document.getElementById('all-gallery-container');
  const closeGalleryBtn = document.getElementById('close-modal-btn');

  const bookingModal = document.getElementById('booking-modal');
  const closeBookingBtn = document.getElementById('close-booking-btn');

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lbTitle = document.getElementById('lightbox-title');
  const lbDesc = document.getElementById('lightbox-desc');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');

  let currentPhotoIndex = 0;
  let lastTrigger: HTMLElement | null = null;
  let galleryWasOpen = false;
  let lightboxRequestId = 0;

  const renderAllGallery = () => {
    if (!allGalleryContainer || allGalleryContainer.childElementCount > 0) return;
    allGalleryContainer.innerHTML = ALL_PHOTOS.map(
      (photo, idx) => `
        <button
          type="button"
          class="all-gallery-item dark"
          data-lightbox-index="${idx}"
        >
          <img
            src="${cloudUrl(photo.path, 900)}"
            alt="${escapeHtml(photo.title)} — ${escapeHtml(photo.desc)}"
            loading="eager"
          />
          <span class="all-gallery-item__caption">${escapeHtml(photo.title)}</span>
        </button>
      `,
    ).join('');
  };

  const syncScrollLock = () => {
    const anyOpen = Boolean(
      (galleryModal && !galleryModal.hidden) ||
        (bookingModal && !bookingModal.hidden) ||
        (lightbox && !lightbox.hidden),
    );
    if (anyOpen) {
      document.body.style.overflow = 'hidden';
      lenis?.stop();
    } else {
      document.body.style.overflow = '';
      lenis?.start();
    }
  };

  const openGalleryModal = () => {
    if (!galleryModal) return;
    lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    renderAllGallery();
    galleryModal.hidden = false;
    syncScrollLock();
    closeGalleryBtn?.focus();
  };

  const closeGalleryModal = () => {
    if (!galleryModal) return;
    galleryModal.hidden = true;
    syncScrollLock();
    lastTrigger?.focus();
  };

  const openBookingModal = () => {
    if (!bookingModal) return;
    lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    bookingModal.hidden = false;
    syncScrollLock();
    const nameField = document.getElementById('booking-name');
    (nameField || closeBookingBtn)?.focus();
  };

  const closeBookingModal = () => {
    if (!bookingModal) return;
    bookingModal.hidden = true;
    syncScrollLock();
    lastTrigger?.focus();
  };

  const openLightbox = (index: number, trigger?: HTMLElement | null) => {
    if (!lightbox || !lbImg || !lbTitle || !lbDesc || !lbCounter) return;
    if (trigger) lastTrigger = trigger;
    currentPhotoIndex = ((index % ALL_PHOTOS.length) + ALL_PHOTOS.length) % ALL_PHOTOS.length;
    const photo = ALL_PHOTOS[currentPhotoIndex];
    const reqId = ++lightboxRequestId;

    const previewUrl = cloudUrl(photo.path, 900);
    const fullUrl = cloudUrl(photo.path, 1600);

    lbImg.src = previewUrl;
    lbImg.alt = `${photo.title} — ${photo.desc}`;
    lbTitle.textContent = photo.title;
    lbDesc.textContent = photo.desc;
    lbCounter.textContent = `${String(currentPhotoIndex + 1).padStart(2, '0')} / ${String(ALL_PHOTOS.length).padStart(2, '0')}`;

    const hiRes = new Image();
    hiRes.onload = () => {
      if (reqId === lightboxRequestId && !lightbox.hidden) {
        lbImg.src = fullUrl;
      }
    };
    hiRes.src = fullUrl;

    lightbox.hidden = false;
    syncScrollLock();
    lbClose?.focus();
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (galleryWasOpen && galleryModal) {
      galleryModal.hidden = false;
      syncScrollLock();
      galleryWasOpen = false;
      if (lastTrigger && galleryModal.contains(lastTrigger)) {
        lastTrigger.focus();
      } else {
        closeGalleryBtn?.focus();
      }
      return;
    }
    syncScrollLock();
    lastTrigger?.focus();
  };

  closeGalleryBtn?.addEventListener('click', closeGalleryModal);
  galleryModal?.addEventListener('click', (e) => {
    if (e.target === galleryModal) closeGalleryModal();
  });

  closeBookingBtn?.addEventListener('click', closeBookingModal);
  bookingModal?.addEventListener('click', (e) => {
    if (e.target === bookingModal) closeBookingModal();
  });

  lbClose?.addEventListener('click', closeLightbox);
  lbPrev?.addEventListener('click', () => openLightbox(currentPhotoIndex - 1));
  lbNext?.addEventListener('click', () => openLightbox(currentPhotoIndex + 1));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('click', (e) => {
    const target = e.target as Element | null;

    if (target?.closest('[data-open-gallery]')) {
      e.preventDefault();
      openGalleryModal();
      return;
    }

    if (target?.closest('[data-open-booking]')) {
      e.preventDefault();
      openBookingModal();
      return;
    }

    const lbTrigger = target?.closest<HTMLElement>('[data-lightbox-index]');
    if (!lbTrigger) return;
    const idx = parseInt(lbTrigger.getAttribute('data-lightbox-index') || '0', 10);
    if (Number.isNaN(idx)) return;
    if (galleryModal && !galleryModal.hidden) {
      galleryWasOpen = true;
      galleryModal.hidden = true;
    } else {
      galleryWasOpen = false;
    }
    openLightbox(idx, lbTrigger);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const active = document.activeElement as HTMLElement | null;
      if (active?.matches('figure[data-lightbox-index]')) {
        e.preventDefault();
        active.click();
        return;
      }
    }

    const trapFocus = (container: HTMLElement) => {
      if (e.key !== 'Tab') return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    if (lightbox && !lightbox.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        openLightbox(currentPhotoIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        openLightbox(currentPhotoIndex - 1);
      } else if (e.key === 'Tab') {
        trapFocus(lightbox);
      }
      return;
    }

    if (bookingModal && !bookingModal.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeBookingModal();
      } else if (e.key === 'Tab') {
        trapFocus(bookingModal);
      }
      return;
    }

    if (galleryModal && !galleryModal.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeGalleryModal();
      } else if (e.key === 'Tab') {
        trapFocus(galleryModal);
      }
    }
  });
}

function initWhatsAppBooking(): void {
  const form = document.getElementById('whatsapp-booking-form') as HTMLFormElement | null;
  const nameInput = document.getElementById('booking-name') as HTMLInputElement | null;
  const phoneInput = document.getElementById('booking-phone') as HTMLInputElement | null;
  const eventSelect = document.getElementById('booking-event') as HTMLSelectElement | null;
  const errorEl = document.getElementById('booking-error');
  const statusEl = document.getElementById('booking-status');
  if (!form || !nameInput || !phoneInput || !eventSelect) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const digits = phone.replace(/\D/g, '');
    const eventType = eventSelect.value;

    if (statusEl) {
      statusEl.hidden = true;
      statusEl.innerHTML = '';
    }

    if (!name || !phone || digits.length < 7) {
      if (errorEl) {
        errorEl.textContent = !name
          ? 'Please enter your full name and mobile number to connect on WhatsApp.'
          : 'Please enter a valid mobile number (at least 7 digits).';
        errorEl.hidden = false;
      }
      if (!name) nameInput.focus();
      else phoneInput.focus();
      return;
    }

    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }

    const message = [
      `Hello ${STUDIO.name},`,
      `Name: ${name}`,
      `Mobile: ${phone}`,
      `Event Type: ${eventType}`,
      'I would like to book a photoshoot.',
    ].join('\n');

    const url = `${STUDIO.whatsappHref}?text=${encodeURIComponent(message)}`;
    const popup = window.open(url, '_blank', 'noopener');
    if (statusEl) {
      statusEl.innerHTML = popup
        ? `WhatsApp chat opened. <a href="${escapeHtml(url)}" target="_blank" rel="noopener">Open WhatsApp link again</a>`
        : `Popup blocked by browser. <a href="${escapeHtml(url)}" target="_blank" rel="noopener">Tap here to open WhatsApp</a>`;
      statusEl.hidden = false;
    }
  });
}

function boot(): void {
  new HeroStage();
  new NavbarController();
  new RevealController();
  new ParallaxController();
  const lenis = initSmoothScroll();
  initThemeToggle();
  initModalsAndLightbox(lenis);
  initWhatsAppBooking();
  const introVideo = document.querySelector<HTMLVideoElement>('video.intro__video-el');
  if (introVideo && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    introVideo.muted = true;
    introVideo.play().catch(() => {});
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
