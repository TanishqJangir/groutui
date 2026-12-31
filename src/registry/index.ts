import {
  backgroundGroupDescriptions,
  categoryDescriptions,
  landingPageGroupDescriptions,
  sectionGroupDescriptions,
  type Category,
} from "./categories";
import { unfoldingRing } from "./metadata/section/hero/unfolding-ring";
import { photoRing } from "./metadata/section/hero/photo-ring";
import { ropeGallery } from "./metadata/section/hero/rope-gallery";
import { pageWheelHero } from "./metadata/section/hero/page-wheel-hero";
import { processLineAbout } from "./metadata/section/process/process-line-about";
import { elasticFooter } from "./metadata/section/footer/elastic-footer";
import { hillsideFooter } from "./metadata/section/footer/hillside-footer";
import { poolFooter } from "./metadata/section/footer/pool-footer";
import { asciiBanner } from "./metadata/component/banners/ascii-banner";
import { asciiCard } from "./metadata/component/cards/ascii-card";
import { asciiClouds } from "./metadata/component/banners/ascii-clouds";
import { asciiSky } from "./metadata/background/ascii/ascii-sky";
import { blossomPond } from "./metadata/background/pixel-art/blossom-pond";
import { pixelValley } from "./metadata/background/pixel-art/pixel-valley";
import { seaTrain } from "./metadata/background/pixel-art/sea-train";
import { looseThread } from "./metadata/background/painted/loose-thread";
import { washDay } from "./metadata/background/painted/wash-day";
import { paperBlush } from "./metadata/background/paper/paper-blush";
import { ghostMeadow } from "./metadata/background/painted/ghost-meadow";
import { saturn } from "./metadata/background/particles/saturn";
import { ringFlyby } from "./metadata/background/particles/ring-flyby";
import { solarSystem } from "./metadata/background/particles/solar-system";
import { planetParade } from "./metadata/background/particles/planet-parade";
import { treeOfLight } from "./metadata/background/particles/tree-of-light";
import { emberLotus } from "./metadata/background/particles/ember-lotus";
import { saturnRings } from "./metadata/background/particles/saturn-rings";
import { saturnEdge } from "./metadata/background/particles/saturn-edge";
import { successPath } from "./metadata/background/particles/success-path";
import { starFalls } from "./metadata/background/particles/star-falls";
import { blackHole } from "./metadata/background/particles/black-hole";
import { glassFolds } from "./metadata/background/liquid/glass-folds";
import { glassWisps } from "./metadata/background/liquid/glass-wisps";
import { glassLoop } from "./metadata/background/liquid/glass-loop";
import { flutedGlass } from "./metadata/background/liquid/fluted-glass";
import { glassBlocks } from "./metadata/background/liquid/glass-blocks";
import { glassRings } from "./metadata/background/liquid/glass-rings";
import { chromeRibbons } from "./metadata/background/liquid/chrome-ribbons";
import { ferrofluid } from "./metadata/background/liquid/ferrofluid";
import { glassDrops } from "./metadata/background/liquid/glass-drops";
import { inkFlow } from "./metadata/background/liquid/ink-flow";
import { gradientDrift } from "./metadata/background/gradients/gradient-drift";
import { pearlRibbon } from "./metadata/background/gradients/pearl-ribbon";
import { stillWater } from "./metadata/background/water/still-water";
import { underTheGinkgo } from "./metadata/background/water/under-the-ginkgo";
import { deepCurrent } from "./metadata/background/water/deep-current";
import { jellyfish } from "./metadata/background/water/jellyfish";
import { nightFlight } from "./metadata/background/city/night-flight";
import { turningTiles } from "./metadata/background/patterns/turning-tiles";
import { foldingFans } from "./metadata/background/patterns/folding-fans";
import { combedMarble } from "./metadata/background/patterns/combed-marble";
import { longShadows } from "./metadata/background/city/long-shadows";
import { grassSwing } from "./metadata/background/nature/grass-swing";
import { wingedTree } from "./metadata/background/nature/winged-tree";
import { snowDay } from "./metadata/background/nature/snow-day";
import { duneDusk } from "./metadata/background/nature/dune-dusk";
import { dawnMeadow } from "./metadata/background/nature/dawn-meadow";
import { flockHome } from "./metadata/background/nature/flock-home";
import { islandUniverse } from "./metadata/background/space/island-universe";
import { longShot } from "./metadata/background/space/long-shot";
import { alienShip } from "./metadata/background/space/alien-ship";
import { tMinus } from "./metadata/background/space/t-minus";
import { earthrise } from "./metadata/background/space/earthrise";
import { diamondRing } from "./metadata/background/space/diamond-ring";
import { longExposure } from "./metadata/background/space/long-exposure";
import { marsPlain } from "./metadata/background/space/mars-plain";
import { autumnSun } from "./metadata/background/painted/autumn-sun";
import { halfUnder } from "./metadata/background/painted/half-under";
import { blueCurls } from "./metadata/background/painted/blue-curls";
import { hilltopSunset } from "./metadata/background/painted/hilltop-sunset";
import { redFringe } from "./metadata/background/painted/red-fringe";
import { asciiFlowTrail } from "./metadata/component/effects/ascii-flow-trail";
import { misprint } from "./metadata/component/effects/misprint";
import { projectShowcase } from "./metadata/component/sections/project-showcase";
import { cardOrbit } from "./metadata/component/elements/card-orbit";
import { stretchableIdCard } from "./metadata/component/cards/stretchable-id-card";
import { projectStack } from "./metadata/component/sections/project-stack";
import { pricingCards } from "./metadata/component/cards/pricing-cards";
import { globeOrb } from "./metadata/component/elements/globe-orb";
import { petals } from "./metadata/component/elements/petals";
import { snowfall } from "./metadata/component/elements/snowfall";
import { clutch } from "./metadata/component/cards/clutch";
import { pixelWeather } from "./metadata/component/cards/pixel-weather";
import { tileChart } from "./metadata/component/charts/tile-chart";
import { foldChart } from "./metadata/component/charts/fold-chart";
import { mirrorHills } from "./metadata/component/charts/mirror-hills";
import { barChart } from "./metadata/component/charts/bar-chart";
import { lineChart } from "./metadata/component/charts/line-chart";
import { areaChart } from "./metadata/component/charts/area-chart";
import { pointChart } from "./metadata/component/charts/point-chart";
import { donutChart } from "./metadata/component/charts/donut-chart";
import { pieChart } from "./metadata/component/charts/pie-chart";
import { rankChart } from "./metadata/component/charts/rank-chart";
import { arcWave } from "./metadata/component/3d/arc-wave";
import { reelSlider } from "./metadata/component/3d/reel-slider";
import { ringIntro } from "./metadata/component/3d/ring-intro";
import { dealWheel } from "./metadata/component/3d/deal-wheel";
import { pageWheel } from "./metadata/component/3d/page-wheel";
import { pictureFloor } from "./metadata/component/3d/picture-floor";
import { hanabi } from "./metadata/landing-page/immersive/hanabi";
import { nanairo } from "./metadata/landing-page/immersive/nanairo";
import type { ComponentDoc } from "./types";

