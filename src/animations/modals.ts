import Lenis from 'lenis';

interface ModalScrollState {
  lenis: Lenis | null;
  cleanup: () => void;
}

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasFinePointer(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export class ModalAnimator {
  private modalScrolls = new WeakMap<HTMLElement, ModalScrollState>();
  private closeTimers = new WeakMap<HTMLElement, number>();
  private galleryObserver: IntersectionObserver | null = null;
  private galleryScrollCheck: (() => void) | null = null;
  private countUpPlayed = false;

  public setupModalScroll(modal: HTMLElement, progressEl?: HTMLElement | null): void {
    if (this.modalScrolls.has(modal)) return;

    const inner = modal.querySelector<HTMLElement>('.bds-modal__inner');
    let modalLenis: Lenis | null = null;

    if (!prefersReducedMotion() && inner) {
      modalLenis = new Lenis({
        wrapper: modal,
        content: inner,
        eventsTarget: modal,
        autoRaf: true,
        duration: 1.0,
        smoothWheel: true,
        overscroll: false,
      });
      modalLenis.stop();
    }

    const updateProgress = () => {
      if (!progressEl) return;
      const maxScroll = modal.scrollHeight - modal.clientHeight;
      const ratio = maxScroll > 1 ? Math.max(0, Math.min(1, modal.scrollTop / maxScroll)) : 0;
      progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      updateProgress();
      this.galleryScrollCheck?.();
    };

    modal.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });

    this.modalScrolls.set(modal, {
      lenis: modalLenis,
      cleanup: () => {
        modal.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', updateProgress);
        modalLenis?.destroy();
      },
    });
  }

  public activateModalScroll(modal: HTMLElement, scrollTop?: number): void {
    const state = this.modalScrolls.get(modal);
    const targetTop = typeof scrollTop === 'number' ? scrollTop : 0;
    modal.scrollTop = targetTop;

    if (state?.lenis) {
      state.lenis.start();
      requestAnimationFrame(() => {
        state.lenis?.resize();
        state.lenis?.scrollTo(targetTop, { immediate: true, force: true });
      });
    }

    const progressEl = modal.querySelector<HTMLElement>('.bds-modal__progress-bar');
    if (progressEl) {
      const maxScroll = modal.scrollHeight - modal.clientHeight;
      const ratio = maxScroll > 1 ? Math.max(0, Math.min(1, targetTop / maxScroll)) : 0;
      progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  }

  public deactivateModalScroll(modal: HTMLElement): void {
    this.modalScrolls.get(modal)?.lenis?.stop();
  }

  public openModal(modal: HTMLElement, onOpened?: () => void): void {
    const pendingTimer = this.closeTimers.get(modal);
    if (pendingTimer !== undefined) {
      window.clearTimeout(pendingTimer);
      this.closeTimers.delete(modal);
    }

    modal.hidden = false;
    modal.dataset.state = 'entering';
    void modal.offsetWidth;

    const emblem = modal.querySelector<HTMLElement>('.bds-modal__emblem');
    if (emblem && !prefersReducedMotion()) {
      emblem.classList.remove('is-flapping');
      void emblem.offsetWidth;
      emblem.classList.add('is-flapping');
    }

    requestAnimationFrame(() => {
      if (modal.hidden) return;
      modal.dataset.state = 'open';
      onOpened?.();
    });
  }

  public closeModal(modal: HTMLElement, onClosed: () => void): void {
    if (modal.hidden || modal.dataset.state === 'closing') return;
    const pendingTimer = this.closeTimers.get(modal);
    if (pendingTimer !== undefined) {
      window.clearTimeout(pendingTimer);
    }

    if (prefersReducedMotion()) {
      modal.hidden = true;
      delete modal.dataset.state;
      onClosed();
      return;
    }

    modal.dataset.state = 'closing';
    const timer = window.setTimeout(() => {
      this.closeTimers.delete(modal);
      if (modal.dataset.state !== 'closing') return;
      modal.hidden = true;
      delete modal.dataset.state;
      onClosed();
    }, 200);
    this.closeTimers.set(modal, timer);
  }

  public animateFocusText(container: HTMLElement): void {
    const targets = container.querySelectorAll<HTMLElement>('[data-focus-reveal]');
    targets.forEach((el) => {
      if (!el.dataset.focusOriginal) {
        el.dataset.focusOriginal = (el.textContent || '').replace(/\s+/g, ' ').trim();
      }
      const text = el.dataset.focusOriginal;
      if (!text) return;

      if (!el.dataset.focusSplit) {
        const words = text.split(' ');
        el.innerHTML = words
          .map(
            (word) =>
              `<span class="focus-word"><span class="focus-word__inner">${this.escapeHtml(word)}</span></span>`,
          )
          .join(' ');
        el.dataset.focusSplit = '1';
      }

      const nodes = el.querySelectorAll<HTMLElement>('.focus-word__inner');
      if (prefersReducedMotion()) {
        nodes.forEach((n) => {
          n.style.opacity = '1';
          n.style.transform = 'none';
          n.style.filter = 'none';
        });
        return;
      }

      nodes.forEach((node, idx) => {
        node.getAnimations().forEach((a) => a.cancel());
        node.style.opacity = '';
        node.style.transform = '';
        node.style.filter = '';
        const anim = node.animate(
          [
            {
              opacity: 0,
              transform: 'translateY(115%) scale(1.06)',
              filter: 'blur(6px)',
            },
            {
              opacity: 1,
              transform: 'translateY(0%) scale(1)',
              filter: 'blur(0px)',
            },
          ],
          {
            duration: 440,
            delay: Math.min(idx * 42, 280),
            easing: EASE_OUT,
            fill: 'both',
          },
        );
        anim.onfinish = () => {
          node.style.opacity = '1';
          node.style.transform = 'none';
          node.style.filter = 'none';
          anim.cancel();
        };
      });
    });
  }

  public setupSpotlightCards(root: HTMLElement): void {
    const cards = root.querySelectorAll<HTMLElement>('[data-spotlight]');
    if (!cards.length || !hasFinePointer() || prefersReducedMotion()) return;

    cards.forEach((card) => {
      if (card.dataset.spotlightBound === '1') return;
      card.dataset.spotlightBound = '1';

      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--spot-x', `${x.toFixed(1)}%`);
        card.style.setProperty('--spot-y', `${y.toFixed(1)}%`);
        card.style.setProperty('--spot-opacity', '1');
      });

      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--spot-opacity', '0');
      });
    });
  }

  public initGalleryScrollReveals(modal: HTMLElement, preserveRevealed = false): void {
    this.galleryObserver?.disconnect();
    this.galleryScrollCheck = null;

    const items = Array.from(modal.querySelectorAll<HTMLElement>('[data-modal-reveal]'));
    if (!items.length) return;

    if (prefersReducedMotion()) {
      items.forEach((el) => el.classList.add('is-revealed'));
      this.runCountUps(modal);
      return;
    }

    if (!preserveRevealed) {
      this.countUpPlayed = false;
      items.forEach((el) => {
        el.classList.remove('is-revealed');
        el.style.removeProperty('--reveal-delay');
      });
    }

    let batchIndex = 0;
    let batchTimer = 0;

    const revealItem = (el: HTMLElement) => {
      if (el.classList.contains('is-revealed')) return;
      const delay = Math.min(batchIndex * 38, 260);
      batchIndex++;
      window.clearTimeout(batchTimer);
      batchTimer = window.setTimeout(() => {
        batchIndex = 0;
      }, 90);

      el.style.setProperty('--reveal-delay', `${delay}ms`);
      el.classList.add('is-revealed');
      window.setTimeout(() => {
        el.style.setProperty('--reveal-delay', '0ms');
      }, delay + 580);
    };

    const isVisibleInModal = (el: HTMLElement): boolean => {
      const mRect = modal.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      return eRect.top < mRect.bottom + 36 && eRect.bottom > mRect.top;
    };

    this.galleryObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            revealItem(target);
            this.galleryObserver?.unobserve(target);
            if (target.hasAttribute('data-reviews-trigger')) {
              this.runCountUps(modal);
            }
          }
        }
      },
      {
        root: modal,
        rootMargin: '0px 0px 36px 0px',
        threshold: 0.02,
      },
    );

    const checkRemaining = () => {
      for (const item of items) {
        if (item.classList.contains('is-revealed')) continue;
        if (isVisibleInModal(item)) {
          revealItem(item);
          this.galleryObserver?.unobserve(item);
          if (item.hasAttribute('data-reviews-trigger')) {
            this.runCountUps(modal);
          }
        }
      }
    };

    this.galleryScrollCheck = checkRemaining;

    items.forEach((item) => {
      if (item.classList.contains('is-revealed')) return;
      if (isVisibleInModal(item)) {
        revealItem(item);
        if (item.hasAttribute('data-reviews-trigger')) {
          this.runCountUps(modal);
        }
      } else {
        this.galleryObserver?.observe(item);
      }
    });
  }

  public initBookingEntrance(modal: HTMLElement): void {
    const items = Array.from(modal.querySelectorAll<HTMLElement>('[data-modal-reveal]'));
    const fields = Array.from(
      modal.querySelectorAll<HTMLElement>('.booking-form__field, .booking-form__submit'),
    );
    if (!items.length) return;

    if (prefersReducedMotion()) {
      items.forEach((el) => el.classList.add('is-revealed'));
      fields.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    items.forEach((el, idx) => {
      const delay = idx * 75;
      el.classList.remove('is-revealed');
      el.style.setProperty('--reveal-delay', `${delay}ms`);
      window.setTimeout(() => {
        el.style.setProperty('--reveal-delay', '0ms');
      }, delay + 580);
    });

    fields.forEach((el, idx) => {
      el.classList.remove('is-revealed');
      el.style.setProperty('--reveal-delay', `${90 + idx * 45}ms`);
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        items.forEach((el) => el.classList.add('is-revealed'));
        fields.forEach((el) => el.classList.add('is-revealed'));
      });
    });
  }

  public animateLightboxSwap(stageEl: HTMLElement, direction: -1 | 0 | 1): void {
    if (prefersReducedMotion() || direction === 0) return;
    const offset = direction > 0 ? 44 : -44;
    stageEl.style.transform = '';
    stageEl.getAnimations().forEach((a) => a.cancel());
    const anim = stageEl.animate(
      [
        {
          opacity: 0.2,
          transform: `translate3d(${offset}px, 0, 0) scale(0.97)`,
        },
        {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1)',
        },
      ],
      {
        duration: 280,
        easing: EASE_OUT,
        fill: 'both',
      },
    );
    anim.onfinish = () => {
      anim.cancel();
    };
  }

  public setLightboxDragOffset(stageEl: HTMLElement, dx: number): void {
    if (prefersReducedMotion()) return;
    const clamped = Math.max(-56, Math.min(56, dx * 0.45));
    const opacity = Math.max(0.7, 1 - Math.abs(clamped) / 180);
    stageEl.style.transition = 'none';
    stageEl.style.transform = `translate3d(${clamped.toFixed(1)}px, 0, 0)`;
    stageEl.style.opacity = opacity.toFixed(3);
  }

  public resetLightboxDrag(stageEl: HTMLElement): void {
    stageEl.style.transition = '';
    stageEl.style.transform = '';
    stageEl.style.opacity = '';
  }

  public nudgeInvalidField(el: HTMLElement): void {
    if (prefersReducedMotion()) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      {
        duration: 280,
        easing: EASE_IN_OUT,
      },
    );
  }

  private runCountUps(modal: HTMLElement): void {
    if (this.countUpPlayed) return;
    this.countUpPlayed = true;
    const counters = modal.querySelectorAll<HTMLElement>('[data-count-target]');
    counters.forEach((el) => {
      const target = parseFloat(el.dataset.countTarget || '0');
      const decimals = parseInt(el.dataset.countDecimals || '0', 10);
      const suffix = el.dataset.countSuffix || '';
      const useGrouping = el.dataset.countGroup !== 'false';
      if (Number.isNaN(target)) return;

      if (prefersReducedMotion()) {
        el.textContent = this.formatCounter(target, decimals, suffix, useGrouping);
        return;
      }

      const duration = 760;
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;
        el.textContent = this.formatCounter(value, decimals, suffix, useGrouping);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = this.formatCounter(target, decimals, suffix, useGrouping);
        }
      };
      requestAnimationFrame(step);
    });
  }

  private formatCounter(value: number, decimals: number, suffix: string, useGrouping: boolean): string {
    if (decimals > 0) {
      return `${value.toFixed(decimals)}${suffix}`;
    }
    const rounded = Math.round(value);
    const num = useGrouping ? rounded.toLocaleString('en-US') : String(rounded);
    return `${num}${suffix}`;
  }

  private escapeHtml(text: string): string {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
