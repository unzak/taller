import { CropTool, type Crop, type CropTarget } from "../../comun/crop.js";
import { loadEmoji, onEmojiLoad } from "../../comun/emoji.js";
import overlayUrl from "./assets/overlay.png";
import logoCabronazi from "./assets/logo-cabronazi.png";
import logoDeportes from "./assets/logo-deportes.png";
import logoGamer from "./assets/logo-gamer.png";
import logoMotor from "./assets/logo-motor.png";
import logoPeludos from "./assets/logo-peludos.png";
import ruleCoreUrl from "./assets/rule-core.png";
import ruleGlowUrl from "./assets/rule-glow.png";
import {
  CANVAS_H,
  CANVAS_W,
  COLOR_BASE,
  COLOR_HIGHLIGHT,
  FONT_FAMILY,
  FONT_WEIGHT,
  INSET_DEFAULT_CX,
  INSET_DEFAULT_CY,
  INSET_DEFAULT_R,
  INSET_MAX_R,
  INSET_MIN_R,
  BADGE_SIZE,
  PHOTO_H,
  SWATCHES,
  VERTICALS,
  type VerticalId,
  ZOOM_MAX,
  ZOOM_MIN,
} from "./format.js";
import {
  clampInsetOffset,
  clampPhotoOffset,
  hitsInset,
  photoColumn,
  render,
  type Inset,
  type Photo,
} from "./render.js";
import { historial, newId, thumbnail, type SavedFile } from "../../comun/historial.js";
import { nav } from "../../comun/nav.js";
import { applyFixes, check, type Issue } from "../../comun/spell.js";
import "./style.css";

// La barra de las tres, lo primero: el hueco ya tiene su alto reservado en la
// piel, asi que rellenarlo no mueve nada de sitio.
nav("news-maker");

function need<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id} en el HTML`);
  return el as unknown as T;
}

const dropEl = need<HTMLDivElement>("drop");
const fileEl = need<HTMLInputElement>("file");
const pickEl = need<HTMLButtonElement>("pick");
const fileNameEl = need<HTMLParagraphElement>("file-name");
const zoomEl = need<HTMLInputElement>("zoom");
const file2El = need<HTMLInputElement>("file2");
const addPhotoEl = need<HTMLButtonElement>("add-photo");
const file2NameEl = need<HTMLParagraphElement>("file2-name");
const photo2ControlsEl = need<HTMLDivElement>("photo2-controls");
const zoom2El = need<HTMLInputElement>("zoom2");
const photo2RemoveEl = need<HTMLButtonElement>("photo2-remove");
const textEl = need<HTMLTextAreaElement>("text");
const baseEl = need<HTMLInputElement>("color-base");
const highEl = need<HTMLInputElement>("color-highlight");
const ringEl = need<HTMLInputElement>("color-ring");
const verticalEl = need<HTMLSelectElement>("vertical");
const generateEl = need<HTMLButtonElement>("generate");
const statusEl = need<HTMLParagraphElement>("status");
const dropInsetEl = need<HTMLDivElement>("drop-inset");
const fileInsetEl = need<HTMLInputElement>("file-inset");
const pickInsetEl = need<HTMLButtonElement>("pick-inset");
const fileInsetNameEl = need<HTMLParagraphElement>("file-inset-name");
const insetControlsEl = need<HTMLDivElement>("inset-controls");
const insetSizeEl = need<HTMLInputElement>("inset-size");
const insetZoomEl = need<HTMLInputElement>("inset-zoom");
const insetRemoveEl = need<HTMLButtonElement>("inset-remove");
const ringColorFieldEl = need<HTMLDivElement>("ring-color-field");
const previewEl = need<HTMLCanvasElement>("preview");
const outputEl = need<HTMLElement>("output");
const resultEl = need<HTMLCanvasElement>("result");
const resultInfoEl = need<HTMLParagraphElement>("result-info");
const reviewEl = need<HTMLDivElement>("review");
const reviewTitleEl = need<HTMLParagraphElement>("review-title");
const reviewListEl = need<HTMLUListElement>("review-list");
const reviewFixEl = need<HTMLDivElement>("review-fix");
const reviewProposalEl = need<HTMLParagraphElement>("review-proposal");
const fixEl = need<HTMLButtonElement>("fix");
const downloadEl = need<HTMLButtonElement>("download");
const previewPanelEl = need<HTMLElement>("preview-panel");
const miniEl = need<HTMLDivElement>("mini");
const miniCanvasEl = need<HTMLCanvasElement>("mini-canvas");
const miniCloseEl = need<HTMLButtonElement>("mini-close");
const historyEl = need<HTMLElement>("history");

const previewCtx = previewEl.getContext("2d");
const resultCtx = resultEl.getContext("2d", { willReadFrequently: false });
const miniCtx = miniCanvasEl.getContext("2d");
if (!previewCtx || !resultCtx || !miniCtx) throw new Error("Este navegador no soporta canvas 2D");

/**
 * Las fotos del fondo, en el orden en que se ven: una ocupa el ancho entero y
 * dos se reparten el lienzo mitad y mitad, cada una con su propio encuadre.
 */
const photos: Photo[] = [];
let overlay: HTMLImageElement | null = null;
let ruleGlow: HTMLImageElement | null = null;
let ruleCore: HTMLImageElement | null = null;
let inset: Inset | null = null;

/**
 * Los archivos de las fotos, en el mismo orden que `photos`, y el de la mosca.
 * Las fotos solo guardan la imagen ya cargada; el historial necesita ademas el
 * archivo original para poder volver a montarla.
 */
const photoFiles: SavedFile[] = [];
let insetFile: SavedFile | null = null;

/**
 * Que se manipula al actuar sobre la mosca: la mosca misma o su contenido.
 * Manda sobre el arrastre, la rueda y el pellizco, para que dentro de un modo
 * todos los gestos afecten a lo mismo.
 */
let insetMode: "move" | "frame" = "move";

/**
 * Un archivo por vertical. Cabronazi es la mascota recortada de la capa
 * INFERIOR y va a su tamaño original; las demas son distintivos circulares
 * que se escalan a BADGE_SIZE.
 */
const LOGO_URLS: Record<VerticalId, string> = {
  cabronazi: logoCabronazi,
  peludos: logoPeludos,
  gamer: logoGamer,
  deportes: logoDeportes,
  motor: logoMotor,
};
const logos = new Map<VerticalId, HTMLImageElement>();

function currentVertical(): VerticalId {
  return verticalEl.value as VerticalId;
}

/** Color de marca de la vertical elegida, para el halo de los filetes. */
function currentColor(): string {
  const v = VERTICALS.find((x) => x.id === currentVertical());
  return v?.color ?? VERTICALS[0].color;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar la imagen: ${src}`));
    img.src = src;
  });
}