export { categories, categoryDescriptions, type Category } from "./categories";
export type { ComponentDoc, Prop } from "./types";

// The components. The library, search, the homepage and the preview route read
// from this list. Its order is the order of previous/next and of the tiles.
// To add one: its metadata file at metadata/<library>/<category>/<slug>.ts, a line
// here, a line in lazy-ui.ts, and its demo in previews.tsx. Its tile shows a recording of that demo;
// framing.ts can bring it closer. Then run scripts/previews.mjs to record it.
export const registry: ComponentDoc[] = [
  asciiBanner,
  asciiClouds,
  asciiFlowTrail,
  misprint,
  asciiCard,
  globeOrb,
  petals,
  snowfall,
  clutch,
  pixelWeather,
  cardOrbit,
  stretchableIdCard,
  projectStack,
  pricingCards,
  tileChart,
  foldChart,
  mirrorHills,
  barChart,
  lineChart,
  areaChart,
  pointChart,
  donutChart,
  pieChart,
  rankChart,
  arcWave,
  reelSlider,
  ringIntro,
  dealWheel,
  pageWheel,
  pictureFloor,
  projectShowcase,
];

// Backgrounds, shown under /background in the same order.
export const backgrounds: ComponentDoc[] = [seaTrain, blossomPond, pixelValley, asciiSky, looseThread, washDay, combedMarble, foldingFans, turningTiles, paperBlush, ghostMeadow, saturn, ringFlyby, solarSystem, planetParade, treeOfLight, emberLotus, saturnRings, saturnEdge, successPath, starFalls, blackHole, glassFolds, glassWisps, glassLoop, flutedGlass, glassRings, chromeRibbons, glassBlocks, ferrofluid, glassDrops, inkFlow, gradientDrift, pearlRibbon, underTheGinkgo, stillWater, deepCurrent, jellyfish, longShadows, nightFlight, grassSwing, wingedTree, snowDay, duneDusk, flockHome, dawnMeadow, longExposure, islandUniverse, longShot, alienShip, earthrise, tMinus, diamondRing, marsPlain, autumnSun, halfUnder, redFringe, blueCurls, hilltopSunset];

