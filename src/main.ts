import Lenis from 'lenis';
import { HeroStage } from './animations/hero';
import { ModalAnimator } from './animations/modals';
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
    prevent: (node) =>
      Boolean(
        node instanceof Element &&
          node.closest('.bds-modal, .bds-lightbox, .navbar__pill, [data-lenis-prevent]'),
      ),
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
    lenis.start();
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

function initModalsAndLightbox(lenis: Lenis | null, modalAnimator: ModalAnimator): void {
  const galleryModal = document.getElementById('all-gallery-modal');
  const allGalleryContainer = document.getElementById('all-gallery-container');
  const closeGalleryBtn = document.getElementById('close-modal-btn');

  const bookingModal = document.getElementById('booking-modal');
  const closeBookingBtn = document.getElementById('close-booking-btn');

  const lightbox = document.getElementById('lightbox');
  const lbStage = lightbox?.querySelector<HTMLElement>('.bds-lightbox__stage') ?? null;
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lbTitle = document.getElementById('lightbox-title');
  const lbDesc = document.getElementById('lightbox-desc');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');

  if (galleryModal) {
    modalAnimator.setupModalScroll(
      galleryModal,
      galleryModal.querySelector<HTMLElement>('.bds-modal__progress-bar'),
    );
  }
  if (bookingModal) {
    modalAnimator.setupModalScroll(
      bookingModal,
      bookingModal.querySelector<HTMLElement>('.bds-modal__progress-bar'),
    );
  }

  let currentPhotoIndex = 0;
  let lastTrigger: HTMLElement | null = null;
  let galleryWasOpen = false;
  let savedGalleryScrollTop = 0;
  let lightboxRequestId = 0;

  const resolveTrigger = (el: Element | null): HTMLElement | null => {
    if (!(el instanceof HTMLElement)) return null;
    if (el.closest('.navbar__panel')) {
      return document.querySelector<HTMLElement>('[data-menu-toggle]');
    }
    return el;
  };

  const restoreFocus = (target: HTMLElement | null) => {
    if (
      target &&
      target.isConnected &&
      !target.closest('[hidden], [inert]') &&
      getComputedStyle(target).visibility !== 'hidden'
    ) {
      target.focus({ preventScroll: true });
      return;
    }
    const fallback = document.querySelector<HTMLElement>('[data-menu-toggle]');
    fallback?.focus({ preventScroll: true });
  };

  const preloadAdjacent = (index: number) => {
    for (const delta of [-1, 1]) {
      const nextIdx = ((index + delta) % ALL_PHOTOS.length + ALL_PHOTOS.length) % ALL_PHOTOS.length;
      const img = new Image();
      img.src = cloudUrl(ALL_PHOTOS[nextIdx].path, 1600);
    }
  };

  const renderAllGallery = () => {
    if (!allGalleryContainer || allGalleryContainer.childElementCount > 0) return;
    allGalleryContainer.innerHTML = ALL_PHOTOS.map(
      (photo, idx) => `
        <button
          type="button"
          class="all-gallery-item dark"
          data-lightbox-index="${idx}"
          data-modal-reveal
          data-spotlight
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
    const isModalOpen = (el: HTMLElement | null) =>
      Boolean(el && !el.hidden && el.dataset.state !== 'closing');
    const anyOpen =
      isModalOpen(galleryModal) || isModalOpen(bookingModal) || isModalOpen(lightbox);

    document.documentElement.classList.toggle('modal-open', anyOpen);
    if (anyOpen) {
      document.body.style.overflow = 'hidden';
      lenis?.stop();
    } else {
      document.body.style.overflow = '';
      lenis?.start();
    }
  };

  const openGalleryModal = (trigger?: Element | null) => {
    if (!galleryModal) return;
    lastTrigger = resolveTrigger(trigger ?? document.activeElement);
    savedGalleryScrollTop = 0;
    (galleryModal as HTMLElement & { inert: boolean }).inert = false;
    galleryModal.removeAttribute('aria-hidden');
    renderAllGallery();

    modalAnimator.openModal(galleryModal, () => {
      modalAnimator.activateModalScroll(galleryModal, 0);
      modalAnimator.setupSpotlightCards(galleryModal);
      modalAnimator.animateFocusText(galleryModal);
      modalAnimator.initGalleryScrollReveals(galleryModal, false);
    });
    syncScrollLock();
    closeGalleryBtn?.focus({ preventScroll: true });
  };

  const closeGalleryModal = () => {
    if (!galleryModal) return;
    (galleryModal as HTMLElement & { inert: boolean }).inert = false;
    galleryModal.removeAttribute('aria-hidden');
    modalAnimator.deactivateModalScroll(galleryModal);
    modalAnimator.closeModal(galleryModal, () => {
      syncScrollLock();
      restoreFocus(lastTrigger);
    });
  };

  const openBookingModal = (trigger?: Element | null) => {
    if (!bookingModal) return;
    lastTrigger = resolveTrigger(trigger ?? document.activeElement);
    const mapFrame = document.getElementById('studio-map-frame');
    if (mapFrame) mapFrame.dataset.interactive = 'false';

    modalAnimator.openModal(bookingModal, () => {
      modalAnimator.activateModalScroll(bookingModal, 0);
      modalAnimator.setupSpotlightCards(bookingModal);
      modalAnimator.animateFocusText(bookingModal);
      modalAnimator.initBookingEntrance(bookingModal);
    });
    syncScrollLock();
    const nameField = document.getElementById('booking-name');
    (nameField || closeBookingBtn)?.focus({ preventScroll: true });
  };

  const closeBookingModal = () => {
    if (!bookingModal) return;
    const mapFrame = document.getElementById('studio-map-frame');
    if (mapFrame) mapFrame.dataset.interactive = 'false';
    modalAnimator.deactivateModalScroll(bookingModal);
    modalAnimator.closeModal(bookingModal, () => {
      syncScrollLock();
      restoreFocus(lastTrigger);
    });
  };

  const openLightbox = (
    index: number,
    trigger?: HTMLElement | null,
    direction: -1 | 0 | 1 = 0,
  ) => {
    if (!lightbox || !lbImg || !lbTitle || !lbDesc || !lbCounter) return;
    const wasHidden = lightbox.hidden;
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
    preloadAdjacent(currentPhotoIndex);

    if (wasHidden) {
      modalAnimator.openModal(lightbox);
      syncScrollLock();
      lbClose?.focus({ preventScroll: true });
    } else if (lbStage) {
      modalAnimator.animateLightboxSwap(lbStage, direction);
    }
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    const returningToGallery = Boolean(galleryWasOpen && galleryModal && !galleryModal.hidden);

    if (returningToGallery && galleryModal) {
      galleryWasOpen = false;
      (galleryModal as HTMLElement & { inert: boolean }).inert = false;
      galleryModal.removeAttribute('aria-hidden');
      modalAnimator.activateModalScroll(galleryModal, savedGalleryScrollTop);
    }

    modalAnimator.closeModal(lightbox, () => {
      if (returningToGallery && galleryModal) {
        syncScrollLock();
        if (lastTrigger && galleryModal.contains(lastTrigger)) {
          lastTrigger.focus({ preventScroll: true });
        } else {
          closeGalleryBtn?.focus({ preventScroll: true });
        }
        return;
      }
      syncScrollLock();
      restoreFocus(lastTrigger);
    });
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
  lbPrev?.addEventListener('click', () => openLightbox(currentPhotoIndex - 1, null, -1));
  lbNext?.addEventListener('click', () => openLightbox(currentPhotoIndex + 1, null, 1));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Touch swipe navigation in Lightbox
  if (lightbox) {
    let touchStartX = 0;
    let touchStartY = 0;
    let tracking = false;

    lightbox.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) {
          tracking = false;
          if (lbStage) modalAnimator.resetLightboxDrag(lbStage);
          return;
        }
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        tracking = true;
      },
      { passive: true },
    );

    lightbox.addEventListener(
      'touchmove',
      (e) => {
        if (!tracking || !e.touches[0] || !lbStage) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          modalAnimator.setLightboxDragOffset(lbStage, dx);
        }
      },
      { passive: true },
    );

    const endTouchSwipe = (e: TouchEvent) => {
      if (lbStage) modalAnimator.resetLightboxDrag(lbStage);
      if (!tracking || !e.changedTouches[0]) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) openLightbox(currentPhotoIndex + 1, null, 1);
        else openLightbox(currentPhotoIndex - 1, null, -1);
      }
    };

    lightbox.addEventListener('touchend', endTouchSwipe, { passive: true });
    lightbox.addEventListener('touchcancel', () => {
      tracking = false;
      if (lbStage) modalAnimator.resetLightboxDrag(lbStage);
    }, { passive: true });
  }

  document.addEventListener('click', (e) => {
    const target = e.target as Element | null;

    const galleryTrigger = target?.closest('[data-open-gallery]');
    if (galleryTrigger) {
      e.preventDefault();
      openGalleryModal(galleryTrigger);
      return;
    }

    const bookingTrigger = target?.closest('[data-open-booking]');
    if (bookingTrigger) {
      e.preventDefault();
      openBookingModal(bookingTrigger);
      return;
    }

    const lbTrigger = target?.closest<HTMLElement>('[data-lightbox-index]');
    if (!lbTrigger) return;
    const idx = parseInt(lbTrigger.getAttribute('data-lightbox-index') || '0', 10);
    if (Number.isNaN(idx)) return;

    if (galleryModal && !galleryModal.hidden) {
      galleryWasOpen = true;
      savedGalleryScrollTop = galleryModal.scrollTop;
      modalAnimator.deactivateModalScroll(galleryModal);
      (galleryModal as HTMLElement & { inert: boolean }).inert = true;
      galleryModal.setAttribute('aria-hidden', 'true');
    } else {
      galleryWasOpen = false;
    }
    openLightbox(idx, lbTrigger, 0);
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
        openLightbox(currentPhotoIndex + 1, null, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        openLightbox(currentPhotoIndex - 1, null, -1);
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

function initWhatsAppBooking(modalAnimator: ModalAnimator): void {
  const form = document.getElementById('whatsapp-booking-form') as HTMLFormElement | null;
  const nameInput = document.getElementById('booking-name') as HTMLInputElement | null;
  const phoneInput = document.getElementById('booking-phone') as HTMLInputElement | null;
  const eventSelect = document.getElementById('booking-event') as HTMLSelectElement | null;
  const errorEl = document.getElementById('booking-error');
  const statusEl = document.getElementById('booking-status');
  const mapFrame = document.getElementById('studio-map-frame');
  const mapIframe = document.getElementById('studio-map-iframe') as HTMLIFrameElement | null;
  const mapShield = document.getElementById('studio-map-shield');
  const bookingModal = document.getElementById('booking-modal');

  if (mapFrame && mapIframe) {
    mapIframe.addEventListener('load', () => {
      mapFrame.dataset.loaded = 'true';
    });
    mapShield?.addEventListener('click', () => {
      mapFrame.dataset.interactive = 'true';
    });
    mapFrame.addEventListener('pointerleave', () => {
      mapFrame.dataset.interactive = 'false';
    });
    bookingModal?.addEventListener(
      'scroll',
      () => {
        if (mapFrame.dataset.interactive === 'true') {
          mapFrame.dataset.interactive = 'false';
        }
      },
      { passive: true },
    );
  }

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
      const badField = !name ? nameInput : phoneInput;
      modalAnimator.nudgeInvalidField(badField);
      badField.focus({ preventScroll: true });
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
  const modalAnimator = new ModalAnimator();
  initThemeToggle();
  initModalsAndLightbox(lenis, modalAnimator);
  initWhatsAppBooking(modalAnimator);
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