function draw(): void {
  if (!overlay || !ruleGlow || !ruleCore) return;
  void loadEmoji(textEl.value);
  // Centralizado aqui: asi ningun gesto puede dejar un encuadre invalido.
  photos.forEach((ph, i) => clampPhotoOffset(ph, photoColumn(i, photos.length)));
  if (inset) clampInsetOffset(inset);
  render(previewCtx!, {
    photos,
    overlay,
    ruleGlow,
    ruleCore,
    ruleColor: currentColor(),
    logo: logos.get(currentVertical()) ?? null,
    logoSize: currentVertical() === "cabronazi" ? null : BADGE_SIZE,
    inset,
    text: textEl.value,
    colorBase: baseEl.value,
    colorHighlight: highEl.value,
    colorRing: ringEl.value,
  });
  drawMini();
  updateMini();
  historico.schedule();
  showCropButtons();
  // El marco del recorte va despues de copiar la miniatura: solo en la previa.
  cropTool.draw(previewCtx!);
}

/* ---------- vista previa flotante (movil) ---------- */

/** Una vez cerrada a mano, no vuelve a salir en toda la sesion. */
let miniDismissed = false;

/**
 * Cuanto antes de que asome el apartado de la previa se retira la miniatura:
 * con las dos a la vista sobra una. Poco margen a proposito, que en el movil
 * el formulario entero cabe en dos pantallas y comerse mas es quedarse sin
 * miniatura justo cuando sirve, escribiendo el rotulo.
 */
const MINI_HIDE_MARGIN = 40;

/** Copia la previa grande en la miniatura: mas barato que volver a componer. */
function drawMini(): void {
  miniCtx!.drawImage(previewEl, 0, 0, miniCanvasEl.width, miniCanvasEl.height);
}

/** True cuando el apartado de la previa esta a la vista, o a punto de estarlo. */
function previewIsNear(): boolean {
  const rect = previewPanelEl.getBoundingClientRect();
  return rect.top - MINI_HIDE_MARGIN < window.innerHeight && rect.bottom > 0;
}

function updateMini(): void {
  // Solo tiene sentido cuando ya hay algo que mirar.
  const show = !miniDismissed && photos.length > 0 && !previewIsNear();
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

// Tocar la miniatura lleva a la previa grande.
miniCanvasEl.addEventListener("click", () => {
  previewEl.scrollIntoView({ behavior: "smooth", block: "center" });
});

function setStatus(msg: string, kind: "info" | "error" = "info"): void {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", kind === "error");
}

/* ---------- carga de la foto ---------- */

/** Deja la interfaz acorde a si hay o no segunda imagen. */
function setPhoto2UI(visible: boolean): void {
  photo2ControlsEl.hidden = !visible;
  file2NameEl.hidden = !visible;
  addPhotoEl.hidden = visible;
}

/**
 * Carga un archivo en la ranura dada: 0 es la foto de siempre y 1 la segunda.
 * Al cambiar el numero de fotos cambia el ancho del hueco, asi que el encuadre
 * de la que ya estaba vuelve al punto de partida en vez de quedarse torcido.
 */
async function useFile(file: File, slot: 0 | 1, id = newId()): Promise<void> {
  if (!file.type.startsWith("image/")) {
    setStatus("Ese archivo no es una imagen.", "error");
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const antes = photos.length;
    photos[slot] = {
      image: img,
      size: { width: img.naturalWidth, height: img.naturalHeight },
      transform: { zoom: 1, offsetX: 0, offsetY: 0 },
      crop: null,
    };
    photoFiles[slot] = { id, file };
    const nameEl = slot === 0 ? fileNameEl : file2NameEl;
    nameEl.textContent = `${file.name} · ${img.naturalWidth}×${img.naturalHeight}`;
    if (slot === 1) setPhoto2UI(true);
    if (photos.length !== antes) {
      // Con la segunda foto el reparto cambia: todos los encuadres a cero.
      for (const ph of photos) ph.transform = { zoom: 1, offsetX: 0, offsetY: 0 };
    }
    zoomEl.value = String(photos[0]?.transform.zoom ?? 1);
    zoom2El.value = String(photos[1]?.transform.zoom ?? 1);
    const minimo = CANVAS_W / photos.length;
    if (img.naturalWidth < minimo) {
      setStatus(
        `Aviso: la foto tiene ${img.naturalWidth} px de ancho y su hueco pide ${Math.round(minimo)}. Se verá pixelada.`,
        "error",
      );
    } else {
      setStatus("Listo para generar.");
    }
    draw();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "No se pudo abrir la imagen.", "error");
  }
}

