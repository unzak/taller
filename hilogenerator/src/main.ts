import { loadEmoji as loadEmojiFont, onEmojiLoad } from "../../comun/emoji.js";
import { encode } from "../../comun/encode.js";
import {
  CANVAS_H,
  CANVAS_W,
  COLORS,
  BAND_PAD_MAX,
  BAND_PAD_MIN,
  BIG_SCALE,
  BIG_SCALE_MAX,
  BIG_SCALE_MIN,
  INSET,
  MARGIN_MAX,
  MARGIN_MIN,
  FONTS,
  TIKTOK_POS,
  styleFor,
  ZOOM_MAX,
  ZOOM_MIN,
  MEDIA_ZOOM_MIN,
  MEDIA_BG,
  type MediaBg,
  type Look,
  type Style,
} from "./format.js";
import {
  clampInsetOffset,
  clampMediaOffset,
  computeLayout,
  hitsInset,
  render,
  renderPlate,
  resetMetrics,
  zoomMediaAt,
  type Inset,
  type MediaTransform,
  type Rect,
  type RenderOptions,
} from "./render.js";
import { historial, newId, type SavedFile } from "../../comun/historial.js";
import { nav } from "../../comun/nav.js";
import { applyFixes, check, type Issue } from "../../comun/spell.js";
import "./style.css";

nav("hilogenerator");

