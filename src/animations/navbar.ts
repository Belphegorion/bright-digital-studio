export class NavbarController {
  private header: HTMLElement | null;
  private pill: HTMLElement | null;
  private panel: HTMLElement | null;
  private toggle: HTMLButtonElement | null;
  private logo: HTMLElement | null;
  private home: HTMLElement | null;
  private lastScrollY = 0;

  constructor() {
    this.header = document.querySelector<HTMLElement>('[data-header]');
    this.pill = document.querySelector<HTMLElement>('[data-menu]');
    this.panel = this.pill?.querySelector<HTMLElement>('.navbar__panel') ?? null;
    this.toggle = this.pill?.querySelector<HTMLButtonElement>('[data-menu-toggle]') ?? null;
    this.logo = this.pill?.querySelector<HTMLElement>('.navbar__logo') ?? null;
    this.home = this.pill?.querySelector<HTMLElement>('.navbar__home') ?? null;

    this.setOpen(false);
    this.initPreloadReveal();
    this.initMenuInteractions();
    this.initScrollVisibility();
    this.initFooterEmblem();
  }

  private initPreloadReveal(): void {
    if (!this.header) return;
    if (this.header.classList.contains('navbar--preload')) {
      setTimeout(() => {
        this.header?.classList.remove('navbar--preload');
      }, 270);
    }
  }

  private flap(target: HTMLElement | null): void {
    if (!target) return;
    target.classList.remove('is-flapping');
    void target.offsetWidth;
    target.classList.add('is-flapping');
  }

  private setOpen(open: boolean): void {
    if (!this.pill || !this.toggle) return;
    this.pill.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-opened', open);
    this.toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    this.toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (this.panel) {
      this.panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      (this.panel as HTMLElement & { inert: boolean }).inert = !open;
    }
  }

  private initMenuInteractions(): void {
    if (!this.pill || !this.toggle) return;

    if (this.logo) {
      this.logo.addEventListener('animationend', () => {
        this.logo?.classList.remove('is-flapping');
      });
    }

    if (this.home) {
      this.home.addEventListener('click', () => this.flap(this.logo));
    }

    this.pill.querySelectorAll('.navbar__item, .navbar__panel-btn').forEach((link) => {
      link.addEventListener('click', () => {
        this.flap(this.logo);
        this.setOpen(false);
      });
    });

    this.toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      this.flap(this.logo);
      this.setOpen(!this.pill?.classList.contains('is-open'));
    });

    document.addEventListener('click', (e) => {
      if (this.pill?.classList.contains('is-open') && e.target instanceof Node && !this.pill.contains(e.target)) {
        this.flap(this.logo);
        this.setOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.pill?.classList.contains('is-open')) {
        this.flap(this.logo);
        this.setOpen(false);
        this.toggle?.focus();
      }
    });
  }

  private initScrollVisibility(): void {
    if (!this.header) return;
    window.addEventListener(
      'scroll',
      () => {
        const currentY = window.scrollY || document.documentElement.scrollTop;
        const menuOpen = document.body.classList.contains('menu-opened');

        if (menuOpen) {
          this.header?.classList.add('header--visible');
          this.header?.classList.remove('header--hide');
        } else {
          if (currentY < 50) {
            this.header?.classList.remove('header--visible');
          } else {
            this.header?.classList.add('header--visible');
          }

          if (currentY > this.lastScrollY && currentY > 370) {
            this.header?.classList.add('header--hide');
          } else {
            this.header?.classList.remove('header--hide');
          }
        }

        this.lastScrollY = currentY <= 0 ? 0 : currentY;
      },
      { passive: true },
    );
  }

  private initFooterEmblem(): void {
    const trigger = document.querySelector<HTMLElement>('[data-footer-emblem]');
    if (!trigger) return;
    const emblem = trigger.querySelector<HTMLElement>('.site-footer__emblem');
    if (!emblem) return;

    emblem.addEventListener('animationend', () => emblem.classList.remove('is-flapping'));
    trigger.addEventListener('click', () => this.flap(emblem));
  }
}
