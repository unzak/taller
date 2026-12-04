import "./stage.css";

/**
 * La herramienta de recorte, como la de Photoshop, para cualquier lienzo del
 * taller (Hilo Generator, News Maker y Meme Generator).
 *
 * Con ella puesta, la foto se ve entera dentro de su hueco, con el trozo que
 * se queda marcado por una linea de puntos, los tercios y ocho tiradores; lo
 * que queda fuera se oscurece. Se tira de un lado para cortar en horizontal o
 * en vertical, de una esquina para las dos cosas, o se arrastra el marco
 * entero. Al quitarla, la herramienta que la usa pinta solo el trozo.
 *
 * El recorte se guarda en fracciones del original (0..1), contado sobre el
 * original sin voltear: asi no depende del tamaño de la previa ni del volteo.
 */

export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Lo que se recorta ahora: la foto, su hueco en el lienzo y su recorte. */
export interface CropTarget {
  image: CanvasImageSource;
  /** Tamaño del original, sin recortar. */
  size: Size;
  /** El hueco de la foto, en pixeles de lienzo. */
  area: Box;
  /** Con la foto volteada la vista va espejada, y el marco tambien. */
  flip: boolean;
  crop: Crop | null;
  setCrop: (crop: Crop | null) => void;
}

type Handle = "move" | "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const CURSOR: Record<Handle, string> = {
  move: "move",
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
};

/** Lo mas pequeño que puede quedar el recorte, en fraccion del original. */
const MIN = 0.04;
/** Holgura para coger un tirador, en pixeles de pantalla. */
const GRAB = 16;
const DIM = "rgba(0, 0, 0, 0.58)";
const BACKDROP = "#16181d";

/** El tamaño del trozo que se queda, en pixeles del original. */
export function cropSize(size: Size, crop: Crop | null): Size {
  if (!crop) return size;
  return {
    width: Math.max(1, Math.round(size.width * crop.w)),
    height: Math.max(1, Math.round(size.height * crop.h)),
  };
}

/** El trozo en pixeles del original, para el `drawImage` de nueve argumentos. */
export function cropPixels(size: Size, crop: Crop | null): Box | null {
  if (!crop) return null;
  return { x: crop.x * size.width, y: crop.y * size.height, w: crop.w * size.width, h: crop.h * size.height };
}

/** Pinta la foto, o solo su trozo, en el rectangulo dado. */
export function drawCropped(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  size: Size,
  crop: Crop | null,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const c = cropPixels(size, crop);
  if (c) ctx.drawImage(image, c.x, c.y, c.w, c.h, x, y, w, h);
  else ctx.drawImage(image, x, y, w, h);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** La foto entera encajada en su hueco, con un poco de aire alrededor. */
function fitView(t: CropTarget): Box {
  const a = t.area;
  const pad = Math.min(48, a.w * 0.06, a.h * 0.06);
  const scale = Math.min((a.w - pad * 2) / t.size.width, (a.h - pad * 2) / t.size.height);
  const w = t.size.width * scale;
  const h = t.size.height * scale;
  return { x: a.x + (a.w - w) / 2, y: a.y + (a.h - h) / 2, w, h };
}

/** El recorte tal como se ve, espejado si la foto va volteada. */
function viewCrop(t: CropTarget): Crop {
  const c = t.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  return t.flip ? { ...c, x: 1 - c.x - c.w } : { ...c };
}

function storeCrop(t: CropTarget, c: Crop): void {
  const full = c.x <= 0.0005 && c.y <= 0.0005 && c.w >= 0.999 && c.h >= 0.999;
  t.setCrop(full ? null : t.flip ? { ...c, x: 1 - c.x - c.w } : c);
}

function frame(view: Box, c: Crop): Box {
  return { x: view.x + c.x * view.w, y: view.y + c.y * view.h, w: c.w * view.w, h: c.h * view.h };
}

function handleAt(p: { x: number; y: number }, r: Box, tol: number): Handle | null {
  const l = Math.abs(p.x - r.x) <= tol;
  const rt = Math.abs(p.x - (r.x + r.w)) <= tol;
  const tp = Math.abs(p.y - r.y) <= tol;
  const b = Math.abs(p.y - (r.y + r.h)) <= tol;
  const inX = p.x >= r.x - tol && p.x <= r.x + r.w + tol;
  const inY = p.y >= r.y - tol && p.y <= r.y + r.h + tol;
  if (tp && l) return "nw";
  if (tp && rt) return "ne";
  if (b && l) return "sw";
  if (b && rt) return "se";
  if (tp && inX) return "n";
  if (b && inX) return "s";
  if (l && inY) return "w";
  if (rt && inY) return "e";
  if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) return "move";
  return null;
}

/**
 * El estado de la herramienta en un lienzo. La herramienta que la usa le pasa
 * los punteros mientras esta puesta (`active`) y llama a `draw` despues de
 * pintar su previa.
 */
