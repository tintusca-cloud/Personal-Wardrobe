// Fitting engine for Model View: adapts each garment to the selected model's body using the anchor points in anchors.ts.
// Everything is computed locally. A garment is scaled (width and length separately), positioned by category and,
// for tops and outerwear, gently tapered towards the hem. Manual adjustments are stored as small offsets (Fit).
import { ANCHORS, PHOTO_H, PHOTO_W } from './anchors';
import { modelId } from './models';

export const CW = 1000, CH = 1250;
const S = CH / PHOTO_H, OFF = (CW - PHOTO_W * S) / 2;
/** Where the model photo sits on the board (contained in the 1000×1250 canvas). */
export const PHOTO_BOX = { x: OFF, y: 0, w: PHOTO_W * S, h: CH };

export interface Fit { dx: number; dy: number; w: number; l: number; rot: number; z?: number }
export const NO_FIT: Fit = { dx: 0, dy: 0, w: 1, l: 1, rot: 0 };
export interface Placed { x: number; y: number; sx: number; sy: number; rot: number; z: number; f1: number }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const bodyOf = (id: string) => {
  const a = ANCHORS[modelId(id)]; const X = (v: number) => OFF + v * S, Y = (v: number) => v * S; const BH = (a.bottom - a.top) * S;
  const headH = (a.chin - a.top) * S;
  return {
    BH, headH, cx: X(a.cx), top: Y(a.top), chin: Y(a.chin), bottom: Y(a.bottom),
    neckY: Y(a.shY) - 0.025 * BH, shY: Y(a.shY), shSpan: (a.shR - a.shL) * S, aY: Y(a.aY),
    waistY: Y(a.waistY), waistSpan: (a.waistR - a.waistL) * S, hipY: Y(a.hipY), hipSpan: (a.hipR - a.hipL) * S, hipR: X(a.hipR), shR: X(a.shR), crotchY: Y(a.crotchY),
    wristY: Y(a.wristY), wristR: X(a.wristR), kneeY: Y(a.kneeY), ankleY: Y(a.ankleY), footSpan: (a.footR - a.footL) * S, footMid: X((a.footL + a.footR) / 2),
  };
};

export const Z = { under: 0, shoes: 1, bottom: 2, dress: 3, top: 4, outer: 6, acc: 7, bags: 8 } as const;

