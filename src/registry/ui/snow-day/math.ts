export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Frame-rate independent smoothing factor. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Height of a melting ball as a share of its radius: it ends low enough to be hidden by its own heap. */
export const squashY = (squash: number) => 1 - 0.6 * squash;

/** mulberry32: small seedable generator, so a run can be replayed. */
export function createRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
