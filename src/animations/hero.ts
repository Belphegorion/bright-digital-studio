interface HeroItem {
  el: HTMLElement;
  ang0: number;
  rMul: number;
  tilt: number;
  scl: number;
  stackDelay: number;
  pileX: number;
  pileY: number;
  pileRot: number;
}

const CONFIG = {
  direction: 1,
  baseSpeed: 0.08,
  radiusFactorX: 0.3,
  radiusFactorY: 0.3,
  mobileRadiusScale: 0.92,
  mobileRadiusYScale: 0.8,
  stackAppear: 0.42,
  stackStagger: 0.13,
  startScale: 0.85,
  stackScale: 1.18,
  mobileStackScale: 1.6,
  pileSpread: 26,
  pileRotMax: 10,
  letterDuration: 0.8,
  letterStagger: 0.13,
  letterRise: 110,
  letterLead: 0.05,
  deployDelay: 0.6,
  deployDuration: 1.2,
  deployStagger: 0.03,
  spiralTurns: 0.9,
  wheelStrength: 0.0075,
  touchStrength: 0.012,
  scrollDamping: 0.93,
  maxInfluence: 4,
};

function seededRand(index: number, salt: number): number {
  const val = 43758.5453 * Math.sin(12.9898 * (index + 1) + 78.233 * salt);
  return val - Math.floor(val);
}

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class HeroStage {
  private stage: HTMLElement | null;
  private cards: HTMLElement[] = [];
  private letterEls: HTMLElement[] = [];
  private items: HeroItem[] = [];
  private reduce = false;
  private wheel = 0;
  private influence = 0;
  private startTime: number | null = null;
  private lastNow: number | null = null;
  private rx = 0;
  private ry = 0;
  private stackScale = CONFIG.stackScale;
  private imgStart = 0;
  private stackEnd = 0;
  private letterStart = 0;
  private deployStart = 0;
  private touchY: number | null = null;
  private rafId: number | null = null;

  constructor() {
    this.stage = document.querySelector<HTMLElement>('.hero__stage');
    if (!this.stage) return;

    this.cards = Array.from(this.stage.querySelectorAll<HTMLElement>('.hero__photo'));
    if (!this.cards.length) return;

    this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.buildItems();
    this.measure();
    this.bind();

    if (this.reduce) {
      this.renderStatic();
    } else {
      const loop = (nowMs: number) => {
        const dtMs = this.lastNow === null ? 16.6667 : nowMs - this.lastNow;
        this.lastNow = nowMs;
        this.tick(nowMs / 1000, dtMs);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  private buildItems(): void {
    if (!this.stage) return;
    const total = this.cards.length;

    this.items = this.cards.map((el, i) => {
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.opacity = '0';
      el.style.willChange = 'transform, opacity';
      el.style.transition = 'none';
      el.style.zIndex = String(i + 2);

      return {
        el,
        ang0: (i / total) * Math.PI * 2,
        rMul: 0.82 + 0.34 * seededRand(i, 1),
        tilt: 16 * (seededRand(i, 2) - 0.5),
        scl: 0.92 + 0.16 * seededRand(i, 3),
        stackDelay: i * CONFIG.stackStagger,
        pileX: (seededRand(i, 5) - 0.5) * CONFIG.pileSpread,
        pileY: (seededRand(i, 6) - 0.5) * CONFIG.pileSpread,
        pileRot: 2 * (seededRand(i, 7) - 0.5) * CONFIG.pileRotMax,
      };
    });

    this.imgStart = 0;
    this.stackEnd = (total - 1) * CONFIG.stackStagger + CONFIG.stackAppear;
    const leadIdx = Math.max(0, total - 4);
    this.letterStart =
      leadIdx * CONFIG.stackStagger + CONFIG.stackAppear + CONFIG.letterLead;
    this.deployStart = this.stackEnd + CONFIG.deployDelay;

    this.letterEls = Array.from(this.stage.querySelectorAll<HTMLElement>('.hero__wm-letter > *'));
    this.letterEls.forEach((el) => {
      el.style.transform = `translateY(${CONFIG.letterRise}%)`;
      el.style.willChange = 'transform';
      el.style.transition = 'none';
    });
  }

  private measure(): void {
    if (!this.stage) return;
    const rect = this.stage.getBoundingClientRect();
    const isMobile = window.innerWidth <= 1024;
    const scale = isMobile ? CONFIG.mobileRadiusScale : 1;

    this.rx = rect.width * CONFIG.radiusFactorX * scale;
    this.ry = rect.height * CONFIG.radiusFactorY * scale * (isMobile ? CONFIG.mobileRadiusYScale : 1);
    this.stackScale = isMobile ? CONFIG.mobileStackScale : CONFIG.stackScale;
  }

  private bind(): void {
    window.addEventListener('resize', () => this.measure(), { passive: true });
    window.addEventListener('wheel', (e) => this.addInfluence(e.deltaY * CONFIG.wheelStrength), {
      passive: true,
    });
    window.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches[0]) this.touchY = e.touches[0].clientY;
      },
      { passive: true },
    );
    window.addEventListener(
      'touchmove',
      (e) => {
        if (this.touchY === null || !e.touches[0]) return;
        const y = e.touches[0].clientY;
        this.addInfluence((this.touchY - y) * CONFIG.touchStrength);
        this.touchY = y;
      },
      { passive: true },
    );
  }

  private addInfluence(delta: number): void {
    if (document.documentElement.classList.contains('modal-open')) return;
    this.influence += delta;
    if (this.influence > CONFIG.maxInfluence) this.influence = CONFIG.maxInfluence;
    if (this.influence < -CONFIG.maxInfluence) this.influence = -CONFIG.maxInfluence;
  }

  private tick(timeSec: number, dtMs: number): void {
    if (!this.stage || !this.stage.isConnected) {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      return;
    }

    if (this.startTime === null) this.startTime = timeSec;

    const dt = Math.min(0.05, dtMs / 1000);
    const elapsed = timeSec - this.startTime;

    this.wheel = (this.wheel + (CONFIG.baseSpeed + this.influence) * CONFIG.direction * dt) % (2 * Math.PI);
    this.influence *= CONFIG.scrollDamping;
    if (Math.abs(this.influence) < 1e-4) this.influence = 0;

    for (let i = 0; i < this.letterEls.length; i++) {
      const p = easeOutCubic(clamp01((elapsed - this.letterStart - i * CONFIG.letterStagger) / CONFIG.letterDuration));
      this.letterEls[i].style.transform = `translateY(${((1 - p) * CONFIG.letterRise).toFixed(2)}%)`;
    }

    const twoPi = 2 * Math.PI;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const appear = easeOutCubic(clamp01((elapsed - this.imgStart - item.stackDelay) / CONFIG.stackAppear));
      const deploy = easeInOutCubic(
        clamp01((elapsed - this.deployStart - i * CONFIG.deployStagger) / CONFIG.deployDuration),
      );
      const angle = item.ang0 + this.wheel + (1 - deploy) * CONFIG.spiralTurns * twoPi;
      const orbX = Math.cos(angle) * this.rx * item.rMul * deploy;
      const orbY = Math.sin(angle) * this.ry * item.rMul * deploy;
      const x = orbX + item.pileX * (1 - deploy);
      const y = orbY + item.pileY * (1 - deploy);
      const rot = item.pileRot * (1 - deploy) + item.tilt * deploy;
      const scl = CONFIG.startScale + (this.stackScale - CONFIG.startScale) * appear + (item.scl - this.stackScale) * deploy;

      item.el.style.opacity = String(appear);
      item.el.style.transform = `translate(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px)) rotate(${rot.toFixed(2)}deg) scale(${scl.toFixed(3)})`;
    }
  }

  private renderStatic(): void {
    this.letterEls.forEach((svg) => {
      svg.style.transform = 'translateY(0%)';
    });
    for (const item of this.items) {
      const x = Math.cos(item.ang0) * this.rx * item.rMul;
      const y = Math.sin(item.ang0) * this.ry * item.rMul;
      item.el.style.opacity = '1';
      item.el.style.transform = `translate(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px)) rotate(${item.tilt.toFixed(2)}deg) scale(${item.scl.toFixed(3)})`;
    }
  }
}