function need<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id} en el HTML`);
  return el as unknown as T;
}

const stripEl = need<HTMLDivElement>("strip");
const moveLeftEl = need<HTMLButtonElement>("move-left");
const moveRightEl = need<HTMLButtonElement>("move-right");
const removeEl = need<HTMLButtonElement>("remove");
const duplicateEl = need<HTMLButtonElement>("duplicate");
const kindHintEl = need<HTMLParagraphElement>("kind-hint");
const lookEls: Record<Look, HTMLButtonElement> = {
  classic: need<HTMLButtonElement>("look-classic"),
  tiktok: need<HTMLButtonElement>("look-tiktok"),
};
const tiktokFieldsEl = need<HTMLDivElement>("tiktok-fields");
const tkBoxEl = need<HTMLInputElement>("tk-box");
const alignEls = {
  center: need<HTMLButtonElement>("align-center"),
  left: need<HTMLButtonElement>("align-left"),
};
const textNameEl = need<HTMLSpanElement>("text-name");
const bandPadNameEl = need<HTMLSpanElement>("band-pad-name");
const bandPadNoteEl = need<HTMLSpanElement>("band-pad-note");
const marginTopFieldEl = need<HTMLDivElement>("margin-top-field");
const marginBottomFieldEl = need<HTMLDivElement>("margin-bottom-field");
const marginsTitleEl = need<HTMLHeadingElement>("margins-title");
const bandPadFieldEl = need<HTMLInputElement>("band-pad").closest<HTMLDivElement>(".field")!;
const resetAllEl = need<HTMLButtonElement>("reset-all");
const arrowFieldEl = need<HTMLLabelElement>("arrow-field");
const arrowEl = need<HTMLInputElement>("arrow");
const textEl = need<HTMLTextAreaElement>("text");
const sizeEl = need<HTMLInputElement>("size");
const sizeValueEl = need<HTMLSpanElement>("size-value");
const hlEl = need<HTMLInputElement>("hl");
const hlValueEl = need<HTMLSpanElement>("hl-value");
const topSectionEl = need<HTMLDetailsElement>("top-section");
const topTextEl = need<HTMLTextAreaElement>("top-text");
const topSizeEl = need<HTMLInputElement>("top-size");
const topSizeValueEl = need<HTMLSpanElement>("top-size-value");
const marginTopEl = need<HTMLInputElement>("margin-top");
const marginTopValueEl = need<HTMLSpanElement>("margin-top-value");
const marginBottomEl = need<HTMLInputElement>("margin-bottom");
const marginBottomValueEl = need<HTMLSpanElement>("margin-bottom-value");
const bandPadEl = need<HTMLInputElement>("band-pad");
const bandPadValueEl = need<HTMLSpanElement>("band-pad-value");
const dropEl = need<HTMLDivElement>("drop");
const fileEl = need<HTMLInputElement>("file");
const pickEl = need<HTMLButtonElement>("pick");
const file2El = need<HTMLInputElement>("file2");
const addPhotoEl = need<HTMLButtonElement>("add-photo");
const fileListEl = need<HTMLDivElement>("file-list");
const zoomEl = need<HTMLInputElement>("zoom");
const zoomWhichEl = need<HTMLSpanElement>("zoom-which");
const insetSectionEl = need<HTMLDetailsElement>("inset-section");
const insetFileEl = need<HTMLInputElement>("inset-file");
const insetPickEl = need<HTMLButtonElement>("inset-pick");
const insetClearEl = need<HTMLButtonElement>("inset-clear");
const insetNameEl = need<HTMLParagraphElement>("inset-name");
const insetSizeEl = need<HTMLInputElement>("inset-size");
const insetSizeValueEl = need<HTMLSpanElement>("inset-size-value");
const insetImageEl = need<HTMLDivElement>("inset-image");
const insetZoomEl = need<HTMLInputElement>("inset-zoom");
const insetModeEls = {
  move: need<HTMLButtonElement>("inset-move"),
  frame: need<HTMLButtonElement>("inset-frame"),
};
const zoomValueEl = need<HTMLSpanElement>("zoom-value");
const textColorEl = need<HTMLInputElement>("color-text");
const highlightEl = need<HTMLInputElement>("color-highlight");
const generateEl = need<HTMLButtonElement>("generate");
const progressEl = need<HTMLDivElement>("progress");
const progressBarEl = need<HTMLDivElement>("progress-bar");
const statusEl = need<HTMLParagraphElement>("status");
const previewEl = need<HTMLCanvasElement>("preview");
const previewInfoEl = need<HTMLParagraphElement>("preview-info");
const flipEl = need<HTMLButtonElement>("flip");
const bgEl = need<HTMLButtonElement>("bg");
const barsEl = need<HTMLDivElement>("bars");
const playEl = need<HTMLButtonElement>("play");
const seekEl = need<HTMLInputElement>("seek");
const seekValueEl = need<HTMLSpanElement>("seek-value");
const trimTrackEl = need<HTMLDivElement>("trim-track");
const trimSpanEl = need<HTMLDivElement>("trim-span");
const trimInEl = need<HTMLDivElement>("trim-in");
const trimOutEl = need<HTMLDivElement>("trim-out");
const trimValueEl = need<HTMLSpanElement>("trim-value");
const outputEl = need<HTMLElement>("output");
const resultsEl = need<HTMLDivElement>("results");
const reviewEl = need<HTMLDivElement>("review");
const reviewTitleEl = need<HTMLParagraphElement>("review-title");
const reviewListEl = need<HTMLUListElement>("review-list");
const reviewFixEl = need<HTMLDivElement>("review-fix");
const reviewProposalEl = need<HTMLParagraphElement>("review-proposal");
const fixEl = need<HTMLButtonElement>("fix");
const downloadEl = need<HTMLButtonElement>("download");
const previewPanelEl = need<HTMLElement>("preview-panel");
const sourcesEl = need<HTMLDivElement>("sources");
const miniEl = need<HTMLDivElement>("mini");
const miniCanvasEl = need<HTMLCanvasElement>("mini-canvas");
const miniCloseEl = need<HTMLButtonElement>("mini-close");
const newWorkEl = need<HTMLButtonElement>("new-work");
const historyEl = need<HTMLElement>("history");

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador no soporta canvas 2D");
  return ctx;
}

const previewCtx = context(previewEl);
const miniCtx = context(miniCanvasEl);

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// --- El hilo ----------------------------------------------------------------

type Media =
  | { kind: "image"; id: string; el: HTMLImageElement; file: File; url: string; size: Size }
  | { kind: "video"; id: string; el: HTMLVideoElement; file: File; url: string; size: Size };

interface Size {
  width: number;
  height: number;
}

/** Una imagen o un video de la pieza, con su encuadre y su volteo. */
interface Item {
  media: Media;
  transform: MediaTransform;
  flip: boolean;
  /** El recorte, o null con la imagen entera. Solo en imagenes. */
  crop: Crop | null;
}

/**
 * El trozo del original que se queda, en fracciones de su ancho y su alto
 * (0..1), contado sobre el original sin voltear.
 */
interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** El tamaño con el que cuenta la composicion: el del recorte, si lo hay. */
function itemSize(it: Item): Size {
  const c = it.crop;
  if (!c) return it.media.size;
  return {
    width: Math.max(1, Math.round(it.media.size.width * c.w)),
    height: Math.max(1, Math.round(it.media.size.height * c.h)),
  };
}

function cropPixels(it: Item): Rect | null {
  const c = it.crop;
  if (!c) return null;
  const { width, height } = it.media.size;
  return { x: c.x * width, y: c.y * height, w: c.w * width, h: c.h * height };
}

/**
 * Una pieza del hilo. Todo lo que la define vive aqui y no en los controles:
 * los controles enseñan la pieza abierta, y al generar hay que poder pintar
 * tambien las que no lo estan.
 */
interface Slide {
  /** CLASSIC o TIKTOK. Cada pieza el suyo. */
  look: Look;
  text: string;
  size: number;
  /** El apartado del texto superior abierto es el texto superior puesto. */
  topOn: boolean;
  topText: string;
  topSize: number;
  marginBottom: number;
  marginTop: number;
  marginSide: number;
  bandPad: number;
  /** Lo que crece lo +destacado+. Lo *resaltado* solo cambia de color. */
  bigScale: number;
  /** La flecha del pie. Solo cuenta en la portada. */
  arrow: boolean;
  /** Ninguna, una, o dos que se reparten la ventana. Como mucho un video. */
  items: Item[];
  /** A cual de las dos le hablan el zoom y el volteo: la ultima tocada. */
  active: number;
  /** La mosca. Existe siempre; sale cuando su apartado esta abierto. */
  inset: Inset & { on: boolean; media: Media | null };
  /** TIKTOK: el centro del texto, que se arrastra a cualquier sitio. */
  pos: { x: number; y: number };
  /** Centrado o a la izquierda. Arranca en lo que pide el estilo. */
  align: "center" | "left";
  /** TIKTOK: trazo negro y caja de fondo, cada uno por su lado. */
  box: boolean;
  /** El fondo alrededor de una imagen achicada: blanco o negro. */
  bg: MediaBg;
  /** Tramo del video que se exporta. Arranca abarcandolo entero. */
  trim: { start: number; end: number };
  /** Su miniatura en la tira: una copia de la ultima previa. */
  thumb: HTMLCanvasElement;
}

/**
 * Los colores del texto van por aspecto y valen para todas las piezas de ese
 * aspecto: el blanco y amarillo de NEW no sirven sobre la banda blanca de
 * CLASSIC. Cambiar un color en una pieza lo cambia en las de su mismo aspecto.
 */
type Colors = Record<Look, { text: string; highlight: string }>;

function defaultColors(): Colors {
  const of = (l: Look) => ({
    text: styleFor(l).colorText,
    highlight: styleFor(l).colorHighlight,
  });
  return { classic: of("classic"), tiktok: of("tiktok") };
}

let colors: Colors = defaultColors();

function styleOf(s: Slide): Style {
  return styleFor(s.look);
}

/** Las medidas de partida de una pieza, segun su tipo y el aspecto del hilo. */
function applyDefaults(s: Slide): void {
  const style = styleOf(s);
  s.size = style.size;
  s.topSize = style.size;
  s.marginBottom = style.marginBottom;
  s.marginTop = style.marginTop;
  s.marginSide = style.marginSide;
  s.bandPad = style.bandPad;
  s.pos = { ...TIKTOK_POS };
  s.align = style.align;
}

function newSlide(look: Look = "classic"): Slide {
  const thumb = document.createElement("canvas");
  thumb.width = 108;
  thumb.height = 144;
  return {
    look,
    text: "",
    size: styleFor(look).size,
    topOn: false,
    topText: "",
    topSize: styleFor(look).size,
    marginBottom: styleFor(look).marginBottom,
    marginTop: styleFor(look).marginTop,
    marginSide: styleFor(look).marginSide,
    bandPad: styleFor(look).bandPad,
    bigScale: BIG_SCALE,
    arrow: true,
    items: [],
    active: 0,
    inset: {
      on: false,
      media: null,
      source: null,
      size: null,
      cx: INSET.cx,
      cy: INSET.cy,
      radius: INSET.radius,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    },
    pos: { ...TIKTOK_POS },
    // La caja va puesta de partida: TIKTOK sale con fondo blanco, que es el
    // color de partida de su texto, y la letra en negro para que se lea.
    box: true,
    bg: "white",
    align: styleFor(look).align,
    trim: { start: 0, end: 0 },
    thumb,
  };
}

const slides: Slide[] = [newSlide()];
let current = 0;
let busy = false;

function cur(): Slide {
  return slides[current]!;
}

/** La imagen a la que le hablan el zoom y el volteo, o null si no hay. */
function item(s: Slide = cur()): Item | null {
  return s.items[s.active] ?? s.items[0] ?? null;
}

/** El video de una pieza y el hueco que ocupa. Como mucho hay uno. */
function videoOf(s: Slide): { index: number; el: HTMLVideoElement; file: File } | null {
  for (const [index, it] of s.items.entries()) {
    if (it.media.kind === "video") return { index, el: it.media.el, file: it.media.file };
  }
  return null;
}

/** El <video> de la pieza abierta, o null si no lleva video. */
function video(): HTMLVideoElement | null {
  return videoOf(cur())?.el ?? null;
}

function options(s: Slide, placeholder: boolean): RenderOptions {
  loadEmoji(s.text + (s.topOn ? s.topText : ""));
  return {
    look: s.look,
    items: s.items.map((it) => ({
      source: it.media.el,
      size: itemSize(it),
      crop: cropPixels(it),
      transform: it.transform,
      flip: it.flip,
      video: it.media.kind === "video",
    })),
    inset: s.inset.on ? s.inset : null,
    bottom: { text: s.text, size: s.size },
    top: s.topOn ? { text: s.topText, size: s.topSize } : null,
    marginBottom: s.marginBottom,
    marginTop: s.marginTop,
    marginSide: s.marginSide,
    bandPad: s.bandPad,
    bigScale: s.bigScale,
    arrow: s.arrow,
    colorText: colors[s.look].text,
    colorHighlight: colors[s.look].highlight,
    placeholder,
    pos: s.pos,
    box: s.box,
    mediaBg: MEDIA_BG[s.bg],
    align: s.align,
  };
}

/**
 * La letra de los emojis llega a trozos: Google la sirve partida y el
 * navegador baja solo el trozo de los emojis que se usan. El lienzo no espera
 * a nadie, asi que cuando aparece uno sin su trozo se pide y, al llegar, se
 * vuelve a pintar todo.
 */
function loadEmoji(text: string): void {
  void loadEmojiFont(text);
}

function setStatus(message: string, kind: "" | "error" = ""): void {
  statusEl.textContent = message;
  statusEl.className = kind === "error" ? "status error" : "status";
}

/**
 * Espera a las dos letras antes de medir. Sin esto la primera pasada mide con
 * la de respaldo y el texto sale partido por donde no es.
 */
async function ensureFonts(): Promise<void> {
  try {
    await Promise.all(
      FONTS.map((font) => document.fonts.load(`${font.weight} 64px "${font.family}"`)),
    );
    await document.fonts.ready;
  } catch {
    setStatus("No se pudieron cargar las tipografías; se usarán las de respaldo.", "error");
  }
  resetMetrics();
}

// --- La tira ----------------------------------------------------------------

function label(s: Slide, i: number): string {
  return String(i + 1).padStart(2, "0");
}

function showStrip(): void {
  const items: HTMLElement[] = slides.map((s, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = i === current ? "thumb is-current" : "thumb";
    btn.append(s.thumb, label(s, i));
    btn.addEventListener("click", () => select(i));
    return btn;
  });
  const add = document.createElement("button");
  add.type = "button";
  add.className = "thumb thumb-add";
  add.textContent = "+";
  add.title = "Añadir una slide";
  add.setAttribute("aria-label", "Añadir una slide");
  add.addEventListener("click", () => {
    // La nueva hereda el aspecto de la abierta: lo normal es seguir igual.
    slides.push(newSlide(cur().look));
    select(slides.length - 1);
  });
  stripEl.replaceChildren(...items, add);

  moveLeftEl.disabled = current === 0;
  moveRightEl.disabled = current === slides.length - 1;
  removeEl.disabled = slides.length === 1;
}

function select(i: number): void {
  pausePreview();
  cropping = false;
  current = clamp(i, 0, slides.length - 1);
  showStrip();
  showSlide();
  draw();
}

function move(by: number): void {
  const to = current + by;
  if (to < 0 || to >= slides.length) return;
  const [s] = slides.splice(current, 1);
  slides.splice(to, 0, s!);
  select(to);
}

moveLeftEl.addEventListener("click", () => move(-1));
moveRightEl.addEventListener("click", () => move(1));

removeEl.addEventListener("click", () => {
  if (slides.length === 1) return;
  pausePreview();
  const [gone] = slides.splice(current, 1);
  if (gone) dropSlide(gone);
  select(Math.min(current, slides.length - 1));
});

/**
 * Una copia de la pieza, con todo: texto, medidas, encuadres y archivos. Cada
 * archivo se vuelve a abrir, porque una pieza suelta lo suyo al eliminarse y
 * la otra se quedaria sin el; pero con el mismo id, asi que el historial lo
 * guarda una sola vez.
 */
async function duplicateSlide(src: Slide): Promise<Slide> {
  const s = newSlide(src.look);
  const { items, inset, thumb, ...rest } = src;
  Object.assign(s, structuredClone(rest));
  const reopen = (m: Media): Promise<Media> =>
    m.kind === "video" ? openVideo(m.file, m.id) : openImage(m.file, m.id);
  for (const it of items) {
    s.items.push({
      media: await reopen(it.media),
      transform: { ...it.transform },
      flip: it.flip,
      crop: it.crop ? { ...it.crop } : null,
    });
  }
  const { media, source, size, ...place } = inset;
  Object.assign(s.inset, place);
  if (media) {
    const copy = await reopen(media);
    s.inset.media = copy;
    s.inset.source = copy.el;
    s.inset.size = copy.size;
  }
  s.thumb.getContext("2d")?.drawImage(thumb, 0, 0);
  return s;
}

duplicateEl.addEventListener("click", async () => {
  if (duplicateEl.disabled) return;
  duplicateEl.disabled = true;
  try {
    const at = current;
    const copy = await duplicateSlide(cur());
    // Justo detras de la que se duplica, y se abre la copia.
    slides.splice(at + 1, 0, copy);
    select(at + 1);
    historico.schedule();
  } catch {
    setStatus("No se pudo duplicar la pieza.", "error");
  } finally {
    duplicateEl.disabled = false;
  }
});

/** Pasa la pieza abierta a los controles. Lo contrario lo hacen sus `input`. */
function showSlide(): void {
  const s = cur();
  const style = styleOf(s);

  for (const l of ["classic", "tiktok"] as const) {
    lookEls[l].setAttribute("aria-checked", String(s.look === l));
  }
  const look = s.look;
  const classic = look === "classic";
  const tiktok = look === "tiktok";
  textColorEl.value = colors[look].text;
  highlightEl.value = colors[look].highlight;
  kindHintEl.textContent = classic
    ? "Banda blanca arriba con el texto en negro y la imagen debajo."
    : "La imagen entera y el texto suelto encima, como en TikTok.";

  // CLASSIC y TIKTOK tienen un solo texto: sin texto superior aparte ni margen
  // inferior. En CLASSIC el margen superior pasa a los margenes, que es donde
  // se busca; en TIKTOK no hay margenes de arriba y abajo, ni banda: el texto
  // se coloca arrastrandolo.
  textNameEl.textContent = "Texto";
  topSectionEl.hidden = true;
  marginBottomFieldEl.hidden = true;
  bandPadFieldEl.hidden = tiktok;
  tiktokFieldsEl.hidden = !tiktok;
  tkBoxEl.checked = s.box;
  for (const a of ["center", "left"] as const) {
    alignEls[a].setAttribute("aria-checked", String(s.align === a));
  }
  if (classic) marginsTitleEl.after(marginTopFieldEl);
  else topSectionEl.append(marginTopFieldEl);
  bandPadNameEl.textContent = classic ? "Blanco bajo el texto" : "Negro sobre el texto";
  bandPadNoteEl.textContent = classic ? "hasta la imagen" : "antes del difuminado";

  for (const el of [sizeEl, topSizeEl]) {
    el.min = String(style.sizeMin);
    el.max = String(style.sizeMax);
  }
  textEl.value = s.text;
  topTextEl.value = s.topText;
  topSectionEl.open = s.topOn;

  arrowFieldEl.hidden = !style.arrow;
  arrowEl.checked = s.arrow;

  showFiles();
  showActive();
  showInset();
  barsEl.hidden = !video();
  showTrim();
  showPlay();
  showTime();
}

for (const l of ["classic", "tiktok"] as const) {
  lookEls[l].addEventListener("click", () => {
    const s = cur();
    if (s.look === l) return;
    s.look = l;
    // Solo cambia la pieza abierta: sus medidas vuelven a las de partida del
    // aspecto nuevo. El texto, los archivos y los encuadres se quedan.
    applyDefaults(s);
    showSlide();
    draw();
  });
}


for (const a of ["center", "left"] as const) {
  alignEls[a].addEventListener("click", () => {
    const s = cur();
    if (s.align === a) return;
    s.align = a;
    showSlide();
    draw();
  });
}

tkBoxEl.addEventListener("change", () => {
  const s = cur();
  s.box = tkBoxEl.checked;
  draw();
});
textEl.addEventListener("input", () => {
  cur().text = textEl.value;
  draw();
});
topTextEl.addEventListener("input", () => {
  cur().topText = topTextEl.value;
  draw();
});
sizeEl.addEventListener("input", () => {
  cur().size = Number(sizeEl.value);
  draw();
});
topSizeEl.addEventListener("input", () => {
  cur().topSize = Number(topSizeEl.value);
  draw();
});
arrowEl.addEventListener("change", () => {
  cur().arrow = arrowEl.checked;
  draw();
});
hlEl.addEventListener("input", () => {
  cur().bigScale = Number(hlEl.value);
  draw();
});
bandPadEl.addEventListener("input", () => {
  cur().bandPad = Number(bandPadEl.value);
  draw();
});
marginBottomEl.addEventListener("input", () => {
  cur().marginBottom = Number(marginBottomEl.value);
  draw();
});
marginTopEl.addEventListener("input", () => {
  cur().marginTop = Number(marginTopEl.value);
  draw();
});
topSectionEl.addEventListener("toggle", () => {
  cur().topOn = topSectionEl.open;
  draw();
});
/** Un color nuevo vale para todas las piezas del aspecto de la abierta. */
function setColors(): void {
  const look = cur().look;
  colors[look] = { text: textColorEl.value, highlight: highlightEl.value };
  for (const s of slides) if (s !== cur() && s.look === look) paintThumb(s);
  draw();
}
for (const el of [textColorEl, highlightEl]) el.addEventListener("input", setColors);

// --- Volver al valor por defecto --------------------------------------------

/**
 * Cada barra, con el valor del que parte. Casi todo aqui se mueve tambien con
 * un gesto sobre la previa, y un gesto se escapa con facilidad: en cuanto una
 * barra deja de estar en su sitio le sale al lado el boton que la devuelve.
 *
 * Va barra a barra y no en un solo boton para todo, porque lo normal es haber
 * movido una sin querer y querer conservar las demas.
 */
interface Reset {
  input: HTMLInputElement;
  get: (s: Slide) => number;
  def: (s: Slide) => number;
  set: (s: Slide, value: number) => void;
}

const RESETS: Reset[] = [
  { input: sizeEl, get: (s) => s.size, def: (s) => styleOf(s).size, set: (s, v) => (s.size = v) },
  { input: hlEl, get: (s) => s.bigScale, def: () => BIG_SCALE, set: (s, v) => (s.bigScale = v) },
  {
    input: topSizeEl,
    get: (s) => s.topSize,
    def: (s) => styleOf(s).size,
    set: (s, v) => (s.topSize = v),
  },
  {
    input: marginTopEl,
    get: (s) => s.marginTop,
    def: (s) => styleOf(s).marginTop,
    set: (s, v) => (s.marginTop = v),
  },
  {
    input: marginBottomEl,
    get: (s) => s.marginBottom,
    def: (s) => styleOf(s).marginBottom,
    set: (s, v) => (s.marginBottom = v),
  },
  {
    input: bandPadEl,
    get: (s) => s.bandPad,
    def: (s) => styleOf(s).bandPad,
    set: (s, v) => (s.bandPad = v),
  },
  {
    input: zoomEl,
    get: (s) => item(s)?.transform.zoom ?? 1,
    def: () => 1,
    // Volver al tamaño de partida es tambien volver al centro: con el zoom a 1
    // no sobra imagen que mover a lo ancho o a lo alto, segun el formato.
    set: (s) => {
      const it = item(s);
      if (it) it.transform = { zoom: 1, offsetX: 0, offsetY: 0 };
    },
  },
  {
    input: insetSizeEl,
    get: (s) => s.inset.radius,
    def: () => INSET.radius,
    set: (s, v) => (s.inset.radius = v),
  },
  { input: insetZoomEl, get: (s) => s.inset.zoom, def: () => 1, set: (s, v) => (s.inset.zoom = v) },
];

const resetButtons = RESETS.map((r) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "reset";
  btn.textContent = "↺ por defecto";
  btn.title = "Volver al valor por defecto";
  btn.hidden = true;
  btn.addEventListener("click", (e) => {
    // Va dentro del `label`: sin esto, pulsarlo le daria ademas el foco a la barra.
    e.preventDefault();
    r.set(cur(), r.def(cur()));
    draw();
  });
  document.querySelector(`label[for="${r.input.id}"]`)?.append(btn);
  return btn;
});

/** true cuando la barra no esta en su valor de partida. */
function moved(r: Reset, s: Slide): boolean {
  return Math.abs(r.get(s) - r.def(s)) >= 0.005;
}

/** Algun encuadre de la pieza no esta en el centro y a su tamaño. */
/** El texto de TIKTOK no esta donde arranca. */
function placed(s: Slide): boolean {
  return s.look === "tiktok" && (s.pos.x !== TIKTOK_POS.x || s.pos.y !== TIKTOK_POS.y);
}

function framed(s: Slide): boolean {
  return s.items.some(
    (it) => it.transform.zoom !== 1 || it.transform.offsetX !== 0 || it.transform.offsetY !== 0,
  );
}

/**
 * Enseña el boton solo en las barras que no estan en su valor de partida, y
 * deja pulsar el de todo solo cuando hay algo que devolver.
 */
function showResets(): void {
  const s = cur();
  RESETS.forEach((r, i) => {
    const btn = resetButtons[i];
    if (btn) btn.hidden = !moved(r, s);
  });
  resetAllEl.disabled = !RESETS.some((r) => moved(r, s)) && !framed(s) && !placed(s);
}

// Todo de una vez, para la pieza abierta: las medidas y el encuadre de sus
// imagenes. No toca ni el texto, ni los archivos, ni donde este la mosca, que
// no son tamaños y no se mueven sin querer.
resetAllEl.addEventListener("click", () => {
  const s = cur();
  for (const r of RESETS) r.set(s, r.def(s));
  s.pos = { ...TIKTOK_POS };
  resetFraming(s);
  draw();
});

// --- Colores ----------------------------------------------------------------

for (const row of document.querySelectorAll<HTMLDivElement>(".swatches")) {
  const target = need<HTMLInputElement>(row.dataset.for ?? "");
  for (const { label: name, hex } of COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.background = hex;
    btn.title = `${name} · ${hex}`;
    btn.addEventListener("click", () => {
      target.value = hex;
      draw();
    });
    row.append(btn);
  }
}

// --- Imagen y video ---------------------------------------------------------

/** Espera a un evento del <video>, con el error del propio elemento si falla. */
function once(el: HTMLVideoElement, type: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const ok = () => {
      el.removeEventListener("error", ko);
      resolve();
    };
    const ko = () => {
      el.removeEventListener(type, ok);
      reject(new Error("El navegador no puede reproducir este vídeo."));
    };
    el.addEventListener(type, ok, { once: true });
    el.addEventListener("error", ko, { once: true });
  });
}

async function openImage(file: File, id = newId()): Promise<Media> {
  const url = URL.createObjectURL(file);
  const el = new Image();
  // Con `load` y no con `decode()`: en una pestaña que no se esta viendo el
  // navegador aplaza la descodificacion y `decode()` no vuelve hasta que se
  // mira, asi que pegar una imagen y cambiar de pestaña la dejaba colgada.
  try {
    await new Promise<void>((resolve, reject) => {
      el.onload = () => resolve();
      el.onerror = () => reject(new Error("No se pudo abrir la imagen."));
      el.src = url;
    });
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
  return {
    kind: "image",
    id,
    el,
    file,
    url,
    size: { width: el.naturalWidth, height: el.naturalHeight },
  };
}

async function openVideo(file: File, id = newId()): Promise<Media> {
  const url = URL.createObjectURL(file);
  const el = document.createElement("video");
  el.muted = true;
  el.playsInline = true;
  el.preload = "auto";
  el.src = url;
  sourcesEl.append(el);
  try {
    await once(el, "loadedmetadata");
    // `loadeddata` es que ya hay un fotograma pintable, y es el primero.
    await once(el, "loadeddata");
  } catch (err) {
    el.remove();
    URL.revokeObjectURL(url);
    throw err;
  }

  // Cada video avisa a la previa solo si es el de la pieza abierta.
  const mine = () => video() === el;
  el.addEventListener("seeked", () => {
    if (!mine()) return;
    showTime();
    draw();
  });
  // `requestAnimationFrame` se para con la pestaña oculta y `timeupdate` no,
  // asi que al volver la barra esta donde tiene que estar.
  el.addEventListener("timeupdate", () => {
    if (!mine() || !playing) return;
    if (el.currentTime >= cur().trim.end - 0.01) pausePreview();
    else followTime();
  });
  el.addEventListener("ended", () => {
    if (mine()) pausePreview();
  });

  return {
    kind: "video",
    id,
    el,
    file,
    url,
    size: { width: el.videoWidth, height: el.videoHeight },
  };
}

function release(m: Media): void {
  if (m.kind === "video") {
    m.el.pause();
    m.el.remove();
  }
  URL.revokeObjectURL(m.url);
}

/** Suelta todo lo que una pieza tiene cargado, para cuando se elimina. */
function dropSlide(s: Slide): void {
  for (const it of s.items) release(it.media);
  s.items = [];
  if (s.inset.media) release(s.inset.media);
}

/**
 * Al cambiar cuantas imagenes hay cambian los huecos, y un encuadre pensado
 * para la ventana entera no vale para media: vuelven todas al centro.
 */
function resetFraming(s: Slide): void {
  for (const it of s.items) it.transform = { zoom: 1, offsetX: 0, offsetY: 0 };
}

function removeItem(s: Slide, index: number): void {
  const [gone] = s.items.splice(index, 1);
  if (!gone) return;
  release(gone.media);
  if (gone.media.kind === "video") s.trim = { start: 0, end: 0 };
  s.active = 0;
  resetFraming(s);
}

/** Los archivos de la pieza abierta, cada uno con su boton de quitar. */
function showFiles(): void {
  const s = cur();
  const rows = s.items.map((it, i) => {
    const m = it.media;
    const row = document.createElement("p");
    row.className = "file-row muted small";
    const mb = (m.file.size / (1024 * 1024)).toFixed(1);
    const secs = m.kind === "video" ? ` · ${m.el.duration.toFixed(1)} s` : "";
    const side = s.items.length > 1 ? (i === 0 ? "Izquierda: " : "Derecha: ") : "";
    const name = document.createElement("span");
    name.textContent =
      `${side}${m.file.name} · ${m.size.width} × ${m.size.height}${secs} · ${mb} MB`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-secondary";
    btn.textContent = "Quitar";
    btn.addEventListener("click", () => {
      pausePreview();
      removeItem(s, i);
      showSlide();
      draw();
    });
    row.append(name, btn);
    return row;
  });
  if (rows.length === 0) {
    const none = document.createElement("p");
    none.className = "muted small";
    none.textContent = "Ningún archivo seleccionado";
    rows.push(none);
  }
  fileListEl.replaceChildren(...rows);

  // La segunda solo tiene sentido cuando ya hay una primera.
  addPhotoEl.hidden = s.items.length === 0;
  addPhotoEl.textContent = s.items.length > 1 ? "Cambiar la segunda imagen…" : "Añadir nueva imagen";
}

/** A cual de las dos mitades le hablan el zoom y el volteo. */
function showActive(): void {
  const s = cur();
  const it = item(s);
  flipEl.disabled = !it;
  flipEl.setAttribute("aria-pressed", String(it?.flip ?? false));
  bgEl.disabled = !it;
  showBg(s);
  zoomWhichEl.textContent =
    s.items.length > 1 ? (s.active === 0 ? "de la izquierda" : "de la derecha") : "";
}

/**
 * `slot` es el hueco que se rellena: 0 la primera imagen, 1 la segunda. Pedir
 * la segunda sin tener la primera es poner la primera.
 */
async function loadFile(file: File, s: Slide, slot = 0): Promise<void> {
  const isVideo = file.type.startsWith("video/");
  if (!isVideo && !file.type.startsWith("image/")) {
    setStatus("Ese archivo no es ni una imagen ni un vídeo.", "error");
    return;
  }

  // ffmpeg monta un video con una capa encima: dos videos no caben en eso.
  const taken = videoOf(s);
  if (isVideo && taken && taken.index !== Math.min(slot, s.items.length)) {
    setStatus("En una pieza solo cabe un vídeo: la otra mitad tiene que ser una imagen.", "error");
    return;
  }

  let media: Media;
  try {
    media = await (isVideo ? openVideo(file) : openImage(file));
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "No se pudo abrir el archivo.", "error");
    return;
  }

  if (s === cur()) pausePreview();
  const index = Math.min(slot, s.items.length);
  const before = s.items.length;
  const old = s.items[index];
  if (old) {
    release(old.media);
    if (old.media.kind === "video") s.trim = { start: 0, end: 0 };
  }
  s.items[index] = { media, transform: { zoom: 1, offsetX: 0, offsetY: 0 }, flip: false, crop: null };
  s.active = index;
  if (s.items.length !== before) resetFraming(s);
  if (media.kind === "video") s.trim = { start: 0, end: media.el.duration || 0 };

  // Por debajo del ancho de su hueco la imagen se amplia, y ampliar es lo
  // unico de toda la pieza que se nota de verdad.
  const wanted = CANVAS_W / s.items.length;
  if (media.size.width < wanted) {
    setStatus(
      `Aviso: tiene ${media.size.width} px de ancho y su hueco pide ${wanted}. Se verá pixelado.`,
      "error",
    );
  } else {
    setStatus("");
  }

  if (s === cur()) {
    seekEl.value = "0";
    showSlide();
    draw();
  } else {
    paintThumb(s);
  }
}

/**
 * Varios archivos de una vez son varias piezas: el primero va a la abierta y
 * cada uno de los demas abre una slide nueva detras, en el orden en que llegan.
 */
async function loadFiles(files: File[]): Promise<void> {
  const [first, ...rest] = files;
  if (!first) return;
  await loadFile(first, cur());
  for (const file of rest) {
    const s = newSlide(cur().look);
    slides.push(s);
    await loadFile(file, s);
  }
  if (rest.length > 0) showStrip();
}

pickEl.addEventListener("click", () => fileEl.click());
fileEl.addEventListener("change", () => {
  const files = [...(fileEl.files ?? [])];
  // Vaciarlo deja volver a elegir el mismo archivo, que si no no avisa.
  fileEl.value = "";
  void loadFiles(files);
});

// La segunda imagen: la pieza pasa a llevar dos, mitad y mitad, y cada una se
// encuadra por su cuenta igual que cuando va sola.
addPhotoEl.addEventListener("click", () => file2El.click());
file2El.addEventListener("change", () => {
  const file = file2El.files?.[0];
  file2El.value = "";
  if (file) void loadFile(file, cur(), 1);
});

/**
 * Se suelta en cualquier parte de la ventana. `dragleave` salta tambien al
 * pasar de un elemento a otro por dentro, asi que se cuentan entradas y
 * salidas en vez de fiarse del evento.
 */
let dragDepth = 0;

/**
 * Si lo que se arrastra no trae archivos, aqui no pinta nada.
 *
 * Arrastrar texto de la propia pagina dispara exactamente los mismos eventos,
 * y seleccionar texto sin querer es facilisimo: basta pulsar sobre la etiqueta
 * de una barra y mover el raton de camino al deslizador. Sin esta comprobacion
 * salia el aviso de soltar al tocar cualquier control.
 */
function traeArchivos(e: DragEvent): boolean {
  return e.dataTransfer?.types?.includes("Files") ?? false;
}

function showDrop(visible: boolean): void {
  dragDepth = visible ? dragDepth : 0;
  dropEl.hidden = !visible;
}

window.addEventListener("dragenter", (e) => {
  if (!traeArchivos(e)) return;
  e.preventDefault();
  dragDepth += 1;
  dropEl.hidden = false;
});
// Solo se acepta la soltada de archivos: sin este `preventDefault` el navegador
// no deja soltar, y con el puesto para todo aceptaria tambien texto.
window.addEventListener("dragover", (e) => {
  if (traeArchivos(e)) e.preventDefault();
});
window.addEventListener("dragleave", (e) => {
  if (!traeArchivos(e)) return;
  e.preventDefault();
  dragDepth -= 1;
  if (dragDepth <= 0) showDrop(false);
});
window.addEventListener("drop", (e) => {
  if (!traeArchivos(e)) return;
  e.preventDefault();
  showDrop(false);
  void loadFiles([...(e.dataTransfer?.files ?? [])]);
});

// Red de seguridad: un arrastre que empieza dentro de la pagina acaba siempre
// en `dragend`, y asi la cuenta no se queda descuadrada pase lo que pase.
window.addEventListener("dragend", () => showDrop(false));

// Pegar una captura del portapapeles vale igual que soltarla.
window.addEventListener("paste", (e) => {
  const files = [...(e.clipboardData?.files ?? [])].filter(
    (f) => f.type.startsWith("image/") || f.type.startsWith("video/"),
  );
  if (files.length === 0) return;
  e.preventDefault();
  void loadFiles(files);
});

// --- Recorte -----------------------------------------------------------------

/**
 * La herramienta de recorte, como la de Photoshop. Con ella puesta, la imagen
 * activa se ve entera dentro de su hueco, con el trozo que se queda marcado
 * por una linea de puntos y ocho tiradores; lo que queda fuera se oscurece.
 * Se tira de los lados o de las esquinas, o se arrastra el marco entero. Al
 * quitarla, la pieza usa solo el trozo: se encuadra, se achica y se mueve como
 * cualquier imagen. Solo imagenes: el video lo monta el motor tal cual.
 */
const cropEl = need<HTMLButtonElement>("crop");
const cropResetEl = need<HTMLButtonElement>("crop-reset");

/** Lo mas pequeño que puede quedar el recorte, en fraccion del original. */
const CROP_MIN = 0.04;
/** Holgura para coger un tirador, en pixeles de pantalla. */
const CROP_GRAB = 16;
const CROP_DIM = "rgba(0, 0, 0, 0.58)";

let cropping = false;

type CropHandle = "move" | "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
let cropDrag: { handle: CropHandle; start: Crop; x: number; y: number } | null = null;

const CROP_CURSOR: Record<CropHandle, string> = {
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

function canCrop(s: Slide = cur()): boolean {
  return item(s)?.media.kind === "image";
}

function showCropButtons(s: Slide): void {
  cropEl.disabled = !canCrop(s);
  cropEl.setAttribute("aria-pressed", String(cropping));
  cropResetEl.hidden = !cropping;
  cropResetEl.disabled = !item(s)?.crop;
}

/** Donde se ve la imagen entera mientras se recorta: encajada en su hueco. */
function cropView(s: Slide): Rect | null {
  const it = item(s);
  const col = computeLayout(previewCtx, options(s, true)).columns[s.active];
  if (!it || !col) return null;
  const pad = Math.min(48, col.w * 0.06, col.h * 0.06);
  const { width, height } = it.media.size;
  const scale = Math.min((col.w - pad * 2) / width, (col.h - pad * 2) / height);
  const w = width * scale;
  const h = height * scale;
  return { x: col.x + (col.w - w) / 2, y: col.y + (col.h - h) / 2, w, h };
}

/**
 * El recorte tal como se ve. Con la imagen volteada la vista va espejada, y
 * el recorte, que se guarda sobre el original, tambien.
 */
function viewCrop(it: Item): Crop {
  const c = it.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  return it.flip ? { ...c, x: 1 - c.x - c.w } : { ...c };
}

function setViewCrop(it: Item, c: Crop): void {
  const full = c.x <= 0.0005 && c.y <= 0.0005 && c.w >= 0.999 && c.h >= 0.999;
  it.crop = full ? null : it.flip ? { ...c, x: 1 - c.x - c.w } : c;
}

/** El marco del recorte en pixeles de lienzo. */
function cropRect(view: Rect, c: Crop): Rect {
  return { x: view.x + c.x * view.w, y: view.y + c.y * view.h, w: c.w * view.w, h: c.h * view.h };
}

function cropHandleAt(p: { x: number; y: number }, r: Rect): CropHandle | null {
  const t = CROP_GRAB * canvasScale();
  const nearX = (x: number) => Math.abs(p.x - x) <= t;
  const nearY = (y: number) => Math.abs(p.y - y) <= t;
  const inX = p.x >= r.x - t && p.x <= r.x + r.w + t;
  const inY = p.y >= r.y - t && p.y <= r.y + r.h + t;
  const l = nearX(r.x);
  const rt = nearX(r.x + r.w);
  const tp = nearY(r.y);
  const b = nearY(r.y + r.h);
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

function startCropDrag(e: PointerEvent): void {
  const s = cur();
  const it = item(s);
  const view = cropView(s);
  if (!it || !view) return;
  const start = viewCrop(it);
  const handle = cropHandleAt(toCanvas(e.clientX, e.clientY), cropRect(view, start));
  if (!handle) return;
  cropDrag = { handle, start, x: e.clientX, y: e.clientY };
  previewEl.setPointerCapture(e.pointerId);
}

function moveCrop(e: PointerEvent): void {
  const s = cur();
  const it = item(s);
  const view = cropView(s);
  if (!it || !view) return;
  if (!cropDrag) {
    // Sin arrastre, el cursor dice que hace cada sitio del marco.
    const h = cropHandleAt(toCanvas(e.clientX, e.clientY), cropRect(view, viewCrop(it)));
    previewEl.style.cursor = h ? CROP_CURSOR[h] : "default";
    return;
  }
  const k = canvasScale();
  const du = ((e.clientX - cropDrag.x) * k) / view.w;
  const dv = ((e.clientY - cropDrag.y) * k) / view.h;
  const st = cropDrag.start;
  const handle = cropDrag.handle;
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
    if (handle.includes("w")) left = clamp(st.x + du, 0, right - CROP_MIN);
    if (handle.includes("e")) right = clamp(st.x + st.w + du, left + CROP_MIN, 1);
    if (handle.includes("n")) top = clamp(st.y + dv, 0, bottom - CROP_MIN);
    if (handle.includes("s")) bottom = clamp(st.y + st.h + dv, top + CROP_MIN, 1);
  }
  setViewCrop(it, { x: left, y: top, w: right - left, h: bottom - top });
  draw();
}

/**
 * Encima de todo, solo en la previa (ni en la miniatura ni en la pieza): la
 * imagen entera en su hueco, oscurecida fuera del recorte, con el marco de
 * puntos y sus tiradores.
 */
function drawCrop(): void {
  if (!cropping) return;
  const s = cur();
  const it = item(s);
  const col = computeLayout(previewCtx, options(s, true)).columns[s.active];
  const view = cropView(s);
  if (!it || !col || !view) return;
  const ctx = previewCtx;
  const k = canvasScale();
  const r = cropRect(view, viewCrop(it));

  ctx.save();
  ctx.beginPath();
  ctx.rect(col.x, col.y, col.w, col.h);
  ctx.clip();
  ctx.fillStyle = "#16181d";
  ctx.fillRect(col.x, col.y, col.w, col.h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (it.flip) {
    ctx.save();
    ctx.translate(view.x + view.w, view.y);
    ctx.scale(-1, 1);
    ctx.drawImage(it.media.el, 0, 0, view.w, view.h);
    ctx.restore();
  } else {
    ctx.drawImage(it.media.el, view.x, view.y, view.w, view.h);
  }

  // Lo que se va: la imagen menos el marco, oscurecido.
  ctx.beginPath();
  ctx.rect(view.x, view.y, view.w, view.h);
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = CROP_DIM;
  ctx.fill("evenodd");

  // El marco de puntos: blanco sobre negro, para que se vea en cualquier foto.
  ctx.lineWidth = 2 * k;
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.setLineDash([3 * k, 4 * k]);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.setLineDash([]);

  // Los tercios, como en Photoshop, para cuadrar.
  ctx.lineWidth = 1 * k;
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

function setCropping(on: boolean): void {
  cropping = on && canCrop();
  cropDrag = null;
  if (!cropping) previewEl.style.cursor = cur().items.length > 0 ? "grab" : "pointer";
  draw();
}

cropEl.addEventListener("click", () => setCropping(!cropping));

cropResetEl.addEventListener("click", () => {
  const it = item();
  if (!it) return;
  it.crop = null;
  draw();
});

// Intro o Escape terminan el recorte, salvo escribiendo en un campo.
document.addEventListener("keydown", (e) => {
  if (!cropping || (e.key !== "Enter" && e.key !== "Escape")) return;
  const el = e.target as HTMLElement | null;
  if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) return;
  e.preventDefault();
  setCropping(false);
});

/** El cuadrito enseña el fondo que hay ahora; pulsarlo lo cambia. */
function showBg(s: Slide): void {
  const label = `Fondo de la imagen: ${s.bg === "white" ? "blanco" : "negro"}`;
  bgEl.dataset.bg = s.bg;
  bgEl.title = label;
  bgEl.setAttribute("aria-label", label);
}

bgEl.addEventListener("click", () => {
  const s = cur();
  s.bg = s.bg === "white" ? "black" : "white";
  showBg(s);
  draw();
});

flipEl.addEventListener("click", () => {
  const it = item();
  if (!it) return;
  it.flip = !it.flip;
  flipEl.setAttribute("aria-pressed", String(it.flip));
  draw();
});

// --- Mosca ------------------------------------------------------------------

/**
 * Que hace un gesto sobre la mosca cuando lleva imagen: moverla y cambiarle el
 * tamaño, o encuadrar y ampliar lo que tiene dentro. Sin imagen no hay nada
 * que encuadrar y siempre se mueve.
 */
let insetMode: "move" | "frame" = "move";

function showInset(): void {
  const { inset } = cur();
  insetSectionEl.open = inset.on;
  insetClearEl.hidden = !inset.media;
  insetPickEl.textContent = inset.media ? "Cambiar la imagen…" : "Poner una imagen dentro…";
  insetNameEl.textContent = inset.media
    ? `${inset.media.file.name} · ${inset.media.size.width} × ${inset.media.size.height}`
    : "Sin imagen: solo el aro, para señalar algo de la foto.";
  insetImageEl.hidden = !inset.media;
  if (!inset.media) insetMode = "move";
  for (const mode of ["move", "frame"] as const) {
    insetModeEls[mode].setAttribute("aria-checked", String(insetMode === mode));
  }
}

function setInsetMedia(s: Slide, media: Media | null): void {
  const { inset } = s;
  if (inset.media) release(inset.media);
  inset.media = media;
  inset.source = media?.el ?? null;
  inset.size = media?.size ?? null;
  inset.zoom = 1;
  inset.offsetX = 0;
  inset.offsetY = 0;
}

insetSectionEl.addEventListener("toggle", () => {
  cur().inset.on = insetSectionEl.open;
  draw();
});

insetPickEl.addEventListener("click", () => insetFileEl.click());
insetFileEl.addEventListener("change", () => {
  const file = insetFileEl.files?.[0];
  insetFileEl.value = "";
  if (!file) return;
  const s = cur();
  void openImage(file).then(
    (media) => {
      setInsetMedia(s, media);
      if (s === cur()) {
        showInset();
        draw();
      } else {
        paintThumb(s);
      }
    },
    () => setStatus("No se pudo abrir la imagen de la mosca.", "error"),
  );
});

insetClearEl.addEventListener("click", () => {
  setInsetMedia(cur(), null);
  showInset();
  draw();
});

insetSizeEl.addEventListener("input", () => {
  cur().inset.radius = Number(insetSizeEl.value);
  draw();
});
insetZoomEl.addEventListener("input", () => {
  cur().inset.zoom = Number(insetZoomEl.value);
  draw();
});

for (const mode of ["move", "frame"] as const) {
  insetModeEls[mode].addEventListener("click", () => {
    insetMode = mode;
    showInset();
  });
}

/** Mueve la mosca, o lo que lleva dentro, segun el modo. */
function dragInset(dx: number, dy: number): void {
  const { inset } = cur();
  if (insetMode === "frame") {
    inset.offsetX += dx;
    inset.offsetY += dy;
    return;
  }
  inset.cx = clamp(inset.cx + dx, 0, CANVAS_W);
  inset.cy = clamp(inset.cy + dy, 0, CANVAS_H);
}

/** Cambia el tamaño de la mosca, o el zoom de lo que lleva dentro. */
function scaleInset(radius: number, zoom: number): void {
  const { inset } = cur();
  if (insetMode === "frame") inset.zoom = clamp(zoom, ZOOM_MIN, ZOOM_MAX);
  else inset.radius = clamp(radius, INSET.radiusMin, INSET.radiusMax);
}

// --- Reproducir la previa ---------------------------------------------------

/** m:ss, que es como lo escribe cualquier reproductor. */
function clock(seconds: number): string {
  if (!Number.isFinite(seconds)) return "0:00";
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function showTime(): void {
  const v = video();
  seekValueEl.textContent = v ? `${clock(v.currentTime)} / ${clock(v.duration)}` : "0:00 / 0:00";
}

/**
 * La previa se puede reproducir para ver la pieza en movimiento. Solo recorre
 * el tramo elegido: al llegar al extremo de salida se para, y volviendo a darle
 * arranca otra vez desde el de entrada.
 */
let playing = false;
let frameLoop = 0;

function showPlay(): void {
  playEl.setAttribute("aria-pressed", String(playing));
  playEl.title = playing ? "Pausar la previa" : "Reproducir la previa";
}

function pausePreview(): void {
  if (!playing) return;
  playing = false;
  cancelAnimationFrame(frameLoop);
  video()?.pause();
  showPlay();
}

/** Lleva la barra y el reloj a donde vaya la reproduccion. */
function followTime(): void {
  const v = video();
  if (!v) return;
  seekEl.value = String(v.currentTime);
  showSeekFill();
  showTime();
}

function tick(): void {
  const v = video();
  if (!playing || !v) return;
  if (v.currentTime >= cur().trim.end - 0.01) {
    pausePreview();
    return;
  }
  followTime();
  draw();
  frameLoop = requestAnimationFrame(tick);
}

playEl.addEventListener("click", () => {
  const v = video();
  if (!v) return;
  if (playing) {
    pausePreview();
    return;
  }
  const { trim } = cur();
  // Al final del tramo, volver a darle es empezar de nuevo.
  if (v.currentTime >= trim.end - 0.05) v.currentTime = trim.start;
  // Con sonido: el clic ya es el gesto que piden los navegadores.
  v.muted = false;
  playing = true;
  showPlay();
  void v.play().catch(() => pausePreview());
  frameLoop = requestAnimationFrame(tick);
});

// El fotograma solo cambia la previa: sirve para encuadrar cuando el primero
// esta en negro. Con el recorte puesto, la barra se queda entre los extremos.
seekEl.addEventListener("input", () => {
  const v = video();
  if (!v) return;
  pausePreview();
  showSeekFill();
  v.currentTime = Number(seekEl.value);
});

// --- Recortar ---------------------------------------------------------------

/** Lo mas corto que se puede dejar un recorte. Menos que esto no es un video. */
const TRIM_MIN = 0.2;

/** m:ss.d. Los extremos del recorte se afinan a decimas. */
function clockTenths(seconds: number): string {
  if (!Number.isFinite(seconds)) return "0:00.0";
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  return `${m}:${(total - m * 60).toFixed(1).padStart(4, "0")}`;
}

/**
 * El tramo que se va a exportar, o null si se exporta entero. Con los extremos
 * sin tocar no se le pasa recorte ninguno a ffmpeg: cortar en 0 y en la
 * duracion exacta no quita nada y solo puede desalinear el audio.
 */
function trimRange(s: Slide): { start: number; end: number } | null {
  const clip = videoOf(s);
  if (!clip) return null;
  const duration = clip.el.duration || 0;
  const { start, end } = s.trim;
  if (duration <= 0) return null;
  if (start <= 0.001 && end >= duration - 0.001) return null;
  return { start, end };
}

/**
 * Medio tirador. Los dos extremos del recorte y el pulgar de la reproduccion
 * miden 12 px y recorren de 6 a ancho-6: es lo que hace que las dos pistas
 * empiecen y acaben en el mismo sitio.
 */
const HANDLE = 6;

function alongTrack(fraction: number): string {
  return `calc(${HANDLE}px + (100% - ${HANDLE * 2}px) * ${fraction})`;
}

/** El relleno de la barra de reproduccion, que el `range` repintado ya no da. */
function showSeekFill(): void {
  const min = Number(seekEl.min);
  const span = Number(seekEl.max) - min;
  const f = span > 0 ? (Number(seekEl.value) - min) / span : 0;
  seekEl.style.setProperty("--fill", alongTrack(clamp(f, 0, 1)));
}

function showTrim(): void {
  const v = video();
  const duration = v?.duration || 0;
  const { start, end } = cur().trim;

  seekEl.min = String(start);
  seekEl.max = String(end || duration || 1);
  if (v) seekEl.value = String(v.currentTime);
  showSeekFill();
  if (duration <= 0) return;

  const f0 = start / duration;
  const f1 = end / duration;
  trimSpanEl.style.left = alongTrack(f0);
  trimSpanEl.style.width = `calc((100% - ${HANDLE * 2}px) * ${f1 - f0})`;
  trimInEl.style.left = alongTrack(f0);
  trimOutEl.style.left = alongTrack(f1);
  trimValueEl.textContent =
    `${clockTenths(start)} – ${clockTenths(end)} · ${(end - start).toFixed(1)} s`;
}

/** Lleva la previa al extremo que se esta moviendo, para ver por donde corta. */
function seekTo(time: number): void {
  const v = video();
  if (!v) return;
  v.currentTime = time;
  seekEl.value = String(time);
}

/** Cual de los dos extremos se esta arrastrando ahora mismo. */
let dragging: "start" | "end" | null = null;

function dragTo(clientX: number): void {
  const v = video();
  const duration = v?.duration || 0;
  const rect = trimTrackEl.getBoundingClientRect();
  const travel = rect.width - HANDLE * 2;
  if (!dragging || duration <= 0 || travel <= 0) return;
  const { trim } = cur();
  const t = clamp(((clientX - rect.left - HANDLE) / travel) * duration, 0, duration);
  if (dragging === "start") trim.start = Math.min(t, trim.end - TRIM_MIN);
  else trim.end = Math.max(t, trim.start + TRIM_MIN);
  showTrim();
  seekTo(dragging === "start" ? trim.start : trim.end);
}

// El arrastre se sigue desde `window`: asi el extremo no se queda atras si el
// puntero se sale de la pista.
window.addEventListener("pointermove", (e) => dragTo(e.clientX));
for (const type of ["pointerup", "pointercancel"] as const) {
  window.addEventListener(type, () => {
    dragging = null;
  });
}

for (const [handle, which] of [[trimInEl, "start"], [trimOutEl, "end"]] as const) {
  handle.addEventListener("pointerdown", (e) => {
    if (!video()) return;
    pausePreview();
    e.preventDefault();
    dragging = which;
    dragTo(e.clientX);
  });

  // Con el teclado, un paso por pulsacion: la forma de afinarlo al fotograma.
  handle.addEventListener("keydown", (e) => {
    const v = video();
    if (!v) return;
    const step = e.shiftKey ? 1 : 0.04;
    const dir = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (dir === 0) return;
    e.preventDefault();
    const { trim } = cur();
    if (which === "start") {
      trim.start = clamp(trim.start + dir * step, 0, trim.end - TRIM_MIN);
    } else {
      trim.end = clamp(trim.end + dir * step, trim.start + TRIM_MIN, v.duration || 0);
    }
    showTrim();
    seekTo(which === "start" ? trim.start : trim.end);
  });
}

// --- Encuadre y margenes ----------------------------------------------------

/** Del espacio de pantalla al del lienzo: la previa va escalada. */
function canvasScale(): number {
  return previewEl.width / previewEl.getBoundingClientRect().width;
}

function toCanvas(clientX: number, clientY: number): { x: number; y: number } {
  const rect = previewEl.getBoundingClientRect();
  const s = canvasScale();
  return { x: (clientX - rect.left) * s, y: (clientY - rect.top) * s };
}

/**
 * El texto de TIKTOK no se sale del lienzo: si su caja asoma por un borde, se
 * empuja hacia dentro. Si es mas grande que el lienzo, se queda centrado.
 */
function clampText(s: Slide): void {
  if (s.look !== "tiktok") return;
  const box = computeLayout(previewCtx, options(s, true)).freeBox;
  if (!box) return;
  const shift = (start: number, size: number, limit: number): number => {
    if (size >= limit) return limit / 2 - (start + size / 2);
    if (start < 0) return -start;
    if (start + size > limit) return limit - (start + size);
    return 0;
  };
  const dx = shift(box.x, box.w, CANVAS_W);
  const dy = shift(box.y, box.h, CANVAS_H);
  if (dx !== 0 || dy !== 0) s.pos = { x: s.pos.x + dx, y: s.pos.y + dy };
}

function clampOffset(s: Slide): void {
  if (s.inset.on) clampInsetOffset(s.inset);
  clampText(s);
  if (s.items.length === 0) return;
  // Los huecos dependen del texto y de los margenes, nunca del encuadre, asi
  // que se le pueden preguntar a la composicion antes de recortar nada.
  const { columns } = computeLayout(previewCtx, options(s, true));
  s.items.forEach((it, i) => {
    const col = columns[i];
    if (col) clampMediaOffset(itemSize(it), it.transform, col);
  });
}

/** `free` es el texto suelto de TIKTOK, que se mueve en las dos direcciones. */
type TextTarget = "top" | "bottom" | "free";
type Target = TextTarget | "media" | "inset";

/**
 * Que hay bajo el puntero. Las bandas negras son territorio del texto y la
 * ventana lo es de la imagen: asi el texto se coge por toda su banda, que es un
 * blanco mucho mas grande que sus letras.
 */
function targetAt(clientX: number, clientY: number): Target | null {
  const p = toCanvas(clientX, clientY);
  const layout = computeLayout(previewCtx, options(cur(), true));
  if (layout.top && p.y < layout.bandTop) return "top";
  if (layout.bottom && p.y >= layout.bandBottom) return "bottom";
  // El de TIKTOK va encima de todo: se coge por su caja, con algo de holgura
  // para que no haya que acertar en la letra.
  const box = layout.freeBox;
  const slack = 24;
  if (
    box &&
    p.x >= box.x - slack &&
    p.x <= box.x + box.w + slack &&
    p.y >= box.y - slack &&
    p.y <= box.y + box.h + slack
  ) {
    return "free";
  }
  const s = cur();
  // La mosca va encima de la imagen, asi que se coge antes que ella.
  if (s.inset.on && hitsInset(s.inset, p.x, p.y)) return "inset";
  if (s.items.length === 0) return null;
  // Con dos imagenes, el gesto es para la mitad sobre la que cae.
  s.active = clamp(Math.floor((p.x / CANVAS_W) * s.items.length), 0, s.items.length - 1);
  showActive();
  return "media";
}

/** En CLASSIC el bloque de arriba es el texto de siempre, no el superior. */
function isTopText(target: TextTarget): boolean {
  return target === "top" && styleOf(cur()).layout === "overlay";
}

function sizeOf(target: TextTarget): number {
  return isTopText(target) ? cur().topSize : cur().size;
}

function setSize(target: TextTarget, size: number): void {
  const s = cur();
  const style = styleOf(s);
  const next = Math.round(clamp(size, style.sizeMin, style.sizeMax) * 2) / 2;
  if (isTopText(target)) s.topSize = next;
  else s.size = next;
  draw();
}

/**
 * Sube y baja un texto. `dy` viene en pixeles de lienzo y el margen tambien,
 * asi que el bloque sigue al puntero exactamente. El de TIKTOK se mueve
 * ademas a lo ancho, sin salirse del lienzo.
 */
function moveText(target: TextTarget, dy: number, dx = 0): void {
  const s = cur();
  if (target === "free") {
    snapText(s, dx, dy);
  } else if (target === "top") s.marginTop = clamp(s.marginTop + dy, MARGIN_MIN, MARGIN_MAX);
  else s.marginBottom = clamp(s.marginBottom - dy, MARGIN_MIN, MARGIN_MAX);
}

/**
 * El iman del texto de TIKTOK y de la imagen, como las guias de Photoshop: al
 * pasar cerca del centro del lienzo, a lo ancho o a lo alto, el texto se queda
 * clavado en el y sale una guia rosa. Se cuenta en pixeles de pantalla para
 * que se note igual con la previa grande o pequeña.
 */
const SNAP_PX = 10;
const GUIDE_COLOR = "#ff2d95";

/**
 * Donde estaria el texto sin iman. El arrastre mueve esta posicion y la de
 * verdad se calcula a partir de ella: asi, seguir arrastrando despega el
 * texto de la guia en vez de dejarlo atrapado.
 */
let freeRaw: { x: number; y: number } | null = null;
/**
 * Las guias que se ven ahora: `x` es donde va la vertical y `y` la
 * horizontal, en pixeles de lienzo, o null si no hay.
 */
let guides: { x: number | null; y: number | null } = { x: null, y: null };

function snapText(s: Slide, dx: number, dy: number): void {
  const raw = freeRaw ?? { ...s.pos };
  raw.x = clamp(raw.x + dx, 0, CANVAS_W);
  raw.y = clamp(raw.y + dy, 0, CANVAS_H);
  freeRaw = raw;

  // Se centra la caja que se ve, no el punto de anclaje: a lo alto no
  // coinciden, porque la caja cuenta tambien las descendentes.
  const box = computeLayout(previewCtx, options(s, true)).freeBox;
  const offY = box ? box.y + box.h / 2 - s.pos.y : 0;
  const t = SNAP_PX * canvasScale();
  const v = Math.abs(raw.x - CANVAS_W / 2) < t;
  const h = Math.abs(raw.y + offY - CANVAS_H / 2) < t;
  s.pos = { x: v ? CANVAS_W / 2 : raw.x, y: h ? CANVAS_H / 2 - offY : raw.y };
  guides = { x: v ? CANVAS_W / 2 : null, y: h ? CANVAS_H / 2 : null };
}

/** Lo mismo que `freeRaw`, para el encuadre de la imagen que se arrastra. */
let mediaRaw: { x: number; y: number } | null = null;

/**
 * El iman de la imagen al arrastrarla: su centro se pega al centro del lienzo
 * y al de su hueco (con dos imagenes no coinciden a lo ancho; en CLASSIC, a lo
 * alto). Solo sale la guia si la imagen ha podido quedarse de verdad ahi: una
 * imagen grande no puede destapar el hueco para centrarse en el lienzo.
 */
function snapMedia(dx: number, dy: number): void {
  const s = cur();
  const it = item(s);
  const col = computeLayout(previewCtx, options(s, true)).columns[s.active];
  if (!it || !col) return;
  const t = it.transform;
  // La posicion sin iman tambien se queda dentro de lo permitido: si no, al
  // pasarse del tope habria que deshacer todo lo arrastrado de mas.
  const raw = { zoom: t.zoom, offsetX: (mediaRaw?.x ?? t.offsetX) + dx, offsetY: (mediaRaw?.y ?? t.offsetY) + dy };
  clampMediaOffset(itemSize(it), raw, col);
  mediaRaw = { x: raw.offsetX, y: raw.offsetY };

  const tol = SNAP_PX * canvasScale();
  const cx = col.x + col.w / 2;
  const cy = col.y + col.h / 2;
  const near = (at: number, lines: number[]): number | null =>
    lines.find((g) => Math.abs(at - g) < tol) ?? null;
  const gx = near(cx + raw.offsetX, [CANVAS_W / 2, cx]);
  const gy = near(cy + raw.offsetY, [CANVAS_H / 2, cy]);
  t.offsetX = gx === null ? raw.offsetX : gx - cx;
  t.offsetY = gy === null ? raw.offsetY : gy - cy;
  clampMediaOffset(itemSize(it), t, col);
  guides = {
    x: gx !== null && Math.abs(cx + t.offsetX - gx) < 0.5 ? gx : null,
    y: gy !== null && Math.abs(cy + t.offsetY - gy) < 0.5 ? gy : null,
  };
}

/** Las guias van solo en la previa: ni en la miniatura ni en la pieza. */
function drawGuides(): void {
  if (guides.x === null && guides.y === null) return;
  previewCtx.save();
  previewCtx.strokeStyle = GUIDE_COLOR;
  previewCtx.lineWidth = 2 * canvasScale();
  previewCtx.beginPath();
  if (guides.x !== null) {
    previewCtx.moveTo(guides.x, 0);
    previewCtx.lineTo(guides.x, CANVAS_H);
  }
  if (guides.y !== null) {
    previewCtx.moveTo(0, guides.y);
    previewCtx.lineTo(CANVAS_W, guides.y);
  }
  previewCtx.stroke();
  previewCtx.restore();
}

/**
 * `anchor` es el punto del lienzo que tiene que quedarse quieto. Sin el —el
 * zoom viene de la barra, que no apunta a nada— se ancla en el centro de la
 * ventana, que es lo que uno esta mirando.
 */
function setZoom(zoom: number, anchor?: { x: number; y: number }): void {
  const s = cur();
  const it = item(s);
  const col = computeLayout(previewCtx, options(s, true)).columns[s.active];
  if (it && col) {
    const at = anchor ?? { x: col.x + col.w / 2, y: col.y + col.h / 2 };
    zoomMediaAt(itemSize(it), it.transform, clamp(zoom, MEDIA_ZOOM_MIN, ZOOM_MAX), col, at);
  }
  draw();
}

zoomEl.addEventListener("input", () => setZoom(Number(zoomEl.value)));

const pointers = new Map<number, { x: number; y: number }>();
let lastX = 0;
let lastY = 0;
let target: Target | null = null;
let pinch: { dist: number; zoom: number; size: number; radius: number; insetZoom: number } | null =
  null;

function pinchGeometry(): { dist: number; mx: number; my: number } | null {
  const [a, b] = [...pointers.values()];
  if (!a || !b) return null;
  return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}

previewEl.addEventListener("pointerdown", (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (cropping) {
    // Mientras se recorta, el lienzo es del marco: un dedo lo mueve o tira de
    // un tirador, y el resto de gestos no hacen nada.
    if (pointers.size === 1) startCropDrag(e);
    return;
  }

  if (pointers.size >= 2) {
    const g = pinchGeometry();
    if (!g) return;
    // El destino lo decide el punto medio: sobre un texto cambia su cuerpo, y
    // sobre la ventana hace zoom de la imagen.
    target = targetAt(g.mx, g.my);
    freeRaw = null;
    mediaRaw = null;
    guides = { x: null, y: null };
    if (!target) return;
    pinch = {
      dist: g.dist,
      zoom: item()?.transform.zoom ?? 1,
      size: target !== "media" && target !== "inset" ? sizeOf(target) : 0,
      radius: cur().inset.radius,
      insetZoom: cur().inset.zoom,
    };
    lastX = g.mx;
    lastY = g.my;
    return;
  }

  target = targetAt(e.clientX, e.clientY);
  freeRaw = null;
  mediaRaw = null;
  // Pulsar en la ventana vacia es pedir un archivo. Se apunta aqui y se abre
  // en el `click`, que es el gesto que los navegadores aceptan para eso.
  pickOnClick = !target && cur().items.length === 0;
  if (!target) return;
  lastX = e.clientX;
  lastY = e.clientY;
  previewEl.setPointerCapture(e.pointerId);
});

previewEl.addEventListener("pointermove", (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (cropping) {
    moveCrop(e);
    return;
  }
  if (!target) return;

  const s = canvasScale();
  const transform = item()?.transform ?? { zoom: 1, offsetX: 0, offsetY: 0 };

  if (pinch && pointers.size >= 2) {
    const g = pinchGeometry();
    if (!g || pinch.dist === 0) return;
    const ratio = g.dist / pinch.dist;
    if (target === "media") {
      // El punto medio arrastra y ademas ancla el zoom: se coloca y se
      // dimensiona de un solo gesto.
      transform.offsetX += (g.mx - lastX) * s;
      transform.offsetY += (g.my - lastY) * s;
      setZoom(pinch.zoom * ratio, toCanvas(g.mx, g.my));
    } else if (target === "inset") {
      dragInset((g.mx - lastX) * s, (g.my - lastY) * s);
      scaleInset(pinch.radius * ratio, pinch.insetZoom * ratio);
      draw();
    } else {
      moveText(target, (g.my - lastY) * s, (g.mx - lastX) * s);
      setSize(target, pinch.size * ratio);
    }
    lastX = g.mx;
    lastY = g.my;
    return;
  }

  if (target === "media") {
    snapMedia((e.clientX - lastX) * s, (e.clientY - lastY) * s);
  } else if (target === "inset") {
    dragInset((e.clientX - lastX) * s, (e.clientY - lastY) * s);
  } else {
    // El texto solo sube y baja: a lo ancho lo coloca su alineacion. Salvo
    // el de TIKTOK, que va a donde se lleve.
    moveText(target, (e.clientY - lastY) * s, (e.clientX - lastX) * s);
  }
  lastX = e.clientX;
  lastY = e.clientY;
  draw();
});

/**
 * En `window` y no en el lienzo. Soltando el raton fuera de la previa el lienzo
 * no se entera, y ese puntero se queda anotado para siempre: a partir de ahi
 * cualquier pulsacion cuenta como segundo dedo y todo gesto se toma por un
 * pellizco.
 */
for (const type of ["pointerup", "pointercancel"] as const) {
  window.addEventListener(type, (e) => {
    pointers.delete(e.pointerId);
    pinch = null;
    cropDrag = null;
    if (pointers.size === 1) {
      // Al levantar un dedo, seguir con el que queda en vez de dar un salto.
      const [p] = [...pointers.values()];
      if (p) {
        lastX = p.x;
        lastY = p.y;
      }
    } else if (pointers.size === 0) {
      target = null;
      // Al soltar se apaga el iman: la siguiente vez arranca desde donde
      // haya quedado el texto, y las guias desaparecen.
      freeRaw = null;
      mediaRaw = null;
      if (guides.x !== null || guides.y !== null) {
        guides = { x: null, y: null };
        draw();
      }
    }
  });
}

/** La pulsacion empezo en la ventana vacia: al soltar, se elige archivo. */
let pickOnClick = false;

previewEl.addEventListener("click", () => {
  if (pickOnClick && cur().items.length === 0) fileEl.click();
  pickOnClick = false;
});

/** Una muesca de rueda manda deltaY 100, asi que con 2000 sale un ~5%. */
const WHEEL_DIVISOR = 2000;
/** Tope por evento, para que un golpe fuerte no pegue un salto. */
const WHEEL_MAX_DELTA = 120;

previewEl.addEventListener(
  "wheel",
  (e) => {
    if (cropping) return;
    const hit = targetAt(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    // deltaMode: 0 = px, 1 = lineas (Firefox), 2 = paginas.
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
    const delta = clamp(e.deltaY * unit, -WHEEL_MAX_DELTA, WHEEL_MAX_DELTA);
    // Exponencial, para que el paso se note igual en cualquier escala.
    const factor = Math.exp(-delta / WHEEL_DIVISOR);
    if (hit === "media") {
      setZoom((item()?.transform.zoom ?? 1) * factor, toCanvas(e.clientX, e.clientY));
    } else if (hit === "inset") {
      scaleInset(cur().inset.radius * factor, cur().inset.zoom * factor);
      draw();
    } else {
      setSize(hit, sizeOf(hit) * factor);
    }
  },
  { passive: false },
);

// --- Dibujo -----------------------------------------------------------------

function px(n: number): string {
  return n.toFixed(1).replace(/\.0$/, "");
}

function paintThumb(s: Slide): void {
  const canvas = document.createElement("canvas");
  clampOffset(s);
  render(context(canvas), options(s, true));
  context(s.thumb).drawImage(canvas, 0, 0, s.thumb.width, s.thumb.height);
  // Solo se pinta la miniatura de una pieza que no esta abierta cuando algo
  // suyo ha cambiado, y eso tambien hay que guardarlo.
  historico.schedule();
}

function draw(): void {
  const s = cur();
  if (cropping && !canCrop(s)) cropping = false;
  showCropButtons(s);
  // Centralizado aqui: asi ningun cambio puede dejar un encuadre invalido.
  clampOffset(s);
  const layout = render(previewCtx, options(s, true));

  // Los controles siguen a la pieza, tambien cuando lo que la ha movido es un
  // gesto sobre la previa y no el propio control.
  sizeEl.value = String(s.size);
  topSizeEl.value = String(s.topSize);
  hlEl.value = String(s.bigScale);
  bandPadEl.value = String(s.bandPad);
  // La ventana vacia se pulsa; con imagen, se arrastra.
  if (!cropping) previewEl.style.cursor = s.items.length > 0 ? "grab" : "pointer";
  insetSizeEl.value = String(s.inset.radius);
  insetZoomEl.value = String(s.inset.zoom);
  insetSizeValueEl.textContent = String(Math.round(s.inset.radius * 2));
  marginBottomEl.value = String(s.marginBottom);
  marginTopEl.value = String(s.marginTop);
  const zoom = item(s)?.transform.zoom ?? 1;
  zoomEl.value = String(zoom);

  sizeValueEl.textContent = px(s.size);
  topSizeValueEl.textContent = px(s.topSize);
  hlValueEl.textContent = String(Math.round(s.bigScale * 100));
  bandPadValueEl.textContent = String(Math.round(s.bandPad));
  marginBottomValueEl.textContent = String(Math.round(s.marginBottom));
  marginTopValueEl.textContent = String(Math.round(s.marginTop));
  zoomValueEl.textContent = String(Math.round(zoom * 100));

  const parts = [`${layout.width} × ${layout.height} px`];
  for (const [name, block] of [["arriba", layout.top], ["abajo", layout.bottom]] as const) {
    if (!block) continue;
    const n = block.lines.length;
    parts.push(
      `${name}: ${n} ${n === 1 ? "línea" : "líneas"} a ${px(block.size)} px` +
        (block.shrunk ? " (reducido para que quepa)" : ""),
    );
  }
  parts.push(`ventana de ${layout.area.h} px`);
  previewInfoEl.textContent = parts.join(" · ");

  showResets();
  historico.schedule();

  context(s.thumb).drawImage(previewEl, 0, 0, s.thumb.width, s.thumb.height);
  miniCtx.drawImage(previewEl, 0, 0, miniCanvasEl.width, miniCanvasEl.height);
  updateMini();
  drawGuides();
  drawCrop();
}

// --- Vista previa flotante (movil) ------------------------------------------

/** Una vez cerrada a mano, no vuelve a salir en toda la sesion. */
let miniDismissed = false;
/** Lo ultimo que se le dijo al DOM, para no repetirselo en cada fotograma. */
let miniShown = false;
/** Cuanto antes de que asome la previa grande se retira la miniatura. */
const MINI_HIDE_MARGIN = 40;

function previewIsNear(): boolean {
  const rect = previewPanelEl.getBoundingClientRect();
  return rect.top - MINI_HIDE_MARGIN < window.innerHeight && rect.bottom > 0;
}

function updateMini(): void {
  // Solo tiene sentido cuando ya hay algo que mirar.
  const s = cur();
  const something = s.items.length > 0 || s.text.trim() !== "";
  const show = !miniDismissed && something && !previewIsNear();
  if (show === miniShown) return;
  miniShown = show;
  miniEl.classList.toggle("is-visible", show);
  miniEl.setAttribute("aria-hidden", show ? "false" : "true");
}

for (const evt of ["scroll", "resize"] as const) {
  window.addEventListener(evt, updateMini, { passive: true });
}

miniCloseEl.addEventListener("click", () => {
  miniDismissed = true;
  updateMini();
});

miniCanvasEl.addEventListener("click", () => {
  previewEl.scrollIntoView({ behavior: "smooth", block: "center" });
});

// --- Salida -----------------------------------------------------------------

interface Result {
  url: string;
  name: string;
  video: boolean;
  bytes: number;
  label: string;
}

let results: Result[] = [];

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo exportar la pieza."));
    }, "image/png");
  });
}

/**
 * Una pieza del hilo. Con imagen, o sin nada, es un PNG y sale al momento. Con
 * video es un MP4: ffmpeg le pega encima las bandas y el texto, que son la
 * misma capa que se ha visto en la previa.
 */
async function build(s: Slide, i: number): Promise<Result> {
  const canvas = document.createElement("canvas");
  const ctx = context(canvas);
  const opts = options(s, false);
  clampOffset(s);
  const number = String(i + 1).padStart(2, "0");
  const base = `hilo-${number}`;

  const clip = videoOf(s);
  if (clip) {
    const layout = renderPlate(ctx, opts);
    const rect = layout.media[clip.index];
    if (!rect) throw new Error("Falta el vídeo.");
    const mp4 = await encode(
      {
        source: clip.file,
        plate: await toBlob(canvas),
        rect,
        canvas: { w: CANVAS_W, h: CANVAS_H },
        flip: s.items[clip.index]?.flip ?? false,
        trim: trimRange(s),
        background: MEDIA_BG[s.bg],
      },
      {
        onStage: (message) => setStatus(`Pieza ${number}: ${message}`),
        onProgress: (ratio) => {
          progressBarEl.style.width = `${(ratio * 100).toFixed(1)}%`;
          setStatus(`Pieza ${number}: montando el vídeo… ${Math.round(ratio * 100)} %`);
        },
      },
    );
    return {
      url: URL.createObjectURL(mp4),
      name: `${base}.mp4`,
      video: true,
      bytes: mp4.size,
      label: label(s, i),
    };
  }

  render(ctx, opts);
  const png = await toBlob(canvas);
  return {
    url: URL.createObjectURL(png),
    name: `${base}.png`,
    video: false,
    bytes: png.size,
    label: label(s, i),
  };
}

function save(r: Result): void {
  const a = document.createElement("a");
  a.href = r.url;
  a.download = r.name;
  a.click();
}

function showResults(): void {
  const cards = results.map((r) => {
    const card = document.createElement("div");
    card.className = "result";
    let view: HTMLImageElement | HTMLVideoElement;
    if (r.video) {
      view = document.createElement("video");
      view.controls = true;
      view.playsInline = true;
    } else {
      view = document.createElement("img");
      view.alt = r.label;
    }
    view.src = r.url;
    const info = document.createElement("p");
    info.className = "muted small";
    info.textContent =
      `${r.label} · ${r.video ? "MP4" : "PNG"} · ${(r.bytes / (1024 * 1024)).toFixed(1)} MB`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-secondary";
    btn.textContent = "Descargar";
    btn.addEventListener("click", () => save(r));
    card.append(view, info, btn);
    return card;
  });
  resultsEl.replaceChildren(...cards);
  downloadEl.hidden = results.length < 2;
}

function setBusy(value: boolean): void {
  busy = value;
  generateEl.disabled = value;
  generateEl.textContent = value ? "MONTANDO…" : "GENERA EL HILO";
  if (!value) {
    progressEl.hidden = true;
    progressBarEl.style.width = "0";
  }
}

// Al llegar el trozo de la fuente con un emoji, se vuelve a medir y a pintar.
onEmojiLoad(() => {
  resetMetrics();
  for (const s of slides) if (s !== cur()) paintThumb(s);
  draw();
});

function generate(): void {
  if (busy) return;
  pausePreview();

  // La revision arranca ya, no al final: montar un video tarda, y de nada
  // sirve enterarse de la errata cuando el texto lleva un minuto incrustado.
  outputEl.hidden = false;
  void review();

  void (async () => {
    setBusy(true);
    try {
      await ensureFonts();
      // Los emojis tienen que haber llegado antes de pintar las piezas.
      await loadEmojiFont(slides.map((s) => `${s.text} ${s.topOn ? s.topText : ""}`).join(" "));
      const started = performance.now();
      const built: Result[] = [];
      for (const [i, s] of slides.entries()) {
        progressEl.hidden = !videoOf(s);
        progressBarEl.style.width = "0";
        setStatus(`Pieza ${i + 1} de ${slides.length}…`);
        built.push(await build(s, i));
      }
      for (const r of results) URL.revokeObjectURL(r.url);
      results = built;
      showResults();
      const seconds = (performance.now() - started) / 1000;
      const n = built.length;
      setStatus(`Listo: ${n} ${n === 1 ? "pieza" : "piezas"} en ${seconds.toFixed(0)} s.`);
      outputEl.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      console.error(err);
      setStatus(err instanceof Error ? err.message : "No se pudo generar el hilo.", "error");
    } finally {
      setBusy(false);
    }
  })();
}

generateEl.addEventListener("click", generate);

// De una en una y con un respiro: lanzadas todas a la vez, el navegador se
// queda con la primera descarga y tira las demas.
downloadEl.addEventListener("click", () => {
  results.forEach((r, i) => setTimeout(() => save(r), i * 350));
});

// --- Revision del texto ----------------------------------------------------

/** Un texto del hilo y donde cae dentro de lo que se manda a revisar. */
interface Part {
  slide: Slide;
  field: "text" | "topText";
  start: number;
  text: string;
}

/**
 * Todos los textos del hilo, en orden. Se revisan juntos, en una sola
 * consulta: la API publica de LanguageTool tiene un cupo por minuto, y un hilo
 * de diez piezas con una consulta por texto se lo come entero.
 */
function parts(): Part[] {
  const out: Part[] = [];
  let start = 0;
  for (const slide of slides) {
    for (const field of ["topText", "text"] as const) {
      if (field === "topText" && !slide.topOn) continue;
      const text = slide[field];
      if (text.trim() === "") continue;
      out.push({ slide, field, start, text });
      start += text.length + SEPARATOR.length;
    }
  }
  return out;
}

/** Entre texto y texto, un parrafo aparte: asi no se leen como una sola frase. */
const SEPARATOR = "\n\n";

/** Ultimo texto revisado con exito, para no preguntar dos veces por lo mismo. */
let reviewed: string | null = null;
/** Cada revision anula el pintado de la anterior, que pudo tardar mas. */
let reviewToken = 0;
/** Lo que aplicaria CORREGIR: cada texto con su version arreglada. */
let fixes: { part: Part; fixed: string }[] = [];

function setReview(title: string, issues: Issue[] = [], checked: Part[] = []): void {
  reviewEl.hidden = false;
  reviewTitleEl.textContent = title;

  reviewListEl.replaceChildren();
  reviewListEl.hidden = issues.length === 0;
  for (const issue of issues) {
    const li = document.createElement("li");
    const marked = document.createElement("q");
    marked.textContent = issue.text;
    li.append(marked);
    if (issue.replacements.length > 0) {
      const to = document.createElement("b");
      to.textContent = issue.replacements.join(", ");
      li.append(" → ", to);
    }
    const why = document.createElement("span");
    why.className = "muted";
    why.textContent = ` · ${issue.message}`;
    li.append(why);
    reviewListEl.append(li);
  }

  // Cada aviso vuelve a su texto, con las posiciones contadas desde su inicio.
  fixes = [];
  for (const part of checked) {
    const end = part.start + part.text.length;
    const own = issues
      .filter((i) => i.start >= part.start && i.end <= end)
      .map((i) => ({ ...i, start: i.start - part.start, end: i.end - part.start }));
    const fixed = own.length > 0 ? applyFixes(part.text, own) : part.text;
    if (fixed !== part.text) fixes.push({ part, fixed });
  }
  reviewFixEl.hidden = fixes.length === 0;
  reviewProposalEl.textContent = fixes.map((f) => f.fixed).join(" · ");
}

async function review(): Promise<void> {
  const checked = parts();
  const joined = checked.map((p) => p.text).join(SEPARATOR);
  if (joined === reviewed) return;
  const token = ++reviewToken;
  if (joined === "") {
    reviewEl.hidden = true;
    reviewed = joined;
    return;
  }
  setReview("Revisando el texto…");
  try {
    const issues = await check(joined, "*+");
    if (token !== reviewToken) return;
    reviewed = joined;
    const n = issues.length;
    setReview(
      n === 0 ? "Sin erratas." : `${n} ${n === 1 ? "aviso" : "avisos"} en el texto`,
      issues,
      checked,
    );
  } catch {
    if (token !== reviewToken) return;
    // Que no se pueda revisar no debe estropear el hilo, que ya va en marcha.
    setReview("No se pudo revisar el texto.");
  }
}

/** Aplica las propuestas a sus textos y rehace el hilo, que si no queda viejo. */
fixEl.addEventListener("click", () => {
  if (busy || fixes.length === 0) return;
  for (const { part, fixed } of fixes) {
    // Si el texto se ha tocado desde la revision, las posiciones ya no valen.
    if (part.slide[part.field] === part.text) part.slide[part.field] = fixed;
  }
  fixes = [];
  for (const s of slides) if (s !== cur()) paintThumb(s);
  showSlide();
  draw();
  generate();
});

// --- Historial --------------------------------------------------------------

/** Lo que se guarda de cada pieza del hilo. Los archivos, por su `fileId`. */
interface SavedSlide {
  /** Los hilos de antes no lo traen: toman el del hilo. */
  look?: Look;
  text: string;
  size: number;
  topOn: boolean;
  topText: string;
  topSize: number;
  marginBottom: number;
  marginTop: number;
  marginSide: number;
  bandPad: number;
  bigScale: number;
  arrow: boolean;
  active: number;
  trim: { start: number; end: number };
  /** De TIKTOK. Los hilos de antes no los traen. */
  pos?: { x: number; y: number };
  box?: boolean;
  align?: "center" | "left";
  /** Los hilos de antes no lo traen: blanco. */
  bg?: MediaBg;
  /** `crop` no lo traen los hilos de antes del recorte: la imagen entera. */
  items: { fileId: string; transform: MediaTransform; flip: boolean; crop?: Crop | null }[];
  inset: {
    on: boolean;
    fileId: string | null;
    cx: number;
    cy: number;
    radius: number;
    zoom: number;
    offsetX: number;
    offsetY: number;
  };
}

/** Un hilo guardado: sus piezas y los colores de cada aspecto. */
interface WorkData {
  /**
   * Los hilos de antes guardaban un aspecto y dos colores para todo el hilo.
   * Se siguen leyendo: es el aspecto de las piezas que no traen el suyo.
   */
  look?: Look;
  colorText?: string;
  colorHighlight?: string;
  colors?: Colors;
  slides: SavedSlide[];
}

/** True si el hilo no tiene todavia nada que merezca guardarse. */
function isEmpty(): boolean {
  return slides.every(
    (s) =>
      s.items.length === 0 &&
      !s.inset.media &&
      s.text.trim() === "" &&
      s.topText.trim() === "",
  );
}

function saved(s: Slide): SavedSlide {
  return {
    look: s.look,
    text: s.text,
    size: s.size,
    topOn: s.topOn,
    topText: s.topText,
    topSize: s.topSize,
    marginBottom: s.marginBottom,
    marginTop: s.marginTop,
    marginSide: s.marginSide,
    bandPad: s.bandPad,
    bigScale: s.bigScale,
    arrow: s.arrow,
    active: s.active,
    trim: { ...s.trim },
    pos: { ...s.pos },
    box: s.box,
    bg: s.bg,
    align: s.align,
    items: s.items.map((it) => ({
      fileId: it.media.id,
      transform: { ...it.transform },
      flip: it.flip,
      crop: it.crop ? { ...it.crop } : null,
    })),
    inset: {
      on: s.inset.on,
      fileId: s.inset.media?.id ?? null,
      cx: s.inset.cx,
      cy: s.inset.cy,
      radius: s.inset.radius,
      zoom: s.inset.zoom,
      offsetX: s.inset.offsetX,
      offsetY: s.inset.offsetY,
    },
  };
}

function workData(): WorkData {
  return {
    colors,
    slides: slides.map(saved),
  };
}

/** El primer texto del hilo, sin marcas, para reconocerlo en la lista. */
function workTitle(): string {
  for (const s of slides) {
    const text = (s.text || s.topText).replace(/[*+]/g, "").replace(/\s+/g, " ").trim();
    if (text) return text.length > 70 ? `${text.slice(0, 70)}…` : text;
  }
  return "Sin texto";
}

/** Cambia el hilo abierto por otro: suelta lo cargado y pone las piezas nuevas. */
function replaceSlides(next: Slide[]): void {
  pausePreview();
  for (const s of slides) dropSlide(s);
  slides.splice(0, slides.length, ...(next.length > 0 ? next : [newSlide()]));
  current = 0;
  showStrip();
  for (const s of slides.slice(1)) paintThumb(s);
  showSlide();
  draw();
}

/**
 * El aspecto de un hilo guardado. Los que se guardaron en NEW, que ya no
 * existe, pasan a CLASSIC: es el que mas se le parece de los dos que quedan.
 */
function reviveLook(look: Look | "new" | undefined, fallback: Look): Look {
  if (look === "classic" || look === "tiktok") return look;
  return fallback;
}

/** Vuelve a montar una pieza guardada, con sus archivos sacados de la base. */
async function revive(
  d: SavedSlide,
  getFile: (id: string) => Promise<File | null>,
  look: Look,
): Promise<Slide> {
  const s = newSlide(reviveLook(d.look, look));
  s.text = d.text;
  s.size = d.size;
  s.topOn = d.topOn;
  s.topText = d.topText;
  s.topSize = d.topSize;
  s.marginBottom = d.marginBottom;
  s.marginTop = d.marginTop;
  s.marginSide = d.marginSide;
  s.bandPad = d.bandPad;
  s.bigScale = d.bigScale;
  s.arrow = d.arrow;
  s.trim = { ...d.trim };
  if (d.pos) s.pos = { ...d.pos };
  s.box = d.box ?? true;
  s.bg = d.bg === "black" ? "black" : "white";
  s.align = d.align ?? styleOf(s).align;

  const load = async (fileId: string): Promise<Media | null> => {
    const file = await getFile(fileId);
    if (!file) return null;
    try {
      return await (file.type.startsWith("video/") ? openVideo(file, fileId) : openImage(file, fileId));
    } catch {
      // Un archivo que ya no se abre no debe llevarse por delante el hilo.
      return null;
    }
  };

  for (const it of d.items) {
    const media = await load(it.fileId);
    if (media) {
      const crop = media.kind === "image" && it.crop ? { ...it.crop } : null;
      s.items.push({ media, transform: { ...it.transform }, flip: it.flip, crop });
    }
  }
  s.active = clamp(d.active, 0, Math.max(0, s.items.length - 1));

  const { fileId, ...inset } = d.inset;
  Object.assign(s.inset, inset);
  if (fileId) {
    const media = await load(fileId);
    if (media?.kind === "image") {
      s.inset.media = media;
      s.inset.source = media.el;
      s.inset.size = media.size;
    }
  }
  return s;
}

/**
 * El historial, el comun del taller. Aqui solo se le dice que es un hilo: como
 * se fotografia, como se vuelve a montar y como se deja en blanco.
 */
const historico = historial<WorkData>({
  tool: "hilogenerator",
  host: historyEl,
  heading: "Últimos hilos",
  freshLabel: "Nuevo hilo",
  snapshot: () => {
    const files: SavedFile[] = [];
    for (const s of slides) {
      for (const m of [...s.items.map((it) => it.media), s.inset.media]) {
        if (m) files.push({ id: m.id, file: m.file });
      }
    }
    return {
      data: workData(),
      files,
      title: workTitle(),
      thumb: slides[0]?.thumb.toDataURL("image/jpeg", 0.75) ?? "",
      empty: isEmpty(),
    };
  },
  restore: async (data, getFile) => {
    const look = reviveLook(data.look, "classic");
    colors = defaultColors();
    if (data.colors) {
      Object.assign(colors, data.colors);
    } else if (data.colorText && data.colorHighlight) {
      colors[look] = { text: data.colorText, highlight: data.colorHighlight };
    }
    const next: Slide[] = [];
    for (const d of data.slides) next.push(await revive(d, getFile, look));
    replaceSlides(next);
    setStatus("");
  },
  reset: () => {
    // Un hilo nuevo sigue en el aspecto de la pieza que estaba abierta.
    const look = cur().look;
    colors = defaultColors();
    replaceSlides([newSlide(look)]);
    setStatus("");
  },
  describe: (data) => {
    const n = data.slides.length;
    return `${n} ${n === 1 ? "pieza" : "piezas"}`;
  },
  isBusy: () => busy,
  onError: (message) => setStatus(message, "error"),
});

// El de la tira hace lo mismo que el de la lista: a mano esta en los dos sitios.
newWorkEl.addEventListener("click", () => void historico.fresh());

// --- Arranque ---------------------------------------------------------------

previewEl.width = CANVAS_W;
previewEl.height = CANVAS_H;
hlEl.min = String(BIG_SCALE_MIN);
hlEl.max = String(BIG_SCALE_MAX);
bandPadEl.min = String(BAND_PAD_MIN);
bandPadEl.max = String(BAND_PAD_MAX);
for (const el of [marginBottomEl, marginTopEl]) {
  el.min = String(MARGIN_MIN);
  el.max = String(MARGIN_MAX);
}
zoomEl.min = String(MEDIA_ZOOM_MIN);
zoomEl.max = String(ZOOM_MAX);
insetSizeEl.min = String(INSET.radiusMin);
insetSizeEl.max = String(INSET.radiusMax);
insetZoomEl.min = String(ZOOM_MIN);
insetZoomEl.max = String(ZOOM_MAX);

showStrip();
showSlide();
draw();

void (async () => {
  await ensureFonts();
  draw();

  await historico.start();
})();