pickEl.addEventListener("click", () => fileEl.click());
fileEl.addEventListener("change", () => {
  const file = fileEl.files?.[0];
  if (file) void useFile(file, 0);
});

addPhotoEl.addEventListener("click", () => file2El.click());
file2El.addEventListener("change", () => {
  const file = file2El.files?.[0];
  if (file) void useFile(file, 1);
});

photo2RemoveEl.addEventListener("click", () => {
  photos.length = Math.min(photos.length, 1);
  photoFiles.length = Math.min(photoFiles.length, 1);
  // Vuelve a mandar una sola foto en todo el ancho: su encuadre ya no vale.
  const sola = photos[0];
  if (sola) sola.transform = { zoom: 1, offsetX: 0, offsetY: 0 };
  zoomEl.value = "1";
  zoom2El.value = "1";
  file2El.value = "";
  file2NameEl.textContent = "Sin segunda imagen";
  setPhoto2UI(false);
  draw();
});

/** El destino lo decide la zona enfocada; fuera de ellas se carga la foto principal. */
function imageTarget(element: EventTarget | null): "photo" | "photo2" | "inset" {
  const zone = element instanceof Element ? element.closest<HTMLElement>("[data-image-target]") : null;
  if (zone?.dataset.imageTarget === "inset") return "inset";
  if (zone?.dataset.imageTarget === "photo2") return "photo2";
  return "photo";
}

function transferImage(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const item of data.items) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return Array.from(data.files).find((file) => file.type.startsWith("image/")) ?? null;
}

function useTransferredImage(file: File, target: ReturnType<typeof imageTarget>): void {
  if (target === "inset") {
    void useInsetFile(file);
  } else if (target === "photo2") {
    if (!photos[0]) {
      setStatus("Añade primero la imagen principal.", "error");
      return;
    }
    void useFile(file, 1);
  } else {
    void useFile(file, 0);
  }
}

/** Las imágenes arrastradas desde otra pestaña suelen llegar como HTML, no como archivo. */
function draggedImageUrl(data: DataTransfer): string | null {
  const html = data.getData("text/html");
  const src = html ? new DOMParser().parseFromString(html, "text/html").querySelector("img")?.getAttribute("src") : null;
  const uri = data.getData("text/uri-list").split(/\r?\n/).find((line) => line && !line.startsWith("#"));
  const value = src || (uri && /\.(?:png|jpe?g|gif|webp|avif|bmp|svg)(?:[?#]|$)/i.test(uri) ? uri : null);
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

async function useDraggedImageUrl(url: string, target: ReturnType<typeof imageTarget>): Promise<void> {
  try {
    const response = await fetch(url, { credentials: "omit" });
    if (!response.ok) throw new Error("Imagen no disponible");
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) throw new Error("No es una imagen");
    const name = new URL(url).pathname.split("/").pop() || "imagen-arrastrada";
    useTransferredImage(new File([blob], name, { type: blob.type }), target);
  } catch {
    setStatus("No se pudo cargar esa imagen. Usa «Copiar imagen» y pégala con Ctrl+V / ⌘V, o elige un archivo.", "error");
  }
}

// El evento nativo permite Ctrl+V/Cmd+V sin pedir acceso general al portapapeles.
document.addEventListener("paste", (event) => {
  const file = transferImage(event.clipboardData);
  if (!file) return; // El texto sigue pegándose normalmente en el titular.
  event.preventDefault();
  useTransferredImage(file, imageTarget(event.target));
});

for (const zone of [dropEl, need<HTMLDivElement>("drop-photo2"), dropInsetEl]) {
  zone.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Element && !event.target.closest("button, input")) zone.focus();
  });
  for (const name of ["dragenter", "dragover"] as const) {
    zone.addEventListener(name, (event) => {
      if (!event.dataTransfer?.types.some((type) => ["Files", "text/html", "text/uri-list"].includes(type))) return;
      event.preventDefault();
      zone.classList.add("over");
    });
  }
  zone.addEventListener("dragleave", (event) => {
    if (!(event.relatedTarget instanceof Node) || !zone.contains(event.relatedTarget)) {
      zone.classList.remove("over");
    }
  });
}

