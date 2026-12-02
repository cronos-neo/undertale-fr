interface Spark {
  x: number; y: number; vx: number; vy: number; size: number; rot: number; vr: number; col: string; life: number;
}

const SPR_PATHS: Record<string, string> = {
  sans: '/assets/images/undertale/spr_sans_d_0.webp',
  papyrus: '/assets/images/undertale/spr_papyrus_d_0.webp',
  undyne: '/assets/images/undertale/spr_undyne_d_0.webp',
  mettex: '/assets/images/undertale/spr_mettex_npc_0.webp',
  blooky: '/assets/images/undertale/spr_napstablook_d_headphone.webp',
  tem: '/assets/images/undertale/spr_tembattle_1.webp',
};

const SPR_CACHE: Record<string, HTMLImageElement> = {};

function ensureSprites(): void {
  if (typeof Image === 'undefined') return;
  for (const [k, src] of Object.entries(SPR_PATHS)) {
    if (!SPR_CACHE[k]) {
      const img = new Image();
      img.src = src;
      SPR_CACHE[k] = img;
    }
  }
}

export class AnthanCardFxRenderer {
  private raf: number | null = null;
  private sparks: Spark[] = [];
  private activeFx = '';

  constructor(private getCanvas: () => HTMLCanvasElement | null) {}

  burst(color: string, count = 26): void {
    const canvas = this.getCanvas();
    const cw = canvas?.clientWidth || 600;
    const palette = [color || '#ffffff', '#facc15', '#38bdf8', '#f472b6', '#4ade80'];
    this.sparks = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * cw,
      y: -6 - Math.random() * 20,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 1.4 + Math.random() * 2.4,
      size: 2 + Math.floor(Math.random() * 4),
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2,
      col: palette[i % palette.length],
      life: 1.0,
    }));
  }

  start(fxName: string): void {
    this.stop();
    ensureSprites();
    this.activeFx = fxName || '';
    const canvas = this.getCanvas();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (!this.activeFx && !this.sparks.length) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const startMs = performance.now();
    const drawSpr = (key: string, x: number, y: number, w: number, h: number, a = 0.36) => {
      const img = SPR_CACHE[key];
      if (!img?.complete || !img.naturalWidth) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
    };

    const tick = (now: number) => {
      const cw = canvas.clientWidth || 600;
      const ch = canvas.clientHeight || 200;
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ctx.clearRect(0, 0, cw, ch);
      const t = (now - startMs) / 1000;

      if (this.activeFx === 'fx-ice' || this.activeFx === 'fx-water') {
        ctx.fillStyle = this.activeFx === 'fx-ice' ? 'rgba(224,242,254,0.6)' : 'rgba(56,189,248,0.45)';
        for (let i = 0; i < 20; i++) {
          const x = ((i * 53 + Math.sin(t + i) * 16) % cw + cw) % cw;
          const y = (t * (28 + (i % 4) * 10) + i * 37) % ch;
          ctx.fillRect(x, y, 3, 3);
        }
      } else if (this.activeFx === 'fx-evil' || this.activeFx === 'fx-flames') {
        for (let i = 0; i < 18; i++) {
          const life = (t * 0.8 + i * 0.19) % 1;
          ctx.fillStyle = i % 3 === 0 ? `rgba(253,224,71,${(1 - life) * 0.45})` : `rgba(239,68,68,${(1 - life) * 0.5})`;
          ctx.fillRect((i * 57 + Math.sin(t + i) * 12) % cw, ch - life * ch * 0.9, 3, 4);
        }
      } else if (this.activeFx === 'fx-mettaton') {
        const beam = cw * (0.5 + 0.4 * Math.sin(t * 1.8));
        ctx.fillStyle = 'rgba(236,72,153,0.18)';
        ctx.beginPath(); ctx.moveTo(cw * 0.5, 0); ctx.lineTo(beam - 50, ch); ctx.lineTo(beam + 50, ch); ctx.closePath(); ctx.fill();
        drawSpr('mettex', cw - 68, ch - 68 + Math.sin(t * 7) * 3, 44, 58, 0.42);
      } else if (this.activeFx === 'fx-sans') {
        drawSpr('sans', cw - 52, ch - 56, 36, 46, 0.34);
      } else if (this.activeFx === 'fx-spears') {
        drawSpr('undyne', cw - 56, ch - 64, 40, 58, 0.28);
      } else if (this.activeFx === 'fx-anthanome') {
        drawSpr('blooky', cw - 56, 24 + Math.sin(t * 2.2) * 8, 36, 48, 0.4);
      } else if (this.activeFx === 'fx-temmie') {
        drawSpr('tem', cw - 62, ch - 52 + Math.sin(t * 7) * 4, 46, 46, 0.38);
      }

      if (this.sparks.length) {
        this.sparks = this.sparks.filter((p) => p.life > 0.04 && p.y < ch + 10);
        for (const p of this.sparks) {
          p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life *= 0.975;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life * 0.85);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.col;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
          ctx.restore();
        }
      }
      if (this.activeFx === fxName || this.sparks.length) {
        this.raf = requestAnimationFrame(tick);
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
  }
}
