function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isInOrAboveViewport(el: Element, bottomMargin = 20): boolean {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  return rect.top < vh - bottomMargin && rect.bottom > 0 || rect.bottom <= 0;
}

export class RevealController {
  private reduce: boolean;
  private pendingChecks: Array<() => boolean> = [];
  private scrollBound = false;

  constructor() {
    this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.initTrollLinks();
    this.initWordSplitting();
    this.initFades();
    this.initTitleFit();
    this.bindScrollCheck();
  }

  private bindScrollCheck(): void {
    if (this.scrollBound) return;
    this.scrollBound = true;
    let raf = 0;
    const run = () => {
      raf = 0;
      this.pendingChecks = this.pendingChecks.filter((fn) => !fn());
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!raf && this.pendingChecks.length) {
          raf = requestAnimationFrame(run);
        }
      },
      { passive: true },
    );
  }

  public initTrollLinks(): void {
    const targets = document.querySelectorAll<HTMLElement>(
      'a[href], button, [type="submit"]',
    );
    targets.forEach((el) => {
      if (el.dataset.troll) return;
      if (el.closest('.no-roll, [data-no-troll]')) return;
      if (el.children.length > 0) return;

      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) return;

      el.dataset.troll = '1';
      const safe = escapeHtml(text);
      el.innerHTML = `<span class="troll" aria-label="${safe}"><span class="troll__track"><span class="troll__line">${safe}</span><span class="troll__line troll__line--dup" aria-hidden="true">${safe}</span></span></span>`;
    });
  }

  public refreshSplitting(): void {
    document.querySelectorAll<HTMLElement>('[data-splitting], [data-splitting-waterfall]').forEach((el) => {
      delete el.dataset.mtnAnimated;
      this.splitOne(el);
    });
  }

  private initWordSplitting(): void {
    document.querySelectorAll<HTMLElement>('[data-splitting], [data-splitting-waterfall]').forEach((el) => {
      this.splitOne(el);
    });
  }

  private splitOne(el: HTMLElement): void {
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;

    delete el.dataset.mtnAnimated;
    const words = text.split(' ');
    el.innerHTML = words
      .map(
        (w) =>
          `<span class="word"><span class="word-content" style="transform:translateY(170%) rotate(10deg)">${escapeHtml(w)}</span></span>`,
      )
      .join(' ');
    el.classList.add('splitting');

    const isWaterfall = el.hasAttribute('data-splitting-waterfall');
    const play = () => {
      if (el.dataset.mtnAnimated) return;
      el.dataset.mtnAnimated = '1';
      const contents = el.querySelectorAll<HTMLElement>('.word-content');
      contents.forEach((node, idx) => {
        if (this.reduce) {
          node.style.transform = 'translateY(0) rotate(0deg)';
          return;
        }
        node.animate(
          [
            { transform: 'translateY(170%) rotate(10deg)' },
            { transform: 'translateY(0) rotate(0deg)' },
          ],
          {
            duration: 500,
            easing: 'cubic-bezier(0.86, 0, 0.07, 1)',
            delay: isWaterfall ? idx * 100 : 0,
            fill: 'forwards',
          },
        );
      });
    };

    if (this.reduce || isInOrAboveViewport(el, 20)) {
      play();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            play();
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '0px 0px -20px 0px' },
    );
    observer.observe(el);
    this.pendingChecks.push(() => {
      if (el.dataset.mtnAnimated) {
        observer.disconnect();
        return true;
      }
      if (isInOrAboveViewport(el, 20)) {
        play();
        observer.disconnect();
        return true;
      }
      return false;
    });
  }

  private initFades(): void {
    const fades = document.querySelectorAll<HTMLElement>('.fade');
    fades.forEach((el) => {
      const delay = parseFloat(el.getAttribute('data-delay') || '0') || 0;
      const duration = parseFloat(el.getAttribute('data-duration') || '0.7') || 0.7;

      const play = () => {
        if (el.dataset.animated === 'true') return;
        el.dataset.animated = 'true';
        if (this.reduce) {
          el.style.opacity = '1';
          el.style.transform = 'none';
          return;
        }
        el.animate(
          [
            { opacity: 0 },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: duration * 1000,
            delay: delay * 1000,
            easing: 'cubic-bezier(0.3, 0.86, 0.36, 0.95)',
            fill: 'forwards',
          },
        );
      };

      if (this.reduce || isInOrAboveViewport(el, 50)) {
        play();
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              play();
              observer.disconnect();
              break;
            }
          }
        },
        { rootMargin: '0px 0px -50px 0px' },
      );
      observer.observe(el);
      this.pendingChecks.push(() => {
        if (el.dataset.animated === 'true') {
          observer.disconnect();
          return true;
        }
        if (isInOrAboveViewport(el, 50)) {
          play();
          observer.disconnect();
          return true;
        }
        return false;
      });
    });
  }

  private initTitleFit(): void {
    const fitAll = () => {
      document.querySelectorAll<HTMLElement>('h1, h2, h3, [class*="__title"]').forEach((el) => {
        if (el.classList.contains('hero__wordmark')) return;
        el.style.fontSize = '';
        if (!el.clientWidth || getComputedStyle(el).whiteSpace === 'nowrap') return;
        for (let step = 0; step < 4 && el.scrollWidth > el.clientWidth + 1; step++) {
          const current = parseFloat(getComputedStyle(el).fontSize);
          el.style.fontSize = `${Math.floor(current * (el.clientWidth / el.scrollWidth) * 0.98 * 10) / 10}px`;
        }
      });
    };

    fitAll();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitAll);
    }
    let raf = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fitAll);
    });
  }
}