// Evita que soltar un archivo fuera del recuadro sustituya la página del editor.
document.addEventListener("dragover", (event) => {
  const types = event.dataTransfer?.types ?? [];
  const inZone = event.target instanceof Element && event.target.closest("[data-image-target]");
  if (!types.includes("Files") && !(inZone && types.some((type) => ["text/html", "text/uri-list"].includes(type)))) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
});
document.addEventListener("drop", (event) => {
  document.querySelectorAll(".drop.over").forEach((zone) => zone.classList.remove("over"));
  const data = event.dataTransfer;
  if (!data) return;
  const file = transferImage(data);
  const url = file ? null : draggedImageUrl(data);
  if (!file && !url && !data.files.length) return;
  event.preventDefault();
  const target = imageTarget(event.target);
  if (file) useTransferredImage(file, target);
  else if (url) void useDraggedImageUrl(url, target);
  else setStatus("Ese archivo no es una imagen.", "error");
});

/* ---------- reencuadre ---------- */

zoomEl.addEventListener("input", () => {
  const ph = photos[0];
  if (!ph) return;
  ph.transform.zoom = Number(zoomEl.value);
  draw();
});

zoom2El.addEventListener("input", () => {
  const ph = photos[1];
  if (!ph) return;
  ph.transform.zoom = Number(zoom2El.value);
  draw();
});

/** Que se manipula con el gesto: la mosca, o una de las fotos por su indice. */
type Target = { kind: "inset" } | { kind: "photo"; index: number };

/** El control de zoom que le toca a cada foto. */
function zoomInput(index: number): HTMLInputElement {
  return index === 0 ? zoomEl : zoom2El;
}

/** Punteros activos sobre la vista previa, en coordenadas de pantalla. */
const pointers = new Map<number, { x: number; y: number }>();
let dragTarget: Target | null = null;
let lastX = 0;
let lastY = 0;

/** Estado del pellizco, mientras haya dos dedos apoyados. */
let pinch: { dist: number; zoom: number; radius: number; insetZoom: number } | null = null;

/** El canvas se muestra escalado: pasar coordenadas de pantalla a px del lienzo. */
function canvasScale(): number {
  return CANVAS_W / previewEl.getBoundingClientRect().width;
}

