export class ParallaxController {
  private images: HTMLElement[] = [];
  private currentOffsets: number[] = [];
  private targetOffsets: number[] = [];
  private rafId: number | null = null;
  private scale = 1.14;

  constructor() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this.images = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-image]'));
    if (!this.images.length) return;

    this.currentOffsets = new Array(this.images.length).fill(0);
    this.targetOffsets = new Array(this.images.length).fill(0);

    this.images.forEach((img) => {
      img.style.transformOrigin = '50% 15%';
      img.style.transform = `scale(${this.scale})`;
      img.style.transition = 'none';
    });

    this.updateTargets();
    window.addEventListener('scroll', () => this.updateTargets(), { passive: true });
    window.addEventListener('resize', () => this.updateTargets(), { passive: true });

    const tick = () => {
      for (let i = 0; i < this.images.length; i++) {
        this.currentOffsets[i] += (this.targetOffsets[i] - this.currentOffsets[i]) * 0.14;
        this.images[i].style.transform = `translate3d(0, ${this.currentOffsets[i].toFixed(2)}px, 0) scale(${this.scale})`;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updateTargets(): void {
    const vh = window.innerHeight || 900;
    for (let i = 0; i < this.images.length; i++) {
      const parent = this.images[i].parentElement;
      if (!parent) continue;
      const rect = parent.getBoundingClientRect();
      const progress = (vh - rect.top) / (vh + rect.height);
      const clamped = Math.max(0, Math.min(1, progress));
      // Keep vertical parallax within safe headroom bounds for 50% 15% transform-origin
      const topSlack = rect.height * (this.scale - 1) * 0.12;
      const bottomSlack = rect.height * (this.scale - 1) * 0.65;
      this.targetOffsets[i] = topSlack - clamped * (topSlack + bottomSlack);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  }
}