export class CropTool {
  active = false;
  private drag: { handle: Handle; start: Crop; x: number; y: number } | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly target: () => CropTarget | null,
    private readonly redraw: () => void,
  ) {}

  private scale(): number {
    return this.canvas.width / this.canvas.getBoundingClientRect().width;
  }

  private point(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const k = this.scale();
    return { x: (e.clientX - rect.left) * k, y: (e.clientY - rect.top) * k };
  }

  /** Pulsar: si cae en un tirador o dentro del marco, empieza a tirar. */
  down(e: PointerEvent): void {
    const t = this.target();
    if (!t) return;
    const start = viewCrop(t);
    const handle = handleAt(this.point(e), frame(fitView(t), start), GRAB * this.scale());
    if (!handle) return;
    this.drag = { handle, start, x: e.clientX, y: e.clientY };
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Un puntero que ya no esta: el arrastre sigue igual sin captura.
    }
  }

  move(e: PointerEvent): void {
    const t = this.target();
    if (!t) return;
    const view = fitView(t);
    if (!this.drag) {
      // Sin arrastre, el cursor dice que hace cada sitio del marco.
      const h = handleAt(this.point(e), frame(view, viewCrop(t)), GRAB * this.scale());
      this.canvas.style.cursor = h ? CURSOR[h] : "default";
      return;
    }
    const k = this.scale();
    const du = ((e.clientX - this.drag.x) * k) / view.w;
    const dv = ((e.clientY - this.drag.y) * k) / view.h;
    const st = this.drag.start;
    const handle = this.drag.handle;
    let left = st.x;
    let top = st.y;
    let right = st.x + st.w;
    let bottom = st.y + st.h;
    if (handle === "move") {
      left = clamp(st.x + du, 0, 1 - st.w);
      top = clamp(st.y + dv, 0, 1 - st.h);
      right = left + st.w;
      bottom = top + st.h;
    } else {
      if (handle.includes("w")) left = clamp(st.x + du, 0, right - MIN);
      if (handle.includes("e")) right = clamp(st.x + st.w + du, left + MIN, 1);
      if (handle.includes("n")) top = clamp(st.y + dv, 0, bottom - MIN);
      if (handle.includes("s")) bottom = clamp(st.y + st.h + dv, top + MIN, 1);
    }
    storeCrop(t, { x: left, y: top, w: right - left, h: bottom - top });
    this.redraw();
  }

  up(): void {
    this.drag = null;
  }

  /** Pone o quita la herramienta. Sin foto que recortar no se pone. */
  set(on: boolean): void {
    this.active = on && this.target() !== null;
    this.drag = null;
    if (!this.active) this.canvas.style.cursor = "";
  }

  /**
   * Encima de la previa (ni en la miniatura ni en la pieza): la foto entera
   * en su hueco, oscurecida fuera del recorte, con el marco y sus tiradores.
   */
  draw(ctx: CanvasRenderingContext2D): void {
    if (!this.active) return;
    const t = this.target();
    if (!t) return;
    const k = this.scale();
    const view = fitView(t);
    const r = frame(view, viewCrop(t));
    const a = t.area;

    ctx.save();
    ctx.beginPath();
    ctx.rect(a.x, a.y, a.w, a.h);
    ctx.clip();
    ctx.fillStyle = BACKDROP;
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (t.flip) {
      ctx.save();
      ctx.translate(view.x + view.w, view.y);
      ctx.scale(-1, 1);
      ctx.drawImage(t.image, 0, 0, view.w, view.h);
      ctx.restore();
    } else {
      ctx.drawImage(t.image, view.x, view.y, view.w, view.h);
    }

    // Lo que se va: la foto menos el marco, oscurecido.
    ctx.beginPath();
    ctx.rect(view.x, view.y, view.w, view.h);
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = DIM;
    ctx.fill("evenodd");

    // El marco de puntos: blanco sobre negro, para que se vea en cualquier foto.
    ctx.lineWidth = 2 * k;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.setLineDash([3 * k, 4 * k]);
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.setLineDash([]);

    // Los tercios, como en Photoshop, para cuadrar.
    ctx.lineWidth = k;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    for (const f of [1 / 3, 2 / 3]) {
      ctx.moveTo(r.x + r.w * f, r.y);
      ctx.lineTo(r.x + r.w * f, r.y + r.h);
      ctx.moveTo(r.x, r.y + r.h * f);
      ctx.lineTo(r.x + r.w, r.y + r.h * f);
    }
    ctx.stroke();

    // Los ocho tiradores.
    const hs = 12 * k;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.lineWidth = 1.5 * k;
    const xs = [r.x, r.x + r.w / 2, r.x + r.w];
    const ys = [r.y, r.y + r.h / 2, r.y + r.h];
    for (const [i, x] of xs.entries()) {
      for (const [j, y] of ys.entries()) {
        if (i === 1 && j === 1) continue;
        ctx.fillRect(x - hs / 2, y - hs / 2, hs, hs);
        ctx.strokeRect(x - hs / 2, y - hs / 2, hs, hs);
      }
    }
    ctx.restore();
  }
}