function toCanvas(x: number, y: number): { x: number; y: number } {
  const rect = previewEl.getBoundingClientRect();
  const s = canvasScale();
  return { x: (x - rect.left) * s, y: (y - rect.top) * s };
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Que se manipula segun donde caiga un punto: la mosca o la foto de fondo. */
function targetAt(clientX: number, clientY: number): Target | null {
  const p = toCanvas(clientX, clientY);
  if (inset && hitsInset(inset, p.x, p.y)) return { kind: "inset" };
  if (photos.length === 0) return null;
  // Cada foto manda en su mitad: el punto dice cual se esta tocando.
  const i = Math.floor((p.x / CANVAS_W) * photos.length);
  return { kind: "photo", index: clamp(i, 0, photos.length - 1) };
}

/** Distancia y punto medio entre los dos primeros dedos. */
function pinchGeometry(): { dist: number; mx: number; my: number } | null {
  const [a, b] = [...pointers.values()];
  if (!a || !b) return null;
  return {
    dist: Math.hypot(a.x - b.x, a.y - b.y),
    mx: (a.x + b.x) / 2,
    my: (a.y + b.y) / 2,
  };
}

function startPinch(): void {
  const g = pinchGeometry();
  if (!g) return;
  // El destino lo decide el punto medio: pellizcar sobre la mosca la escala a
  // ella, y en cualquier otro sitio hace zoom de la foto.
  dragTarget = targetAt(g.mx, g.my);
  if (!dragTarget) return;
  pinch = {
    dist: g.dist,
    zoom: dragTarget.kind === "photo" ? (photos[dragTarget.index]?.transform.zoom ?? 1) : 1,
    radius: inset?.radius ?? INSET_DEFAULT_R,
    insetZoom: inset?.zoom ?? 1,
  };
  lastX = g.mx;
  lastY = g.my;
}

previewEl.addEventListener("pointerdown", (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (cropTool.active) {
    // Mientras se recorta, el lienzo es del marco.
    if (pointers.size === 1) cropTool.down(e);
    return;
  }

  if (pointers.size >= 2) {
    startPinch();
  } else {
    // Un solo dedo o raton: pinchar encima de la mosca la mueve a ella.
    dragTarget = targetAt(e.clientX, e.clientY);
    // La ultima foto tocada es la que se recorta.
    if (dragTarget?.kind === "photo") cropSlot = dragTarget.index;
    lastX = e.clientX;
    lastY = e.clientY;
  }

  // La captura mantiene el seguimiento aunque el dedo salga del lienzo.
  // Va la ultima y protegida: si fallara, el arrastre debe seguir vivo.
  try {
    previewEl.setPointerCapture(e.pointerId);
  } catch {
    /* sin captura, pero el gesto sigue funcionando */
  }
});

previewEl.addEventListener("pointermove", (e) => {
  if (pointers.has(e.pointerId)) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (cropTool.active) {
    cropTool.move(e);
    return;
  }

  if (!dragTarget) {
    // Sin arrastrar, el cursor indica que hay algo agarrable debajo.
    const p = toCanvas(e.clientX, e.clientY);
    previewEl.classList.toggle(
      "over-inset",
      Boolean(inset && hitsInset(inset, p.x, p.y)),
    );
    return;
  }

  const s = canvasScale();

  if (pinch && pointers.size >= 2) {
    const g = pinchGeometry();
    if (!g || pinch.dist === 0) return;
    const ratio = g.dist / pinch.dist;
    if (dragTarget.kind === "inset" && inset) {
      if (insetMode === "frame") {
        inset.zoom = clamp(pinch.insetZoom * ratio, ZOOM_MIN, ZOOM_MAX);
        insetZoomEl.value = String(inset.zoom);
      } else {
        inset.radius = clamp(pinch.radius * ratio, INSET_MIN_R, INSET_MAX_R);
        insetSizeEl.value = String(Math.round(inset.radius));
      }
      clampInsetOffset(inset);
    } else if (dragTarget.kind === "photo") {
      const ph = photos[dragTarget.index];
      if (ph) {
        ph.transform.zoom = clamp(pinch.zoom * ratio, ZOOM_MIN, ZOOM_MAX);
        zoomInput(dragTarget.index).value = String(ph.transform.zoom);
      }
    }
    // El punto medio tambien arrastra, que es lo que espera el dedo.
    move(dragTarget, (g.mx - lastX) * s, (g.my - lastY) * s);
    lastX = g.mx;
    lastY = g.my;
    draw();
    return;
  }

  move(dragTarget, (e.clientX - lastX) * s, (e.clientY - lastY) * s);
  lastX = e.clientX;
  lastY = e.clientY;
  draw();
});

/**
 * Suavidad de la rueda. Una muesca tipica manda deltaY 100, asi que con 2000
 * sale un ~5% por muesca: hacen falta unas 22 para recorrer todo el rango.
 * Cuanto mas alto, mas progresivo.
 */
const WHEEL_DIVISOR = 2000;
/** Tope por evento, para que un golpe fuerte de rueda no pegue un salto. */
const WHEEL_MAX_DELTA = 120;

/** Rueda del raton: hace zoom de lo que haya bajo el cursor. */
previewEl.addEventListener(
  "wheel",
  (e) => {
    if (cropTool.active) return;
    const target = targetAt(e.clientX, e.clientY);
    if (!target) return;
    e.preventDefault();
    // deltaMode: 0 = px, 1 = lineas (Firefox), 2 = paginas.
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
    const delta = clamp(e.deltaY * unit, -WHEEL_MAX_DELTA, WHEEL_MAX_DELTA);
    // Exponencial, para que el paso se note igual en cualquier escala.
    const factor = Math.exp(-delta / WHEEL_DIVISOR);
    if (target.kind === "inset" && inset) {
      if (insetMode === "frame") {
        inset.zoom = clamp(inset.zoom * factor, ZOOM_MIN, ZOOM_MAX);
        insetZoomEl.value = String(inset.zoom);
      } else {
        inset.radius = clamp(inset.radius * factor, INSET_MIN_R, INSET_MAX_R);
        insetSizeEl.value = String(Math.round(inset.radius));
      }
      clampInsetOffset(inset);
    } else if (target.kind === "photo") {
      const ph = photos[target.index];
      if (ph) {
        ph.transform.zoom = clamp(ph.transform.zoom * factor, ZOOM_MIN, ZOOM_MAX);
        zoomInput(target.index).value = String(ph.transform.zoom);
      }
    }
    draw();
  },
  // Hace falta para poder cortar el scroll de la pagina.
  { passive: false },
);

function move(target: Target, dx: number, dy: number): void {
  if (target.kind === "photo") {
    const ph = photos[target.index];
    if (!ph) return;
    ph.transform.offsetX += dx;
    ph.transform.offsetY += dy;
    return;
  }
  if (inset) {
    if (insetMode === "frame") {
      inset.offsetX += dx;
      inset.offsetY += dy;
      clampInsetOffset(inset);
      return;
    }
    // Dejar siempre un trozo dentro del lienzo para poder recuperarla.
    inset.cx = clamp(inset.cx + dx, 0, CANVAS_W);
    inset.cy = clamp(inset.cy + dy, 0, PHOTO_H);
  }
}

for (const evt of ["pointerup", "pointercancel"] as const) {
  previewEl.addEventListener(evt, (e) => {
    pointers.delete(e.pointerId);
    pinch = null;
    cropTool.up();
    if (pointers.size === 1) {
      // Al levantar un dedo, seguir arrastrando con el que queda en vez de
      // dar un salto la proxima vez que se mueva.
      const [p] = [...pointers.values()];
      if (p) {
        lastX = p.x;
        lastY = p.y;
      }
    } else if (pointers.size === 0) {
      dragTarget = null;
    }
  });
}

/* ---------- recorte ---------- */

/**
 * La herramienta de recorte (`comun/crop.ts`), con su boton sobre la previa.
 * Con dos fotos recorta la ultima que se haya tocado.
 */
const cropEl = document.getElementById("crop") as HTMLButtonElement;
const cropResetEl = document.getElementById("crop-reset") as HTMLButtonElement;
let cropSlot = 0;

function cropTarget(): CropTarget | null {
  const i = Math.min(cropSlot, photos.length - 1);
  const ph = photos[i];
  if (!ph) return null;
  const col = photoColumn(i, photos.length);
  return {
    image: ph.image,
    size: ph.size,
    area: { x: col.x, y: 0, w: col.w, h: PHOTO_H },
    flip: false,
    crop: ph.crop,
    setCrop: (crop) => {
      ph.crop = crop;
    },
  };
}

const cropTool = new CropTool(previewEl, cropTarget, () => draw());

function showCropButtons(): void {
  if (cropTool.active && photos.length === 0) cropTool.set(false);
  cropEl.disabled = photos.length === 0;
  cropEl.setAttribute("aria-pressed", String(cropTool.active));
  cropResetEl.hidden = !cropTool.active;
  cropResetEl.disabled = !cropTarget()?.crop;
}

cropEl.addEventListener("click", () => {
  cropTool.set(!cropTool.active);
  draw();
});

cropResetEl.addEventListener("click", () => {
  cropTarget()?.setCrop(null);
  draw();
});

// Intro o Escape terminan el recorte, salvo escribiendo en un campo.
document.addEventListener("keydown", (e) => {
  if (!cropTool.active || (e.key !== "Enter" && e.key !== "Escape")) return;
  const el = e.target as HTMLElement | null;
  if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) return;
  e.preventDefault();
  cropTool.set(false);
  draw();
});