/** Automatic fit of a garment (natural size g = its size on the board at scale 1) for a model. */
export function autoFit(model: string, root: string, sub: string, g: { w: number; h: number }): Placed {
  const B = bodyOf(model); const has = (s: string) => sub.includes(s);
  const aspect = g.w / g.h;
  // Place a garment: box (target width/length), anchored by its top, bottom or middle. Length decides the scale; width adapts partly.
  const body = (cx: number, wT: number, lT: number, anchor: { top?: number; bottom?: number }, f1 = 1, z = 0): Placed => {
    const sy = lT / g.h; const sxu = wT / g.w; const sx = sy * clamp(Math.pow(sxu / sy, 0.6), 0.78, 1.28);
    const h = g.h * sy; const y = anchor.top !== undefined ? anchor.top + h / 2 : anchor.bottom! - h / 2;
    return { x: cx, y, sx, sy, rot: 0, z, f1 };
  };
  // Small items keep their proportions (uniform scale), limited by a target width and height.
  const item = (cx: number, wT: number, hT: number, anchor: { top?: number; bottom?: number; mid?: number }, z: number): Placed => {
    const s = Math.min(wT / g.w, hT / g.h); const h = g.h * s;
    const y = anchor.top !== undefined ? anchor.top + h / 2 : anchor.bottom !== undefined ? anchor.bottom - h / 2 : anchor.mid!;
    return { x: cx, y, sx: s, sy: s, rot: 0, z, f1: 1 };
  };
  const top = B.neckY - 0.012 * B.BH;
  switch (root) {
    case 'cat_bottoms': {
      const t = B.waistY - 0.03 * B.BH; const skirt = has('skirt'), shorts = has('short'), legg = has('legging');
      const end = skirt ? B.kneeY + 0.02 * B.BH : shorts ? B.crotchY + 0.12 * B.BH : B.ankleY + 0.04 * B.BH;
      return body(B.cx, B.hipSpan * (skirt ? 1.45 : legg ? 1.12 : 1.25), end - t, { top: t }, 1, Z.bottom);
    }
    case 'cat_dresses_and_jumpsuits': {
      const end = has('jumpsuit') ? B.ankleY + 0.03 * B.BH : has('playsuit') ? B.crotchY + 0.12 * B.BH : B.kneeY + 0.05 * B.BH;
      return body(B.cx, B.hipSpan * 1.5, end - top, { top }, 1, Z.dress);
    }
    case 'cat_outerwear': {
      const long = has('coat') || has('trench'); const vest = has('vest');
      const end = long ? B.kneeY : B.hipY + (vest ? 0.02 : 0.08) * B.BH; const wT = B.shSpan * (vest ? 1.25 : long ? 1.8 : 1.7);
      return body(B.cx, wT, end - top, { top }, clamp((B.hipSpan * 1.5) / wT, 0.86, 1), Z.outer);
    }
    case 'cat_shoes': {
      const pair = aspect > 1.9; const wT = pair ? B.footSpan + 0.1 * B.BH : 0.12 * B.BH;
      return item(pair ? B.footMid : B.footMid + B.footSpan / 2, wT, 0.13 * B.BH, { bottom: B.bottom + 0.004 * B.BH }, Z.shoes);
    }
    case 'cat_bags': {
      const shoulder = has('shoulder') || has('crossbody') || has('tote');
      return shoulder ? item(B.shR + 0.012 * B.BH, 0.2 * B.BH, 0.2 * B.BH, { mid: B.hipY - 0.02 * B.BH }, Z.bags)
        : item(B.wristR + 0.02 * B.BH, 0.19 * B.BH, 0.2 * B.BH, { top: B.wristY - 0.01 * B.BH }, Z.bags);
    }
    case 'cat_accessories': {
      if (has('belt')) return item(B.cx, B.waistSpan * 1.2, 0.05 * B.BH, { mid: B.waistY }, Z.acc);
      if (has('scarf') || has('scarves')) return item(B.cx, B.shSpan * 0.8, 0.14 * B.BH, { mid: B.neckY + 0.03 * B.BH }, Z.acc);
      if (has('hat')) return item(B.cx, B.headH * 0.95, B.headH * 0.7, { bottom: B.top + 0.4 * B.headH }, Z.acc);
      if (has('sunglass')) return item(B.cx, B.headH * 0.62, B.headH * 0.25, { mid: B.top + 0.66 * B.headH }, Z.acc);
      return item(B.cx, B.shSpan * 0.42, 0.1 * B.BH, { mid: B.neckY + 0.05 * B.BH }, Z.acc);
    }
    case 'cat_undergarments': {
      if (has('sock')) return item(B.cx, B.footSpan + 0.1 * B.BH, 0.1 * B.BH, { mid: B.ankleY }, Z.under);
      if (has('bra')) return item(B.cx, B.shSpan * 0.55, 0.08 * B.BH, { mid: B.aY - 0.03 * B.BH }, Z.under);
      return item(B.cx, B.hipSpan * 0.95, 0.12 * B.BH, { mid: B.hipY }, Z.under);
    }
    default: { // upper body (and anything unknown)
      const k = has('tank') ? 1.05 : has('t_shirt') ? 1.5 : 1.65; const hood = has('hoodie') || has('sweatshirt');
      const wT = B.shSpan * k * (hood ? 1.05 : 1);
      return body(B.cx, wT, B.hipY + 0.02 * B.BH - top, { top }, clamp((B.hipSpan * 1.3) / wT, 0.86, 1), Z.top);
    }
  }
}

/** Auto fit plus the user's manual adjustments. */
export function applyFit(p: Placed, f: Fit): Placed {
  return { ...p, x: p.x + f.dx, y: p.y + f.dy, sx: p.sx * f.w, sy: p.sy * f.l, rot: f.rot, z: f.z ?? p.z };
}
export const sameFit = (a: Fit, b: Fit) => a.dx === b.dx && a.dy === b.dy && a.w === b.w && a.l === b.l && a.rot === b.rot && a.z === b.z;

/** Draws an image into a rectangle, narrowing it gradually towards the bottom (f1 = relative width at the hem). */
export function drawWarped(g: CanvasRenderingContext2D, img: CanvasImageSource, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, f1: number) {
  if (f1 >= 0.995) { g.drawImage(img, dx, dy, dw, dh); return; }
  const N = 32;
  for (let i = 0; i < N; i++) {
    const f = 1 + (f1 - 1) * ((i + 0.5) / N); const w = dw * f;
    g.drawImage(img, 0, (i * sh) / N, sw, sh / N, dx + (dw - w) / 2, dy + (i * dh) / N, w, dh / N + 0.8);
  }
}
