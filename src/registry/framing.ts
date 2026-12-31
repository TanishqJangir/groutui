// How a component sits in its gallery card. Only for those the plain view does not flatter.
export type Framing = {
  // Width of the page the component is laid out on, in pixels.
  page?: number;
  // Closer into the page, for components that are small on it.
  zoom?: number;
  // Moves the view off centre, in page pixels. Only as far as `zoom` leaves room.
  x?: number;
  y?: number;
  // How far down the page to start.
  scroll?: number;
  // Moves a cursor over it, for components that only answer to one.
  stroke?: boolean;
};

// By the component's URL.
const framing: Record<string, Framing> = {
  "/component/banners/ascii-banner": { zoom: 1.12 },
  "/component/cards/ascii-card": { zoom: 1.5 },
  "/component/effects/ascii-flow-trail": { stroke: true },
  "/component/effects/misprint": { zoom: 1.15, stroke: true },
  "/component/banners/ascii-clouds": { page: 640 },
  "/background/pixel-art/sea-train": { page: 1280 },
  "/background/pixel-art/blossom-pond": { page: 1280 },
  "/background/pixel-art/pixel-valley": { page: 1280 },
  "/background/ascii/ascii-sky": { page: 1280 },
  "/background/painted/loose-thread": { page: 1280 },
  "/background/painted/wash-day": { page: 1280 },
  "/background/patterns/turning-tiles": { page: 1280 },
  "/background/patterns/folding-fans": { page: 1280 },
  "/background/patterns/combed-marble": { page: 1280 },
  "/background/city/long-shadows": { page: 1280 },
  "/background/paper/paper-blush": { page: 1280 },
  "/background/painted/ghost-meadow": { page: 1280 },
  "/background/particles/saturn": { page: 1280 },
  "/background/particles/ring-flyby": { page: 1280 },
  "/background/particles/solar-system": { page: 1280 },
  "/background/particles/planet-parade": { page: 1280 },
  "/background/particles/tree-of-light": { page: 1280 },
  "/background/particles/ember-lotus": { page: 1280 },
  "/background/particles/saturn-rings": { page: 1280 },
  "/background/particles/saturn-edge": { page: 1280 },
  "/background/particles/success-path": { page: 1280 },
  "/background/particles/star-falls": { page: 1280 },
  "/background/particles/black-hole": { page: 1280 },
  "/background/liquid/glass-folds": { page: 1280 },
  "/background/liquid/glass-wisps": { page: 1280 },
  "/background/liquid/glass-loop": { page: 1280 },
  "/background/liquid/fluted-glass": { page: 1280 },
  "/background/liquid/glass-rings": { page: 1280 },
  "/background/liquid/chrome-ribbons": { page: 1280 },
  "/background/liquid/glass-blocks": { page: 1280 },
  "/background/liquid/ferrofluid": { page: 1280 },
  "/background/liquid/glass-drops": { page: 1280 },
  "/background/liquid/ink-flow": { page: 1280 },
  "/background/gradients/gradient-drift": { page: 1280 },
  "/background/gradients/pearl-ribbon": { page: 1280 },
  "/background/water/under-the-ginkgo": { page: 1280 },
  "/background/water/still-water": { page: 1280 },
  "/background/water/deep-current": { page: 1280 },
  "/background/water/jellyfish": { page: 1280 },
  "/background/city/night-flight": { page: 1280 },
  "/background/painted/autumn-sun": { page: 1280 },
  "/background/painted/half-under": { page: 1280 },
  "/background/painted/blue-curls": { page: 1280 },
  "/background/painted/hilltop-sunset": { page: 1280 },
  "/background/painted/red-fringe": { page: 1280 },
  "/background/nature/grass-swing": { page: 1280 },
  "/background/nature/winged-tree": { page: 1280 },
  "/background/nature/snow-day": { page: 1280 },
  "/background/nature/dune-dusk": { page: 1280 },
  "/background/nature/dawn-meadow": { page: 1280 },
  "/background/nature/flock-home": { page: 1280 },
  "/background/space/long-exposure": { page: 1280 },
  "/background/space/island-universe": { page: 1280 },
  "/background/space/long-shot": { page: 1280 },
  "/background/space/alien-ship": { page: 1280 },
  "/background/space/t-minus": { page: 1280 },
  "/background/space/earthrise": { page: 1280 },
  "/background/space/diamond-ring": { page: 1280 },
  "/background/space/mars-plain": { page: 1280 },
  "/component/cards/clutch": { zoom: 1.15, x: 60 },
  "/component/elements/globe-orb": { zoom: 5.5 },
  "/component/elements/petals": { page: 480 },
  "/component/elements/snowfall": { page: 480 },
  "/component/elements/card-orbit": { zoom: 3 },
  "/component/cards/stretchable-id-card": { zoom: 1.25, y: 60 },
  "/component/cards/pricing-cards": { page: 1040 },
  "/component/charts/tile-chart": { page: 1080 },
  "/component/charts/fold-chart": { page: 1120 },
  "/component/charts/mirror-hills": { page: 1000 },
  "/component/charts/bar-chart": { page: 960 },
  "/component/charts/line-chart": { page: 960 },
  "/component/charts/area-chart": { page: 960 },
  "/component/charts/point-chart": { page: 960 },
  "/component/charts/donut-chart": { page: 800 },
  "/component/charts/pie-chart": { page: 960 },
  "/component/charts/rank-chart": { page: 960 },
  "/component/sections/project-stack": { page: 768 },
  "/component/sections/project-showcase": { page: 640 },
  "/section/hero/photo-ring": { page: 1280 },
  "/section/hero/rope-gallery": { page: 1280 },
  "/section/hero/page-wheel-hero": { page: 1280 },
  "/section/process/process-line-about": { page: 1440, scroll: 900 },
  "/section/footer/hillside-footer": { page: 1280 },
  "/component/3d/ring-intro": { page: 1440 },
  "/component/3d/deal-wheel": { page: 1440 },
  "/component/3d/picture-floor": { page: 1200, stroke: true },
  "/landing-page/immersive/hanabi": { page: 1440 },
  "/landing-page/immersive/nanairo": { page: 1440 },
};

// Cards are 16:10.
export function framingOf(href: string) {
  const { page = 960, zoom = 1, x = 0, y = 0, scroll = 0, stroke = false } = framing[href] ?? {};
  return { width: page, height: page * 0.625, zoom, x, y, scroll, stroke };
}