/* ---------- mosca ---------- */

/** Los controles de la mosca y el color de su aro solo salen si hay imagen. */
function setInsetUI(visible: boolean): void {
  insetControlsEl.hidden = !visible;
  ringColorFieldEl.hidden = !visible;
}

async function useInsetFile(file: File, id = newId()): Promise<void> {
  if (!file.type.startsWith("image/")) {
    setStatus("Ese archivo no es una imagen.", "error");
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    inset = {
      image: img,
      size: { width: img.naturalWidth, height: img.naturalHeight },
      // Si ya habia mosca, respetar donde la habia dejado el usuario.
      cx: inset?.cx ?? INSET_DEFAULT_CX,
      cy: inset?.cy ?? INSET_DEFAULT_CY,
      radius: inset?.radius ?? INSET_DEFAULT_R,
      // La imagen es nueva, asi que su encuadre vuelve al punto de partida.
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    };
    insetFile = { id, file };
    insetSizeEl.value = String(inset.radius);
    insetZoomEl.value = "1";
    setInsetUI(true);
    fileInsetNameEl.textContent = `${file.name} · ${img.naturalWidth}×${img.naturalHeight}`;
    setStatus("Mosca añadida. Arrástrala en la vista previa para colocarla.");
    draw();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "No se pudo abrir la imagen.", "error");
  }
}

pickInsetEl.addEventListener("click", () => fileInsetEl.click());
fileInsetEl.addEventListener("change", () => {
  const file = fileInsetEl.files?.[0];
  if (file) void useInsetFile(file);
});

insetSizeEl.addEventListener("input", () => {
  if (!inset) return;
  inset.radius = Number(insetSizeEl.value);
  clampInsetOffset(inset);
  draw();
});

insetZoomEl.addEventListener("input", () => {
  if (!inset) return;
  inset.zoom = Number(insetZoomEl.value);
  clampInsetOffset(inset);
  draw();
});

for (const b of document.querySelectorAll<HTMLButtonElement>(".mode")) {
  b.addEventListener("click", () => {
    insetMode = b.dataset.mode === "frame" ? "frame" : "move";
    for (const o of document.querySelectorAll(".mode")) {
      o.classList.toggle("is-active", o === b);
    }
    // El cursor de la previa cambia de significado con el modo.
    previewEl.classList.toggle("frame-mode", insetMode === "frame");
  });
}

insetRemoveEl.addEventListener("click", () => {
  inset = null;
  insetFile = null;
  setInsetUI(false);
  fileInsetEl.value = "";
  fileInsetNameEl.textContent = "Sin mosca";
  insetZoomEl.value = "1";
  insetMode = "move";
  for (const o of document.querySelectorAll(".mode")) {
    o.classList.toggle("is-active", (o as HTMLElement).dataset.mode === "move");
  }
  previewEl.classList.remove("over-inset", "frame-mode");
  draw();
});

/* ---------- texto y colores ---------- */

textEl.addEventListener("input", draw);
for (const el of [baseEl, highEl, ringEl]) {
  el.addEventListener("input", () => {
    markSwatches();
    draw();
  });
}
verticalEl.addEventListener("change", draw);

