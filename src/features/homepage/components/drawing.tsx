import styles from "./drawing.module.css";

// The homepage's drawings: ink lines in the text colour, and colour only on the tiles.
export const glazes = { tomato: "#e9532f", mustard: "#f3b72f", bottle: "#1c7a63", sky: "#8db8ee" };
export type Glaze = keyof typeof glazes;

// On a tile of 10 by 10.
const motifs = {
  petal: "M0 0A10 10 0 0 1 10 10A10 10 0 0 1 0 0Z",
  bend: "M3 0H7A7 7 0 0 1 0 7V3A3 3 0 0 0 3 0ZM10 3V7A3 3 0 0 0 7 10H3A7 7 0 0 1 10 3Z",
  quarter: "M0 0H10A10 10 0 0 1 0 10Z",
};
export type Pattern = { motif: keyof typeof motifs; glaze: Glaze; turn?: number };

// One tile with its corner at 0,0. Without a pattern it is a plain one.
export function Tile({ size, pattern }: { size: number; pattern?: Pattern }) {
  const inset = size * 0.1;
  return (
    <>
      <rect width={size} height={size} rx={size * 0.07} fill="var(--background)" stroke="currentColor" strokeWidth="1.5" />
      {pattern && (
        <path
          d={motifs[pattern.motif]}
          stroke="none"
          fill={glazes[pattern.glaze]}
          transform={`translate(${inset} ${inset}) scale(${(size * 0.8) / 10}) rotate(${(pattern.turn ?? 0) * 90} 5 5)`}
        />
      )}
    </>
  );
}

// Lies with its paws at y 0, from x 0 to 120. The tail hangs below.
export function Cat() {
  return (
    <g fill="currentColor">
      <path className={styles.tail} d="M106 -8C128 -6 128 22 119 34C113 42 115 50 124 52" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
      <path d="M5 0C-2 -34 24 -48 58 -48C94 -48 118 -32 114 0Z" />
      <path d="M5 -48C5 -60 6 -70 9 -79C10 -81 12 -81 13 -80L24 -68C28 -69 33 -69 37 -68L48 -80C49 -81 51 -81 52 -79C55 -70 56 -60 56 -48C56 -34 45 -26 30.500 -26C16 -26 5 -34 5 -48Z" />
      <g fill="none" stroke="var(--background)" strokeWidth="2.200" strokeLinecap="round">
        <path d="M15 -49C17 -46 22 -46 24 -49M37 -49C39 -46 44 -46 46 -49" />
        <path d="M28.500 -41.500L30.500 -39.500L32.500 -41.500" />
      </g>
    </g>
  );
}
