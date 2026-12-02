/**
 * Los emojis de las cuatro herramientas: Noto Color Emoji, la de Google.
 *
 * Un `fillText` pinta los emojis con la fuente del equipo, y en Windows salen
 * planos y en blanco y negro. Con Noto en la pila de cada letra, justo detras
 * de la principal, salen a color e iguales en cualquier equipo. Es libre (OFL).
 *
 * Google la sirve partida en trozos y el navegador baja solo el de los emojis
 * que se usan. El lienzo no espera a nadie: cuando aparece un emoji sin su
 * trozo se pide, y al llegar se avisa para volver a pintar. Antes de exportar
 * se espera, para que la pieza no salga con el emoji del equipo.
 */

export const EMOJI_FAMILY = "Noto Color Emoji";

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const listeners = new Set<() => void>();

export function hasEmoji(text: string): boolean {
  return EMOJI_RE.test(text);
}

/** Avisa cuando llega un trozo de la fuente, para volver a pintar. */
export function onEmojiLoad(callback: () => void): void {
  listeners.add(callback);
}

/** Trae el trozo de la fuente con los emojis de `text`, si falta. */
export async function loadEmoji(text: string): Promise<void> {
  if (!hasEmoji(text)) return;
  const font = `64px "${EMOJI_FAMILY}"`;
  if (document.fonts.check(font, text)) return;
  try {
    await document.fonts.load(font, text);
  } catch {
    // Sin conexion salen los del equipo: no es motivo para romper nada.
    return;
  }
  for (const cb of listeners) cb();
}

/**
 * Como `ctx.strokeText`, sin trazo en los emojis: son un dibujo a color, y el
 * trazo los taparia con un borde del color del texto.
 */
export function strokeTextEmoji(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  if (!hasEmoji(text)) {
    ctx.strokeText(text, x, y);
    return;
  }
  const align = ctx.textAlign;
  let cx = x;
  if (align !== "left" && align !== "start") {
    const w = ctx.measureText(text).width;
    cx = align === "center" ? x - w / 2 : x - w;
  }
  ctx.textAlign = "left";
  // Los tramos de letra se trazan enteros, para que conserven el kerning.
  let run = "";
  const flush = () => {
    if (!run) return;
    ctx.strokeText(run, cx, y);
    cx += ctx.measureText(run).width;
    run = "";
  };
  for (const { segment } of segmenter.segment(text)) {
    if (EMOJI_RE.test(segment)) {
      flush();
      cx += ctx.measureText(segment).width;
    } else {
      run += segment;
    }
  }
  flush();
  ctx.textAlign = align;
}