/** Pinta los preestablecidos bajo cada selector y marca el que esta puesto. */
function buildSwatches(): void {
  for (const box of document.querySelectorAll<HTMLDivElement>(".swatches")) {
    const input = document.getElementById(box.dataset.target ?? "");
    if (!(input instanceof HTMLInputElement)) continue;
    for (const { name, hex } of SWATCHES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.style.background = hex;
      b.title = name;
      b.setAttribute("aria-label", name);
      b.dataset.hex = hex;
      b.addEventListener("click", () => {
        input.value = hex;
        // El evento es el que dispara el redibujado y el marcado.
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      box.append(b);
    }
  }
}

function markSwatches(): void {
  for (const box of document.querySelectorAll<HTMLDivElement>(".swatches")) {
    const input = document.getElementById(box.dataset.target ?? "");
    if (!(input instanceof HTMLInputElement)) continue;
    for (const b of box.querySelectorAll<HTMLButtonElement>(".swatch")) {
      b.classList.toggle("is-active", b.dataset.hex === input.value.toLowerCase());
    }
  }
}

/* ---------- generar y descargar ---------- */

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

// Al llegar el trozo de la fuente con un emoji, la previa se vuelve a pintar.
onEmojiLoad(() => draw());

function generate(): void {
  if (!overlay || !ruleGlow || !ruleCore) return;
  if (photos.length === 0) {
    setStatus("Añade una imagen antes de generar.", "error");
    return;
  }
  if (textEl.value.trim() === "") {
    setStatus("Escribe el titular antes de generar.", "error");
    return;
  }
  // Los emojis tienen que haber llegado antes de pintar la pieza.
  void loadEmoji(textEl.value).then(paint);
}

function paint(): void {
  if (!overlay || !ruleGlow || !ruleCore) return;
  render(resultCtx!, {
    photos,
    overlay,
    ruleGlow,
    ruleCore,
    ruleColor: currentColor(),
    logo: logos.get(currentVertical()) ?? null,
    logoSize: currentVertical() === "cabronazi" ? null : BADGE_SIZE,
    inset,
    text: textEl.value,
    colorBase: baseEl.value,
    colorHighlight: highEl.value,
    colorRing: ringEl.value,
  });
  outputEl.hidden = false;
  resultInfoEl.textContent = `PNG ${CANVAS_W} × ${CANVAS_H} px · sin pérdida`;
  setStatus("Imagen generada abajo.");
  outputEl.scrollIntoView({ behavior: "smooth", block: "start" });
  // La revision va aparte y no se espera: la imagen ya esta hecha.
  void review(textEl.value);
}

generateEl.addEventListener("click", generate);

/* ---------- revision del texto ---------- */

/** Ultimo texto revisado con exito, para no preguntar dos veces por lo mismo. */
let reviewed = "";
/** Cada revision anula el pintado de la anterior, que pudo tardar mas. */
let reviewToken = 0;
/** Texto propuesto por la ultima revision, el que aplica CORREGIR. */
let proposal = "";

function setReview(title: string, issues: Issue[] = []): void {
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

  // La propuesta solo sale si de verdad cambia algo respecto a lo escrito.
  proposal = issues.length > 0 ? applyFixes(textEl.value, issues) : "";
  const usable = proposal !== "" && proposal !== textEl.value;
  reviewFixEl.hidden = !usable;
  reviewProposalEl.textContent = usable ? proposal : "";
}

async function review(text: string): Promise<void> {
  if (text.trim() === reviewed) return;
  const token = ++reviewToken;
  setReview("Revisando el texto…");
  try {
    const issues = await check(text);
    if (token !== reviewToken) return;
    reviewed = text.trim();
    const n = issues.length;
    setReview(n === 0 ? "Sin erratas." : `${n} ${n === 1 ? "aviso" : "avisos"} en el texto`, issues);
  } catch {
    if (token !== reviewToken) return;
    // Que no se pueda revisar no es un problema del titular, que ya esta hecho.
    setReview("No se pudo revisar el texto.");
  }
}

/** Aplica la propuesta al titular y rehace la imagen, que si no queda vieja. */
fixEl.addEventListener("click", () => {
  if (proposal === "" || proposal === textEl.value) return;
  textEl.value = proposal;
  draw();
  generate();
});

downloadEl.addEventListener("click", () => {
  resultEl.toBlob((blob) => {
    if (!blob) {
      setStatus("No se pudo exportar el PNG.", "error");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cabronazi-noticia-${stamp()}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
});

/* ---------- historial ---------- */

/** Lo que se guarda de una noticia. Los archivos, por su `fileId`. */
interface WorkData {
  text: string;
  vertical: VerticalId;
  colorBase: string;
  colorHighlight: string;
  colorRing: string;
  /** `crop` no lo traen los trabajos de antes del recorte: la foto entera. */
  photos: { fileId: string; transform: Photo["transform"]; crop?: Crop | null }[];
  inset: {
    fileId: string;
    cx: number;
    cy: number;
    radius: number;
    zoom: number;
    offsetX: number;
    offsetY: number;
  } | null;
}

/** Deja la noticia en blanco, como recien abierta. */
function clearAll(): void {
  photos.length = 0;
  photoFiles.length = 0;
  fileEl.value = "";
  file2El.value = "";
  fileNameEl.textContent = "Ningún archivo seleccionado";
  file2NameEl.textContent = "Sin segunda imagen";
  setPhoto2UI(false);
  zoomEl.value = "1";
  zoom2El.value = "1";
  // El boton de quitar la mosca ya sabe dejar su interfaz como al principio.
  insetRemoveEl.click();
  textEl.value = "";
  verticalEl.value = VERTICALS[0].id;
  baseEl.value = COLOR_BASE;
  highEl.value = COLOR_HIGHLIGHT;
  ringEl.value = COLOR_HIGHLIGHT;
  markSwatches();
  outputEl.hidden = true;
  setStatus("Añade una imagen y un titular.");
  draw();
}

const historico = historial<WorkData>({
  tool: "news-maker",
  host: historyEl,
  heading: "Últimas noticias",
  freshLabel: "Nueva noticia",
  snapshot: () => ({
    data: {
      text: textEl.value,
      vertical: currentVertical(),
      colorBase: baseEl.value,
      colorHighlight: highEl.value,
      colorRing: ringEl.value,
      photos: photos.map((ph, i) => ({
        fileId: photoFiles[i]?.id ?? "",
        transform: { ...ph.transform },
        crop: ph.crop ? { ...ph.crop } : null,
      })),
      inset:
        inset && insetFile
          ? {
              fileId: insetFile.id,
              cx: inset.cx,
              cy: inset.cy,
              radius: inset.radius,
              zoom: inset.zoom,
              offsetX: inset.offsetX,
              offsetY: inset.offsetY,
            }
          : null,
    },
    files: [...photoFiles, ...(insetFile ? [insetFile] : [])],
    title: textEl.value.replace(/\*/g, "").replace(/\s+/g, " ").trim() || "Sin titular",
    // De la miniatura y no de la previa: la previa puede llevar encima el
    // marco del recorte.
    thumb: thumbnail(miniCanvasEl),
    empty: photos.length === 0 && !inset && textEl.value.trim() === "",
  }),
  restore: async (data, getFile) => {
    clearAll();
    // Primero las fotos y luego los encuadres: cargar la segunda reinicia el
    // de la primera, porque cambia el ancho de su hueco.
    const framed: { slot: number; transform: Photo["transform"]; crop: Crop | null }[] = [];
    for (const saved of data.photos) {
      const file = await getFile(saved.fileId);
      if (!file) continue;
      const slot = photos.length === 0 ? 0 : 1;
      await useFile(file, slot, saved.fileId);
      framed.push({ slot, transform: saved.transform, crop: saved.crop ?? null });
    }
    for (const { slot, transform, crop } of framed) {
      const ph = photos[slot];
      if (ph) {
        ph.transform = { ...transform };
        ph.crop = crop ? { ...crop } : null;
      }
    }
    zoomEl.value = String(photos[0]?.transform.zoom ?? 1);
    zoom2El.value = String(photos[1]?.transform.zoom ?? 1);
    if (data.inset) {
      const file = await getFile(data.inset.fileId);
      if (file) {
        await useInsetFile(file, data.inset.fileId);
        if (inset) {
          const { fileId: _, ...pos } = data.inset;
          Object.assign(inset, pos);
          insetSizeEl.value = String(Math.round(inset.radius));
          insetZoomEl.value = String(inset.zoom);
        }
      }
    }
    textEl.value = data.text;
    verticalEl.value = data.vertical;
    baseEl.value = data.colorBase;
    highEl.value = data.colorHighlight;
    ringEl.value = data.colorRing;
    markSwatches();
    setStatus("");
    draw();
  },
  reset: clearAll,
  describe: (data) => VERTICALS.find((v) => v.id === data.vertical)?.label ?? "",
  onError: (message) => setStatus(message, "error"),
});

/* ---------- arranque ---------- */

async function boot(): Promise<void> {
  buildSwatches();
  markSwatches();
  const [ov, glow, core, ...cargados] = await Promise.all([
    loadImage(overlayUrl),
    loadImage(ruleGlowUrl),
    loadImage(ruleCoreUrl),
    ...Object.entries(LOGO_URLS).map(async ([id, url]) => {
      logos.set(id as VerticalId, await loadImage(url));
    }),
  ]);
  overlay = ov as HTMLImageElement;
  ruleGlow = glow as HTMLImageElement;
  ruleCore = core as HTMLImageElement;
  void cargados;
  // Sin esperar a la fuente, el primer render saldria con la tipografia de respaldo.
  try {
    await document.fonts.load(`${FONT_WEIGHT} 64px "${FONT_FAMILY}"`);
    await document.fonts.ready;
  } catch {
    setStatus("No se pudo cargar Poppins; se usará una fuente de respaldo.", "error");
  }
  draw();
  await historico.start();
}

void boot();