// Whole page sections, shown under /section in the same order.
export const sections: ComponentDoc[] = [unfoldingRing, photoRing, ropeGallery, pageWheelHero, processLineAbout, hillsideFooter, poolFooter, elasticFooter];

// Full landing pages, shown under /landing-page in the same order.
export const landingPages: ComponentDoc[] = [hanabi, nanairo];

export const allDocs = [...registry, ...backgrounds, ...sections, ...landingPages];

export const getComponentDoc = (href: string) => allDocs.find((doc) => componentHref(doc) === href);

export const componentsIn = (category: Category) =>
  registry.filter((doc) => doc.category === category);

// A doc's identity everywhere: its demo, framing and preview are all found by it.
// A slug alone is only unique within its category.
export const componentHref = (doc: ComponentDoc) => `${groupOf(doc).href}/${doc.slug}`;

// The components, backgrounds, sections and landing pages share one library UI; this is what differs.
export type LibraryKind = "component" | "background" | "section" | "landing page";

export const libraryOf = (pathname: string): LibraryKind =>
  pathname.startsWith("/landing-page")
    ? "landing page"
    : pathname.startsWith("/section")
      ? "section"
      : pathname.startsWith("/background")
        ? "background"
        : "component";

export type LibraryGroup = {
  name: string;
  slug: string;
  description: string;
  href: string;
  items: ComponentDoc[];
};

function buildLibrary(
  href: string,
  title: string,
  items: ComponentDoc[],
  descriptions: Record<string, string>,
) {
  const groups: LibraryGroup[] = Object.entries(descriptions)
    .map(([name, description]) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      return {
        name,
        slug,
        description,
        href: `${href}/${slug}`,
        items: items.filter((doc) => doc.category === name),
      };
    })
    // A category gets its pages and links with its first component.
    .filter((group) => group.items.length > 0);
  return { href, title, items, groups };
}

const libraries = {
  component: buildLibrary("/component", "Components", registry, categoryDescriptions),
  background: buildLibrary("/background", "Backgrounds", backgrounds, backgroundGroupDescriptions),
  section: buildLibrary("/section", "Sections", sections, sectionGroupDescriptions),
  "landing page": buildLibrary("/landing-page", "Landing pages", landingPages, landingPageGroupDescriptions),
};

export const library = (kind: LibraryKind) => libraries[kind];

export const allGroups = Object.values(libraries).flatMap((lib) => lib.groups);

export const groupOf = (doc: ComponentDoc) =>
  allGroups.find((group) => group.items.includes(doc))!;
