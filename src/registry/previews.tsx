import type { ReactNode } from "react";
import { cacheLife } from "next/cache";
import {
  UnfoldingRing,
  PhotoRing,
  RopeGallery,
  ProcessLineAbout,
  HillsideFooter,
  PoolFooter,
  ElasticFooter,
  LooseThread,
  PaperBlush,
  WashDay,
  LongShadows,
  TurningTiles,
  FoldingFans,
  CombedMarble,
  LongExposure,
  IslandUniverse,
  LongShot,
  AlienShip,
  TMinus,
  Earthrise,
  DiamondRing,
  Ghosted,
  Saturn,
  RingFlyby,
  PlanetParade,
  SolarSystem,
  TreeOfLight,
  EmberLotus,
  SaturnRings,
  SaturnEdge,
  SuccessPath,
  StarFalls,
  BlackHole,
  NightFlight,
  GrassSwing,
  WingedTree,
  SnowDay,
  DuneDusk,
  DawnMeadow,
  FlockHome,
  MarsPlain,
  AutumnSun,
  HalfUnder,
  BlueCurls,
  HilltopSunset,
  RedFringe,
  GlassFolds,
  GlassWisps,
  GlassLoop,
  FlutedGlass,
  GlassRings,
  ChromeRibbons,
  GlassBlocks,
  Ferrofluid,
  StillWater,
  UnderTheGinkgo,
  DeepCurrent,
  Jellyfish,
  PixelWeather,
  GlassDrops,
  InkFlow,
  GradientDrift,
  PearlRibbon,
  PixelValley,
  AsciiBanner,
  AsciiCard,
  AsciiClouds,
  BlossomPond,
  SeaTrain,
  AsciiFlowTrail,
  PictureFloor,
  Misprint,
  CardOrbit,
  StretchableIdCard,
  ProjectShowcase,
  ProjectStack,
  GlobeOrb,
  Clutch,
  TileChartDemo,
  FoldChartDemo,
  MirrorHillsDemo,
  BarChart,
  LineChart,
  AreaChart,
  PointChart,
  DonutChart,
  PieChart,
  RankChart,
  ArcWave,
  ReelSlider,
  RingIntro,
  DealWheel,
  PageWheelDemo,
  PageWheelHeroDemo,
  Hanabi,
  Nanairo,
  AsciiSky,
  PetalsDemo,
  SnowfallDemo,
} from "./lazy-ui";
import {
  AlbumSite,
  ArtWeekSite,
  ConferenceSite,
  DesertCampSite,
  EveningJournalSite,
  WalkingHolidaySite,
  FamilyTreeSite,
  HairSalonSite,
  HighDairySite,
  HoneySite,
  HotelSite,
  JewellerSite,
  LanternSite,
  MusicMagazineSite,
  MakerSite,
  LateRadioSite,
  MarsCrewSite,
  MeadowSeedSite,
  MentorSite,
  NightBoatSite,
  NotesSite,
  ObservatorySite,
  OpenAirTheatreSite,
  PayrollSite,
  MendingSite,
  PerfumeSite,
  PlanetariumSite,
  RailwaySite,
  SpaceLetterSite,
  SpeakerSite,
  SaunaSite,
  PlannerSite,
  StudioSite,
  TerminalSite,
  TranslationSite,
  DiveFilmSite,
  DataEraserSite,
  LateAquariumSite,
  TravelSite,
  TurntableSite,
  WalletSite,
  WakeLampSite,
  DarkSkySite,
  LetterSite,
  SlimOddsSite,
  FirstSignalSite,
  DownmassSite,
  SunupSite,
  GardenSite,
  InnSite,
  RingSite,
  DogEaredSite,
  AroundTownSite,
  WoolSite,
  CustardSite,
  TablaoSite,
  NotebookSite,
} from "./background-sites";
import { TOOLS } from "./about-tools";
import { PricingCards, type PricingPlan } from "./ui/pricing-cards";
import type { ClutchItem } from "./ui/clutch";
import type { Reel } from "./ui/reel-slider";
import { CARDS } from "./ui/hanabi/festival";
import { DemoContent, DemoPage } from "./demo-content";
import { Playground, type Control } from "./playground";
import { arcWaveTeam } from "./arc-wave-team";
import { ropeSections } from "./rope-gallery-photos";
import { coffee, cups, flats, hours, letterReaders, loans, rooms } from "./chart-data";
import { allDocs, componentHref } from "@/registry";

// Where the simple charts stand in their previews.
const ChartStage = ({ children }: { children: ReactNode }) => (
  <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-10 [&>section]:max-w-xl">{children}</div>
);

// The live demo of each component, by its URL, rendered alone under /preview
// inside the docs iframe and the homepage tiles. Kept apart from the metadata so only the
// preview route imports the components themselves.

// Made-up projects with real-sounding details, for the preview only. The
// images are photos cropped to 16:9 (public/demo/projects).
const projects = [
  {
    title: "Long Way Round",
    kind: "Personal project",
    description:
      "A trip planner that turns a rough route into day-by-day legs, with ferry times, weather and maps that work offline.",
    image: "/demo/projects/long-way-round.webp",
    tags: ["Next.js", "Mapbox GL", "PWA"],
    href: "https://example.com",
    codeUrl: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Verdict",
    kind: "Open source",
    description:
      "A review bot for pull requests: it reads the diff, flags the risky changes and explains each one in plain words.",
    image: "/demo/projects/verdict.webp",
    tags: ["TypeScript", "Node.js", "GitHub API"],
    href: "https://example.com",
    codeUrl: "https://example.com",
  },
  {
    title: "Chart Room",
    kind: "Client work",
    description:
      "A shared map desk for a sailing school, where instructors sketch routes and students see every change live.",
    image: "/demo/projects/chart-room.webp",
    tags: ["React", "Canvas", "WebSockets"],
    href: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Ember",
    kind: "Client work",
    description:
      "An incident board that lights up when error rates spike, groups the alerts and pages whoever is on call.",
    image: "/demo/projects/ember.webp",
    tags: ["Go", "Postgres", "Grafana"],
    href: "https://example.com",
  },
  {
    title: "Summit Log",
    kind: "Personal project",
    description:
      "A hiking journal that records elevation and campsites with no signal, then syncs the trip once you are back online.",
    image: "/demo/projects/summit-log.webp",
    tags: ["React Native", "Expo", "SQLite"],
    href: "https://example.com",
    demoUrl: "https://example.com",
  },
  {
    title: "Blink",
    kind: "Open source",
    description:
      "An image service at the edge that resizes and converts on the fly, answering most requests in under 50 ms.",
    image: "/demo/projects/blink.webp",
    tags: ["Rust", "WebAssembly", "Cloudflare Workers"],
    href: "https://example.com",
    codeUrl: "https://example.com",
    demoUrl: "https://example.com",
  },
];

// Sixteen of the Unfolding Ring's photos, in the same colour-wheel order,
// as 48px thumbnails. The "T" monogram is tanishq's. Preview only; the
// component itself ships neither.
const orbitImages = [
  "red-roof", "brick-flats", "tokyo-tower-block", "peach-house", "yellow-shadow", "yellow-flats",
  "forest-bridge", "green-scaffold", "teal-door", "teal-sky", "azulejo-house", "boat-house",
  "purple-skyline", "mong-kok", "pink-house", "white-flats",
].map((name) => `/demo/orbit/${name}-48.webp`);

function TMonogram() {
  return (
    <svg width={22} height={22} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M8 10H42V22H8Z" fill="currentColor" />
      <path d="M24 22H36V46L24 56Z" fill="#cd1c18" />
      <circle cx="50" cy="16" r="6" fill="#cd1c18" />
    </svg>
  );
}

// Twenty places (public/demo/unfolding-ring), ordered around the colour
// wheel (red, orange, yellow, green, teal, blue, purple, pink, white, black
// and back to red) so neighbours always blend. The ring
// wraps, so the last card sits beside the first. Preview only.
const ringItems = [
  ["red-roof", "Red roof"], ["brick-flats", "Brick flats"], ["orange-glass", "Orange glass"], ["tokyo-tower-block", "Tokyo tower"],
  ["peach-house", "Peach house"], ["yellow-shadow", "Evening wall"], ["yellow-flats", "Yellow flats"], ["yellow-corner", "Yellow corner"],
  ["forest-bridge", "Forest bridge"], ["green-scaffold", "Green scaffold"], ["teal-door", "Teal door, Paris"], ["teal-sky", "London, Sunday"],
  ["azulejo-house", "Tiled house"], ["blue-glass", "Tower in glass"], ["boat-house", "Blue Boat House"], ["purple-skyline", "Purple skyline"],
  ["mong-kok", "Mong Kok, Hong Kong"], ["pink-house", "Pink house"], ["white-flats", "White flats"], ["dark-spiral", "Dark spiral"],
].map(([file, title]) => ({ image: `/demo/unfolding-ring/${file}.webp`, title, href: "#" }));

// Ten buildings, cropped to the card's shape (public/demo/reel-slider) and ordered
// so neighbours contrast, the last and first included. Preview only.
const reels: Reel[] = [
  ["Copper gable", "copper"], ["Glass atrium", "atrium"], ["Brick balconies", "balconies"], ["White angles", "angles"],
  ["Seaside deco", "deco"], ["Concrete crown", "concrete"], ["Red corner", "red-corner"], ["White ribs", "ribs"],
  ["Violet glass", "violet-glass"], ["Round corner", "paris-corner"],
].map(([title, file]) => ({ title, image: `/demo/reel-slider/${file}.webp` }));

// Twelve photos that look like film stills, for Photo Ring (public/demo/photo-ring), ordered so that
// neighbours differ in colour. Preview only.
const sceneImages = [
  "motel", "night-bridge", "dunes", "ice-cave", "window", "winter-tree",
  "last-carriage", "platform", "lighthouse", "escalator", "cable-car", "malibu",
].map((name) => `/demo/photo-ring/${name}.webp`);

// Fifteen buildings and streets for Ring Intro, cropped to the card's shape (public/demo/ring-intro)
// and ordered so light and dark ones alternate. Preview only.
const introImages = [
  "bolte-bridge", "lilac-campus", "museum-ramp", "lighthouse-zero", "sepia-tower", "radio-city",
  "mist-tower", "eiffel", "white-window", "brown-light", "toronto-arch", "regent-street",
  "one-world", "lisbon-tram", "spiral-ramp",
].map((name) => `/demo/ring-intro/${name}.webp`);

// Seven places for Clutch (public/demo/clutch), red round to purple, each with a
// colour picked from its own photo. Preview only.
const clutchItems: ClutchItem[] = [
  {
    name: "Red staircase",
    subtitle: "Seen from the top",
    image: "/demo/clutch/red-staircase.webp",
    color: "#d0342c",
    facts: [["kind", "Staircase"], ["made of", "Carpet and wood"], ["seen", "From above"], ["look for", "The ivy"]],
    meter: { label: "brightness", value: 50, max: 100, unit: "%" },
  },
  {
    name: "Amber flats",
    subtitle: "Stockholm",
    image: "/demo/clutch/amber-flats.webp",
    color: "#ee8a1d",
    facts: [["kind", "Flats"], ["made of", "Painted plaster"], ["seen", "From the street"], ["look for", "The tree's shadow"]],
    meter: { label: "brightness", value: 61, max: 100, unit: "%" },
  },
  {
    name: "Yellow gable",
    subtitle: "Berlin",
    image: "/demo/clutch/yellow-gable.webp",
    color: "#e3b21c",
    facts: [["kind", "House"], ["made of", "Painted plaster"], ["seen", "From below"], ["look for", "One small window"]],
    meter: { label: "brightness", value: 32, max: 100, unit: "%" },
  },
  {
    name: "Green lane",
    subtitle: "After the rain",
    image: "/demo/clutch/green-lane.webp",
    color: "#4fa51f",
    facts: [["kind", "Lane"], ["made of", "Trees"], ["seen", "From the path"], ["look for", "The light at the end"]],
    meter: { label: "brightness", value: 32, max: 100, unit: "%" },
  },
  {
    name: "Glass balconies",
    subtitle: "Against a grey sky",
    image: "/demo/clutch/glass-balconies.webp",
    color: "#3f8f93",
    facts: [["kind", "Building"], ["made of", "Concrete and glass"], ["seen", "From below"], ["look for", "Three balconies"]],
    meter: { label: "brightness", value: 39, max: 100, unit: "%" },
  },
  {
    name: "Blue grid",
    subtitle: "North Greenwich, London",
    image: "/demo/clutch/blue-tiles.webp",
    color: "#1b93cf",
    facts: [["kind", "Building"], ["made of", "Glass and panels"], ["seen", "From the street"], ["look for", "No two windows match"]],
    meter: { label: "brightness", value: 20, max: 100, unit: "%" },
  },
  {
    name: "Violet skyline",
    subtitle: "Hong Kong",
    image: "/demo/clutch/violet-skyline.webp",
    color: "#8a6cc8",
    facts: [["kind", "Skyline"], ["made of", "Towers"], ["seen", "From the hills"], ["look for", "The ridge behind"]],
    meter: { label: "brightness", value: 42, max: 100, unit: "%" },
  },
];

// The About half of Process Line + About. Preview only.
const aboutWords = ["Ada", "a programmer"];
const aboutSocials = [
  {
    label: "X",
    href: "https://x.com/Tanishq_Jangir",
    fill: true,
    d: "M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/tanishq__dev",
    d: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-2.5h.01",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/tanishq-jangir-b17b0725a",
    fill: true,
    d: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm7 0h3.8v1.6h.06c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.66 4.8 6.12v5.34h-4v-4.74c0-1.13-.02-2.59-1.58-2.59-1.58 0-1.82 1.23-1.82 2.49v4.84h-4v-11Z",
  },
  {
    label: "GitHub",
    href: "https://github.com/TanishqJangir",
    d: "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4M9 18c-4.51 2-5-2-7-2",
  },
];

// A made-up guide to country walks, for Hillside Footer.
const walkLinks = Object.entries({
  Walks: ["Near you", "By train", "Half a day", "With a dog"],
  Guides: ["Reading a map", "What to pack", "Right to roam", "Journal"],
  Meander: ["About", "Our wardens", "Jobs", "Press"],
  "Small print": ["Privacy", "Terms", "Safety"],
}).map(([title, labels]) => ({ title, links: labels.map((label) => ({ label, href: "#" })) }));

const danceLinks = [
  ["Timetable", "Beginners", "Teachers", "Prices"],
  ["The studio", "Hire a room", "Gift cards", "Contact"],
].map((labels) => labels.map((label) => ({ label, href: "#" })));

const lidoLinks = [
  ["Opening times", "Prices", "Getting here", "Café"],
  ["Lane swimming", "Lessons", "Sauna", "Contact"],
].map((labels) => labels.map((label) => ({ label, href: "#" })));

const walkLogo = (
  <svg viewBox="0 0 28 28" aria-hidden="true" className="size-7">
    <circle cx="18.5" cy="9.5" r="5.5" fill="#f2b632" />
    <path d="M1 24C5 13 12 11 17 17c3-3 7-2 10 7Z" fill="#2f7a3a" />
  </svg>
);

// core-me's three plans, for the preview only.
const pricingPlans: PricingPlan[] = [
  {
    name: "Launch",
    description:
      "For founders, creators and personal brands. A premium one-page website that helps you stand out online.",
    price: "$1119",
    priceNote: "starting price",
    button: "Start your project",
    href: "#",
    featured: false,
    details: ["Typical delivery: 7 to 10 days", "2 refinement rounds included"],
    features: [
      { icon: "browser", text: "1 custom landing page" },
      { icon: "target-arrow", text: "Custom conversion-focused design" },
      { icon: "brand-nextjs", text: "Next.js / React development" },
      { icon: "device-mobile", text: "Mobile responsive" },
      { icon: "seo", text: "SEO-ready setup" },
      { icon: "forms", text: "Lead capture & contact forms" },
      { icon: "rocket", text: "Deployment included" },
      { icon: "lifebuoy", text: "14-day launch support" },
    ],
    plus: "",
    addOn: "Extra page $200",
  },
  {
    name: "Startup",
    description:
      "Perfect for SaaS, AI startups and growing businesses. Everything in Launch, plus everything needed for a real company website.",
    price: "$2999",
    priceNote: "starting price",
    button: "Build with me",
    href: "#",
    featured: true,
    details: ["Typical delivery: 2 to 4 weeks", "3 refinement rounds included"],
    features: [
      { icon: "files", text: "4 to 6 custom pages" },
      { icon: "components", text: "Custom design system" },
      { icon: "database", text: "CMS integration" },
      { icon: "article", text: "Blog setup" },
      { icon: "sparkles", text: "Animations & interactions" },
      { icon: "user-plus", text: "Lead generation workflows" },
      { icon: "chart-line", text: "Analytics & conversion tracking" },
      { icon: "world-search", text: "Built for search visibility" },
      { icon: "layout-grid", text: "Conversion-optimized layouts" },
      { icon: "headset", text: "Priority support" },
    ],
    plus: "Everything in Launch",
    addOn: "Extra page $300",
  },
  {
    name: "Enterprise",
    description:
      "For companies that need a polished digital presence. Built around your product, marketing and engineering teams.",
    price: "Custom",
    priceNote: "Custom scope & pricing",
    button: "Talk to me",
    href: "#",
    featured: false,
    details: [],
    features: [
      { icon: "bulb", text: "Unlimited discovery sessions" },
      { icon: "messages", text: "Dedicated project channel" },
      { icon: "components", text: "Custom design system" },
      { icon: "language", text: "Multi-language support" },
      { icon: "wand", text: "Advanced motion & interactions" },
      { icon: "sitemap", text: "Marketing website architecture" },
      { icon: "layout-dashboard", text: "Product & dashboard design" },
      { icon: "stack-2", text: "CMS & content workflows" },
      { icon: "trending-up", text: "Enterprise SEO strategy" },
      { icon: "users-group", text: "Stakeholder collaboration" },
      { icon: "bolt", text: "Priority delivery" },
      { icon: "heart-handshake", text: "Dedicated launch partnership" },
    ],
    plus: "",
    addOn: "",
  },
]


const percent: Control = { type: "range", min: 0, max: 100 };
const blends: [string, string][] = ["Normal", "Add", "Screen", "Multiply", "Difference"].map((name) => [name, name]);

const center = "flex min-h-dvh w-full items-center justify-center p-6 sm:p-12";

const floorPictures = [
  ["cliffs", "Red cliffs above a turquoise sea"],
  ["red-big-ben", "Big Ben against a red sky"],
  ["paris-bicycle", "A bicycle by a lamp post in Paris"],
  ["cape-nelson", "Cape Nelson Lighthouse at dusk"],
  ["antelope-canyon", "A beam of light in Antelope Canyon"],
  ["colourful-homes", "Painted wooden houses side by side"],
  ["night-market", "A street market glowing at night"],
  ["orange-umbrellas", "Orange parasols on Cocoa Beach"],
  ["tower-bridge", "Tower Bridge reflected in still water"],
  ["bryce", "Rock spires in Bryce Canyon"],
  ["shibuya", "A wide crossing in Tokyo from above"],
  ["rainbow-falls", "A rainbow over a waterfall"],
  ["lion-city", "Paper lanterns over a wet street"],
  ["death-valley", "Footprints along a sand dune"],
  ["brooklyn-bridge", "The cables of Brooklyn Bridge"],
  ["athens-lamps", "Lampshades hung over a street in Athens"],
  ["kotor", "A town along a deep blue bay"],
  ["california-street", "California Street in San Francisco at dusk"],
  ["bondi-pool", "Swimmers in the sea pool at Bondi"],
  ["london-cab", "A black cab in a London street"],
  ["garden-pavilion", "A pavilion in the Chinese Garden in Sydney"],
  ["batignolles", "A cobbled street in Batignolles, Paris"],
  ["teal-umbrella", "A teal umbrella in the rain in Melbourne"],
  ["chinatown", "A covered street market in Chinatown"],
].map(([name, alt]) => ({ src: `/demo/picture-floor/${name}.webp`, alt }));

// Combed Marble.
const marbles = [
  { name: "Endpaper", colors: ["light-dark(#1d3fae, #10225f)", "light-dark(#f6f1e7, #e9dfcf)", "light-dark(#8db9ec, #2f62d0)", "#f0705a", "light-dark(#131b3d, #070b1e)"] },
  { name: "Sorbet", colors: ["light-dark(#f7b6c8, #7a2350)", "light-dark(#fff6ee, #f6d9dc)", "light-dark(#ffd08a, #c9612f)", "#e4476b", "light-dark(#4b8f86, #0f3a3c)"] },
  { name: "Malachite", colors: ["light-dark(#17755a, #0b3b30)", "light-dark(#eef6ea, #cfe6d2)", "light-dark(#86cfa4, #1f8a66)", "#e8b93c", "light-dark(#0b322b, #041814)"] },
];

const inks = [
  { name: "Paintbox", colors: ["#2457ff", "#00b981", "#ff2e88", "#ff8a1f"] },
  { name: "Lagoon", colors: ["#0a5cff", "#00c2d1", "#12b76a", "#7a5cff"] },
  { name: "Sunset", colors: ["#ff3d5a", "#ff9d1f", "#8b2eff", "#ff5fb0"] },
];

const paints = [
  { name: "Dusk", colors: ["#ff8a00", "#ff3a2f", "#ff2f92", "#4a3dff"] },
  { name: "Lagoon", colors: ["#00c2a8", "#0a7dff", "#6a3dff"] },
  { name: "Garden", colors: ["#ffb300", "#19b34a", "#00a3c7"] },
];

// Cached for a day, so the year in the note turns over without a new deploy.
async function HillsidePreview() {
  "use cache";
  cacheLife("days");
  return (
    <Playground
      of={HillsideFooter}
      props={{
        brand: "meander",
        logo: walkLogo,
        tagline: "Quiet walks through open country, each a short train ride from home.",
        columns: walkLinks,
        socials: aboutSocials.map((social) => ({ ...social, href: "#" })),
        note: `© ${new Date().getFullYear()} Meander. Leave the gate as you found it.`,
        className: "min-h-dvh",
      }}
      controls={{ brand: { type: "text" } }}
    />
  );
}

// Only components and backgrounds get a Playground: sections and landing pages show no props bar.
export const previews: Record<string, ReactNode> = {
  "/component/banners/ascii-banner": (
    <div className={center}>
      <div className="w-full max-w-3xl">
        <Playground
          of={AsciiBanner}
          props={{ word: "GROUT" }}
          controls={{ word: { type: "text" }, accentColor: { type: "color", label: "Accent", value: "#ff6b35" } }}
        />
      </div>
    </div>
  ),
  "/component/banners/ascii-clouds": (
    <div className={center}>
      <AsciiClouds className="h-56 max-w-4xl rounded-xl sm:h-72" />
    </div>
  ),
  "/background/pixel-art/sea-train": (
    <Playground
      of={SeaTrain}
      props={{ className: "min-h-dvh", children: <DemoContent content={<RailwaySite />} /> }}
      controls={{
        theme: {
          type: "select",
          value: "dusk",
          options: [
            ["dawn", "Dawn"],
            ["day", "Day"],
            ["dusk", "Dusk"],
            ["night", "Night"],
            ["rain", "Rain"],
          ],
        },
        clouds: { type: "toggle", value: true },
        speed: { type: "range", min: 0, max: 3, step: 0.1, value: 1 },
        pixelSize: { type: "range", label: "Pixel size", min: 2, max: 10, value: 3 },
      }}
    />
  ),
  "/background/pixel-art/blossom-pond": (
    <Playground
      of={BlossomPond}
      props={{ children: <DemoContent content={<InnSite />} />, className: "min-h-dvh" }}
      controls={{
        fish: { type: "range", value: 6, min: 0, max: 16 },
        speed: { type: "range", value: 1, min: 0, max: 3, step: 0.1 },
        pixelSize: { type: "range", label: "Pixel size", value: 4, min: 2, max: 10 },
        startle: { type: "toggle", label: "Startle on click", value: true },
      }}
    />
  ),
  "/background/pixel-art/pixel-valley": (
    <Playground
      of={PixelValley}
      props={{ className: "min-h-dvh", children: <DemoContent content={<PlannerSite />} /> }}
      controls={{
        color: { type: "color", value: "#3369d4" },
        speed: { type: "range", min: 0, max: 3, step: 0.1, value: 2 },
      }}
    />
  ),
  "/background/ascii/ascii-sky": (
    <Playground
      of={AsciiSky}
      props={{ className: "min-h-dvh", children: <DemoContent content={<TerminalSite />} /> }}
      controls={{
        theme: {
          type: "select",
          value: "auto",
          options: [
            ["auto", "Match the page"],
            ["day", "Day"],
            ["dusk", "Dusk"],
            ["night", "Night"],
          ],
        },
        speed: { type: "range", min: 0, max: 3, step: 0.1, value: 1 },
        cellSize: { type: "range", label: "Character size", min: 5, max: 16, value: 7 },
      }}
    />
  ),
  "/background/painted/loose-thread": (
    <LooseThread className="min-h-dvh">
      <DemoContent content={<MendingSite />} />
    </LooseThread>
  ),
  "/background/patterns/combed-marble": (
    <Playground
      of={CombedMarble}
      props={{ children: <DemoContent content={<NotebookSite />} />, colors: marbles[0].colors, className: "min-h-dvh" }}
      controls={{
        colors: { type: "colors", palettes: marbles },
        size: { type: "range", value: 64, min: 30, max: 140 },
        speed: { type: "range", value: 1, min: 0, max: 3, step: 0.1 },
      }}
    />
  ),
  "/background/patterns/folding-fans": (
    <Playground
      of={FoldingFans}
      props={{ children: <DemoContent content={<TablaoSite />} />, colors: ["#d8262c", "light-dark(#6a0f2e, #7a1236)", "light-dark(#fff3ee, #f7b3c2)", "#f58a1f"], className: "min-h-dvh" }}
      controls={{
        ground: {
          type: "select",
          value: "light-dark(#f8c8d1, #3b0a22)",
          options: [
            ["light-dark(#f8c8d1, #3b0a22)", "Pink, wine"],
            ["light-dark(#c4dcf3, #0f2147)", "Sky, midnight"],
            ["light-dark(#cfe3c4, #10332a)", "Leaf, forest"],
          ],
        },
        colors: {
          type: "colors",
          palettes: [
            { name: "Carnation", colors: ["#d8262c", "light-dark(#6a0f2e, #7a1236)", "light-dark(#fff3ee, #f7b3c2)", "#f58a1f"] },
            { name: "Indigo", colors: ["#2b50c8", "light-dark(#14235c, #1a2c70)", "light-dark(#f6f9ff, #a9cbf5)", "#f2543d"] },
            { name: "Garden", colors: ["#1f8a5b", "light-dark(#0f4034, #14503f)", "light-dark(#f7fbf2, #b9dfb4)", "#f59bb5"] },
          ],
        },
        size: { type: "range", value: 220, min: 100, max: 400 },
      }}
    />
  ),
  "/background/patterns/turning-tiles": (
    <Playground
      of={TurningTiles}
      props={{ children: <DemoContent content={<CustardSite />} />, colors: ["#f3f5f4", "light-dark(#0e4a3e, #f3b72f)", "#e9532f"], className: "min-h-dvh" }}
      controls={{
        ground: {
          type: "select",
          value: "light-dark(#f3b72f, #0e4a3e)",
          options: [
            ["light-dark(#f3b72f, #0e4a3e)", "Mustard, bottle"],
            ["light-dark(#a9c9f1, #1d3557)", "Sky, navy"],
            ["light-dark(#f2b8a8, #5a2230)", "Blush, wine"],
          ],
        },
        colors: {
          type: "colors",
          palettes: [
            { name: "Kitchen", colors: ["#f3f5f4", "light-dark(#0e4a3e, #f3b72f)", "#e9532f"] },
            { name: "Porcelain", colors: ["#f3f5f4", "#f3f5f4", "#f3f5f4"] },
            { name: "Harbour", colors: ["#f3f5f4", "#14171a", "#e9532f"] },
          ],
        },
        size: { type: "range", value: 104, min: 48, max: 180 },
      }}
    />
  ),
  "/background/city/long-shadows": (
    <Playground
      of={LongShadows}
      props={{ children: <DemoContent content={<AroundTownSite />} />, className: "min-h-dvh" }}
      controls={{
        ground: {
          type: "select",
          value: "light-dark(#f4b942, #1d4f63)",
          options: [
            ["light-dark(#f4b942, #1d4f63)", "Marigold, harbour"],
            ["light-dark(#f08a6c, #5a2436)", "Coral, wine"],
            ["light-dark(#8fd0c4, #14493f)", "Mint, pine"],
            ["light-dark(#ece7de, #2a2a33)", "Stone, slate"],
          ],
        },
        people: { type: "range", value: 9, min: 1, max: 12, step: 1 },
      }}
    />
  ),
  "/background/painted/wash-day": (
    <Playground
      of={WashDay}
      props={{ children: <DemoContent content={<DogEaredSite />} />, className: "min-h-dvh" }}
      controls={{
        wall: {
          type: "select",
          value: "light-dark(#f3d9c6, #1f2a37)",
          options: [
            ["light-dark(#f3d9c6, #1f2a37)", "Peach, slate"],
            ["light-dark(#f5d565, #3a2a1c)", "Butter, brown"],
            ["light-dark(#cfe0d2, #15302b)", "Mint, pine"],
            ["light-dark(#ffffff, #0b0b0d)", "White, black"],
          ],
        },
      }}
    />
  ),
  "/background/space/island-universe": (
    <Playground
      of={IslandUniverse}
      props={{ children: <DemoContent content={<LetterSite />} />, className: "min-h-dvh" }}
      controls={{
        height: { type: "range", value: 9, min: 5, max: 80, step: 1 },
        tilt: { type: "range", value: -11, min: -45, max: 45, step: 1 },
        distance: { type: "range", value: 1, min: 0.6, max: 2, step: 0.05 },
        speed: { type: "range", value: 1, min: 0, max: 10, step: 0.5 },
        brightness: { type: "range", value: 1, min: 0.4, max: 1.8, step: 0.1 },
      }}
    />
  ),
  "/background/space/long-shot": (
    <Playground
      of={LongShot}
      props={{ children: <DemoContent content={<SlimOddsSite />} />, className: "min-h-dvh", colours: ["#03100c", "#14602f", "#b4dc3c", "#f0742a"] }}
      controls={{
        colours: {
          type: "colors",
          palettes: [
            { name: "Marbled green", colors: ["#03100c", "#14602f", "#b4dc3c", "#f0742a"] },
            { name: "Home", colors: ["#030b18", "#175a86", "#e8f1f4", "#7fb7a8"] },
            { name: "Rust", colors: ["#120604", "#8a3a1e", "#f2c48c", "#e9e0d2"] },
            { name: "Ash", colors: ["#08090b", "#454a52", "#dcdad4", "#b98a5a"] },
          ],
        },
        size: { type: "range", value: 1, min: 0.5, max: 1.6, step: 0.05 },
        sun: { type: "range", value: 1, min: 0, max: 2, step: 0.1 },
        glow: { type: "range", value: 1, min: 0, max: 2, step: 0.1 },
        shade: { type: "range", value: 1, min: 0, max: 1, step: 0.05 },
        speed: { type: "range", value: 1, min: 0, max: 6, step: 0.5 },
      }}
    />
  ),
  "/background/space/alien-ship": (
    <Playground
      of={AlienShip}
      props={{ children: <DemoContent content={<FirstSignalSite />} />, className: "min-h-dvh" }}
      controls={{
        colour: { type: "color", value: "#ffa64a" },
        turn: { type: "range", value: 34, min: -90, max: 90, step: 1 },
        rise: { type: "range", value: 5, min: -60, max: 60, step: 1 },
        distance: { type: "range", value: 1, min: 0.5, max: 2.5, step: 0.05 },
        brightness: { type: "range", value: 1, min: 0.3, max: 2, step: 0.1 },
        speed: { type: "range", value: 1, min: 0, max: 3, step: 0.25 },
        pluck: { type: "toggle", value: true },
      }}
    />
  ),
  "/background/space/t-minus": (
    <Playground
      of={TMinus}
      props={{ children: <DemoContent content={<DownmassSite />} />, className: "min-h-dvh" }}
      controls={{
        sun: { type: "range", value: 0.5, min: 0, max: 1, step: 0.05 },
        dusk: { type: "range", value: 0, min: 0, max: 1, step: 0.05 },
        size: { type: "range", value: 1, min: 0.8, max: 2, step: 0.05 },
        speed: { type: "range", value: 3, min: 0, max: 8, step: 0.5 },
      }}
    />
  ),
  "/background/space/earthrise": (
    <Playground
      of={Earthrise}
      props={{ children: <DemoContent content={<SunupSite />} />, className: "min-h-dvh" }}
      controls={{
        size: { type: "range", value: 1, min: 0.6, max: 1.5, step: 0.05 },
        sun: { type: "range", value: 60, min: -180, max: 180, step: 5 },
        speed: { type: "range", value: 1, min: 0, max: 6, step: 0.5 },
      }}
    />
  ),
  "/background/space/diamond-ring": (
    <Playground
      of={DiamondRing}
      props={{ children: <DemoContent content={<RingSite />} />, className: "min-h-dvh" }}
      controls={{
        follow: { type: "toggle", value: true },
        angle: { type: "range", value: 52, min: 0, max: 360, step: 1 },
        diamond: { type: "range", value: 1, min: 0, max: 2, step: 0.1 },
        corona: { type: "range", value: 1, min: 0, max: 2, step: 0.1 },
        size: { type: "range", value: 1, min: 0.4, max: 1.4, step: 0.05 },
        colour: { type: "color", value: "#dfe6ff" },
        sky: { type: "color", value: "#0a1233" },
        speed: { type: "range", value: 1, min: 0, max: 4, step: 0.5 },
      }}
    />
  ),
  "/background/space/long-exposure": (
    <Playground
      of={LongExposure}
      props={{ children: <DemoContent content={<DarkSkySite />} />, className: "min-h-dvh" }}
      controls={{
        look: { type: "select", value: "", options: [["", "With the page"], ["sky", "Night sky"], ["plate", "Glass plate"]] },
        tilt: { type: "range", value: 20, min: -60, max: 60, step: 5 },
        exposure: { type: "range", value: 1, min: 0.4, max: 1.8, step: 0.1 },
      }}
    />
  ),
  "/background/paper/paper-blush": (
    <Playground
      of={PaperBlush}
      props={{ children: <DemoContent content={<WakeLampSite />} />, className: "min-h-dvh", colors: paints[0].colors }}
      controls={{ colors: { type: "colors", palettes: paints } }}
    />
  ),
  "/background/painted/ghost-meadow": (
    <DemoPage of={Ghosted} />
  ),
  "/background/particles/saturn": (
    <Saturn className="min-h-dvh">
      <DemoContent content={<ObservatorySite />} />
    </Saturn>
  ),
  "/background/particles/ring-flyby": (
    <RingFlyby className="min-h-dvh">
      <DemoContent content={<PlanetariumSite />} />
    </RingFlyby>
  ),
  "/background/particles/solar-system": (
    <SolarSystem className="min-h-dvh">
      <DemoContent content={<SpaceLetterSite />} />
    </SolarSystem>
  ),
  "/background/particles/planet-parade": (
    <PlanetParade className="min-h-dvh">
      <DemoContent content={<TravelSite />} />
    </PlanetParade>
  ),
  "/background/particles/tree-of-light": (
    <TreeOfLight className="min-h-dvh">
      <DemoContent content={<FamilyTreeSite />} />
    </TreeOfLight>
  ),
  "/background/particles/ember-lotus": (
    <EmberLotus className="min-h-dvh">
      <DemoContent content={<LanternSite />} />
    </EmberLotus>
  ),
  "/background/particles/saturn-rings": (
    <SaturnRings className="min-h-dvh">
      <DemoContent content={<JewellerSite />} />
    </SaturnRings>
  ),
  "/background/particles/saturn-edge": (
    <SaturnEdge className="min-h-dvh">
      <DemoContent content={<TurntableSite />} />
    </SaturnEdge>
  ),
  "/background/particles/success-path": (
    <SuccessPath className="min-h-dvh">
      <DemoContent content={<MentorSite />} />
    </SuccessPath>
  ),
  "/background/particles/star-falls": (
    <StarFalls className="min-h-dvh">
      <DemoContent content={<NightBoatSite />} />
    </StarFalls>
  ),
  "/background/city/night-flight": (
    <NightFlight className="min-h-dvh">
      <DemoContent content={<LateRadioSite />} />
    </NightFlight>
  ),
  "/background/nature/grass-swing": (
    <GrassSwing className="min-h-dvh">
      <DemoContent content={<MeadowSeedSite />} />
    </GrassSwing>
  ),
  "/background/nature/winged-tree": (
    <WingedTree className="min-h-dvh">
      <DemoContent content={<HoneySite />} />
    </WingedTree>
  ),
  "/background/nature/snow-day": <SnowDay />,
  "/background/water/deep-current": (
    <DeepCurrent className="min-h-dvh">
      <DemoContent content={<DiveFilmSite />} />
    </DeepCurrent>
  ),
  "/background/particles/black-hole": (
    <BlackHole className="min-h-dvh">
      <DemoContent content={<DataEraserSite />} />
    </BlackHole>
  ),
  "/background/water/jellyfish": (
    <Jellyfish className="min-h-dvh">
      <DemoContent content={<LateAquariumSite />} />
    </Jellyfish>
  ),
  "/background/nature/dune-dusk": (
    <DuneDusk className="min-h-dvh">
      <DemoContent content={<DesertCampSite />} />
    </DuneDusk>
  ),
  "/background/nature/flock-home": (
    <Playground
      of={FlockHome}
      props={{ children: <DemoContent content={<WoolSite />} />, className: "min-h-dvh" }}
      controls={{ sheep: { type: "range", value: 460, min: 40, max: 700, step: 20 } }}
    />
  ),
  "/background/nature/dawn-meadow": (
    <DawnMeadow className="min-h-dvh">
      <DemoContent content={<HighDairySite />} />
    </DawnMeadow>
  ),
  "/background/space/mars-plain": (
    <MarsPlain className="min-h-dvh">
      <DemoContent content={<MarsCrewSite />} />
    </MarsPlain>
  ),
  "/background/painted/autumn-sun": (
    <AutumnSun className="min-h-dvh">
      <DemoContent content={<WalkingHolidaySite />} />
    </AutumnSun>
  ),
  "/background/painted/half-under": (
    <HalfUnder className="min-h-dvh">
      <DemoContent content={<EveningJournalSite />} />
    </HalfUnder>
  ),
  "/background/painted/blue-curls": (
    <BlueCurls className="min-h-dvh">
      <DemoContent content={<MusicMagazineSite />} />
    </BlueCurls>
  ),
  "/background/painted/hilltop-sunset": (
    <HilltopSunset className="min-h-dvh">
      <DemoContent content={<MakerSite />} />
    </HilltopSunset>
  ),
  "/background/painted/red-fringe": (
    <RedFringe className="min-h-dvh">
      <DemoContent content={<HairSalonSite />} />
    </RedFringe>
  ),
  "/background/gradients/pearl-ribbon": (
    <PearlRibbon className="min-h-dvh">
      <DemoContent content={<PayrollSite />} />
    </PearlRibbon>
  ),
  "/background/gradients/gradient-drift": (
    <Playground
      of={GradientDrift}
      props={{ className: "min-h-dvh", children: <DemoContent content={<SaunaSite />} />, colors: ["#07080f", "#1f4bff", "#fff0dc", "#ff8f2b", "#e8382c"] }}
      controls={{
        type: {
          type: "select",
          value: "halftone",
          options: [
            ["halftone", "Halftone"],
            ["dither", "Dither"],
            ["pixel", "Pixel"],
            ["grain", "Grain"],
            ["smooth", "Smooth"],
            ["thread", "Thread"],
            ["ribbed-glass", "Ribbed glass"],
            ["smoke", "Smoke"],
            ["liquid-metal", "Liquid metal"],
          ],
        },
        shape: {
          type: "select",
          value: "mesh",
          options: [
            ["mesh", "Mesh"],
            ["linear", "Linear"],
            ["radial", "Radial"],
            ["ribbon", "Ribbon"],
          ],
        },
        size: { type: "range", min: 0.5, max: 2.5, step: 0.05, value: 1 },
        speed: { type: "range", min: 0, max: 2.5, step: 0.05, value: 1 },
        texture: { type: "range", min: 0.5, max: 3, step: 0.05, value: 1 },
        draggable: { type: "toggle", value: true },
        colors: {
          type: "colors",
          palettes: [
            { name: "Monochromatic", colors: ["#050817", "#0b1f86", "#1f4bff", "#8db0ff", "#edf2ff"] },
            { name: "Analogous", colors: ["#22050a", "#8a1220", "#e8382c", "#ff8f2b", "#ffddb0"] },
            { name: "Complementary", colors: ["#07080f", "#1f4bff", "#fff0dc", "#ff8f2b", "#e8382c"] },
            { name: "Accent", colors: ["#07080f", "#1b0809", "#8e1c18", "#ff4a30", "#5a1211"] },
          ],
        },
      }}
    />
  ),
  "/background/liquid/glass-folds": (
    <GlassFolds className="min-h-dvh">
      <DemoContent content={<PerfumeSite />} />
    </GlassFolds>
  ),
  "/background/liquid/glass-wisps": (
    <GlassWisps className="min-h-dvh">
      <DemoContent content={<AlbumSite />} />
    </GlassWisps>
  ),
  "/background/liquid/glass-loop": (
    <GlassLoop className="min-h-dvh">
      <DemoContent content={<StudioSite />} />
    </GlassLoop>
  ),
  "/background/liquid/fluted-glass": (
    <FlutedGlass className="min-h-dvh">
      <DemoContent content={<ConferenceSite />} />
    </FlutedGlass>
  ),
  "/background/liquid/glass-rings": (
    <GlassRings className="min-h-dvh">
      <DemoContent content={<OpenAirTheatreSite />} />
    </GlassRings>
  ),
  "/background/liquid/chrome-ribbons": (
    <ChromeRibbons className="min-h-dvh">
      <DemoContent content={<TranslationSite />} />
    </ChromeRibbons>
  ),
  "/background/liquid/glass-blocks": (
    <GlassBlocks className="min-h-dvh">
      <DemoContent content={<HotelSite />} />
    </GlassBlocks>
  ),
  "/background/liquid/ferrofluid": (
    <Ferrofluid className="min-h-dvh">
      <DemoContent content={<SpeakerSite />} />
    </Ferrofluid>
  ),
  "/background/liquid/glass-drops": (
    <Playground
      of={GlassDrops}
      props={{ children: <DemoContent content={<WalletSite />} /> }}
      controls={{ tint: { type: "color", value: "#6a5cff" } }}
    />
  ),
  "/background/liquid/ink-flow": (
    <Playground
      of={InkFlow}
      props={{ children: <DemoContent content={<ArtWeekSite />} />, colors: inks[0].colors }}
      controls={{ colors: { type: "colors", palettes: inks } }}
    />
  ),
  "/background/water/under-the-ginkgo": (
    <Playground
      of={UnderTheGinkgo}
      props={{ children: <DemoContent content={<GardenSite />} />, className: "min-h-dvh" }}
      controls={{
        fish: { type: "range", value: 6, min: 0, max: 16 },
        leaves: { type: "range", value: 1, min: 0, max: 1.5, step: 0.1 },
        leaf: { type: "color", value: "#f2b90f" },
        water: { type: "color", value: "#0a1c2b" },
        sky: { type: "color", value: "#a3b1dc" },
        ripple: { type: "range", value: 1, min: 0, max: 2, step: 0.1 },
        speed: { type: "range", value: 1, min: 0, max: 3, step: 0.1 },
        startle: { type: "toggle", label: "Startle on click", value: true },
      }}
    />
  ),
  "/background/water/still-water": (
    <Playground
      of={StillWater}
      props={{ children: <DemoContent content={<NotesSite />} /> }}
      controls={{ tint: { type: "color", value: "#3b6cff" } }}
    />
  ),
  "/component/effects/ascii-flow-trail": (
    <Playground
      of={AsciiFlowTrail}
      props={{ className: "h-dvh! cursor-crosshair" }}
      controls={{
        glyphSet: {
          type: "select",
          label: "Glyphs",
          value: 3,
          options: [[0, "Dots"], [1, "Squares"], [2, "Bayer"], [3, "Floyd-Steinberg"], [4, "Atkinson"]],
        },
        scale: { ...percent, value: 24 },
        radius: { ...percent, value: 20 },
        strength: { ...percent, value: 82 },
        turbulence: { ...percent, value: 100 },
        tail: { ...percent, value: 100 },
        momentum: { ...percent, value: 42 },
        trackMouse: { ...percent, label: "Track mouse", value: 100 },
        opacity: { ...percent, value: 100 },
        gamma: { type: "range", min: -1, max: 1, step: 0.05, value: 0 },
        tint: { type: "color" },
        monochrome: { type: "toggle", value: true },
        colorMix: { ...percent, label: "Colour mix", value: 100 },
        invertOrder: { type: "toggle", label: "Invert", value: true },
        blendMode: { type: "select", label: "Blend", value: "Normal", options: blends },
        trailBlend: { type: "select", label: "Trail blend", value: "Screen", options: blends },
      }}
    />
  ),
  "/component/effects/misprint": (
    <div className={center}>
      <Playground
        of={Misprint}
        props={{
          src: "/demo/misprint/flatiron.webp",
          alt: "The Flatiron Building in New York against a blue sky",
          className: "aspect-[4/5] w-full max-w-sm rounded-2xl",
        }}
        controls={{
          slip: { type: "range", min: 4, max: 60, value: 22 },
          reach: { type: "range", min: 30, max: 240, step: 10, value: 90 },
          dot: { type: "range", label: "Dot size", min: 3, max: 16, value: 5 },
        }}
      />
    </div>
  ),
  "/component/cards/ascii-card": (
    <div className={center}>
      <Playground
        of={AsciiCard}
        props={{
          words: ["HELLO", "NAMASTE", "HOLA", "BONJOUR", "CIAO"],
          className: "w-full max-w-xl",
          topLeft: "To · Grout UI",
          topRight: "9:41 IST",
          bottomLeft: "Say hello",
          bottomRight: "Straight to my inbox",
          children: (
            <p className="py-4 text-sm text-muted-foreground">
              Anything you put here sits below the tear line.
            </p>
          ),
        }}
        controls={{
          words: { type: "words" },
          hold: { type: "text", optional: true },
          topLeft: { type: "text", label: "Top left" },
          topRight: { type: "text", label: "Top right" },
          bottomLeft: { type: "text", label: "Bottom left" },
          bottomRight: { type: "text", label: "Bottom right" },
        }}
      />
    </div>
  ),
  // href="#" keeps a click inside the preview.
  // The orb pins itself bottom-left at 9 units wide; the wrapper makes it 14 and moves it to
  // the middle without touching its code (it measures itself, so the shader follows).
  "/component/elements/globe-orb": (
    <div className="min-h-dvh w-full [&>button:first-child]:bottom-[calc(50%-7*var(--r))] [&>button:first-child]:left-[calc(50%-7*var(--r))] [&>button:first-child]:w-[calc(14*var(--r))]">
      <Playground
        of={GlobeOrb}
        props={{ href: "#" }}
        controls={{
          speed: { type: "range", min: -60, max: 60, step: 0.5, value: 2.5 },
          hoverSpeed: { type: "range", label: "Hover speed", min: -600, max: 600, step: 10, value: 480 },
          spinLogo: { type: "toggle", label: "Spin logo", value: true },
        }}
      />
    </div>
  ),
  "/component/cards/clutch": (
    <div className="h-dvh">
      <Playground
        of={Clutch}
        props={{ items: clutchItems, label: "Seven places" }}
        controls={{ items: { type: "items", label: "Cards", min: 1 } }}
      />
    </div>
  ),
  "/component/cards/pixel-weather": (
    <div className="h-dvh">
      <Playground
        of={PixelWeather}
        props={{}}
        controls={{
          place: { type: "text", optional: true },
        }}
      />
    </div>
  ),
  "/component/3d/arc-wave": (
    <div className="h-dvh">
      <Playground
        of={ArcWave}
        props={{ people: arcWaveTeam, label: "Twenty buildings" }}
        controls={{
          people: { type: "items", min: 1 },
          speed: { type: "range", min: -30, max: 30, step: 0.1, value: 2.7 },
          glide: { type: "range", min: 0, max: 4, step: 0.01, value: 0.41 },
          maxSpeed: { type: "range", label: "Max speed", min: 20, max: 600, step: 10, value: 140 },
        }}
      />
    </div>
  ),
  "/component/3d/reel-slider": (
    <div className="h-dvh">
      <Playground
        of={ReelSlider}
        props={{ reels, label: "Ten buildings" }}
        controls={{ reels: { type: "items", min: 1 } }}
      />
    </div>
  ),
  "/component/elements/petals": <PetalsDemo />,
  "/component/elements/snowfall": <SnowfallDemo />,
  "/component/3d/ring-intro": (
    <div className="h-dvh">
      <Playground
        of={RingIntro}
        props={{ images: introImages, name: "Tanishq Jangir" }}
        controls={{ name: { type: "text" }, images: { type: "items", min: 8, replay: true } }}
      />
    </div>
  ),
  // Hanabi's own cards: 34 photos, enough to close the wheel.
  "/component/3d/deal-wheel": (
    <div className="relative h-dvh overflow-hidden">
      <Playground
        of={DealWheel}
        props={{ cards: CARDS, label: "A summer festival in photos" }}
        controls={{
          cards: { type: "items", min: 1 },
          radius: { type: "range", min: 600, max: 1600, step: 10, value: 1010 },
          drift: { type: "range", min: -40, max: 40, value: 7 },
          tip: { type: "range", label: "Tilt", min: 0, max: 40, value: 12 },
        }}
      />
    </div>
  ),
  "/component/3d/page-wheel": <PageWheelDemo />,
  "/component/3d/picture-floor": (
    <Playground
      of={PictureFloor}
      props={{ images: floorPictures, className: "h-dvh" }}
      controls={{
        images: { type: "items", min: 1 },
        speed: { type: "range", min: 0, max: 120, value: 22 },
        size: { type: "range", min: 90, max: 260, step: 10, value: 150 },
        swell: { type: "range", min: 0, max: 1, step: 0.05, value: 0.3 },
      }}
    />
  ),
  "/landing-page/immersive/hanabi": <Hanabi />,
  "/landing-page/immersive/nanairo": <Nanairo />,
  "/component/elements/card-orbit": (
    <div className={center}>
      <Playground
        of={CardOrbit}
        props={{ images: orbitImages, label: "All work", children: <TMonogram /> }}
        controls={{ label: { type: "text" } }}
      />
    </div>
  ),
  "/component/cards/stretchable-id-card": (
    <div className="flex min-h-dvh w-full justify-center px-6">
      <Playground
        of={StretchableIdCard}
        props={{
          className: "max-w-2xl",
          photo: "/demo/about/sunset-tower.webp",
          mark: "/demo/about/logo-white.svg",
          alt: "Ada's ID badge",
        }}
        controls={{
          gravity: {
            type: "select",
            value: "snappy",
            options: [["floaty", "Floaty"], ["natural", "Natural"], ["snappy", "Snappy"], ["heavy", "Heavy"]],
          },
        }}
      />
    </div>
  ),
  // No bottom padding: the deck ends in its own spacer, and padding below it
  // would stop the last card short of its place in a short frame.
  "/component/sections/project-stack": (
    <div className="mx-auto w-full max-w-4xl px-4 pt-8 sm:px-8 sm:pt-12">
      <Playground
        of={ProjectStack}
        props={{ projects, top: 24 }}
        controls={{
          projects: { type: "items", min: 1 },
          top: { type: "range", min: 0, max: 120 },
          accentColor: { type: "color", label: "Accent", value: "#3b82f6" },
        }}
      />
    </div>
  ),
  "/section/hero/unfolding-ring": (
    <UnfoldingRing items={ringItems} hint="Twenty places, one wheel.">
      <h1 className="text-[clamp(2rem,4.2vw,3rem)] leading-none font-semibold tracking-[-0.025em] text-balance text-foreground">
        Every colour has a{" "}
        <span className="bg-[linear-gradient(100deg,#fcd34d,#f97316_55%,#dc2626)] bg-clip-text text-transparent">
          place.
        </span>
      </h1>
      <p className="mt-3 max-w-[32rem] text-base leading-[1.625] font-medium text-pretty text-muted-foreground">
        Twenty places, from a red tiled roof to a staircase that is almost black, set
        along one turning arc.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <a
          href="#"
          className="inline-flex h-10 items-center rounded-xl bg-foreground px-5 text-[13px] font-semibold text-background transition-opacity hover:opacity-85"
        >
          Explore the wheel
        </a>
        <a
          href="#"
          className="inline-flex h-10 items-center rounded-xl border border-border px-5 text-[13px] font-semibold text-foreground transition-colors hover:bg-surface"
        >
          Suggest a place
        </a>
      </div>
    </UnfoldingRing>
  ),
  // A made-up app for saving film scenes. Links are plain text, as they lead nowhere.
  "/section/hero/photo-ring": (
    <Playground
      of={PhotoRing}
      props={{
        images: sceneImages,
        children: (
          <>
            <div className="flex w-full max-w-6xl items-center justify-between px-6 pt-6 text-sm font-medium">
              <span className="text-lg font-semibold tracking-tight">Rewatch</span>
              <span className="hidden gap-8 sm:flex">
                <span>Scenes</span>
                <span>Films</span>
                <span>Collections</span>
              </span>
              <span>Sign in</span>
            </div>
            <h1 className="mt-[clamp(2.5rem,8vh,5rem)] max-w-4xl px-6 text-[clamp(2.75rem,6.4vw,5.5rem)] leading-[0.98] font-medium tracking-[-0.05em] text-balance">
              Keep the scene you never got over
            </h1>
            <p className="mt-5 max-w-md px-6 text-base leading-relaxed font-medium text-pretty text-muted-foreground sm:text-lg">
              Save any film scene with its title and minute, and go back to it in one tap.
            </p>
            <span className="mt-6 inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background">
              Save your first scene
            </span>
          </>
        ),
      }}
      controls={{
        images: { type: "items", min: 1 },
        speed: { type: "range", min: -4, max: 4, step: 0.1, value: 1 },
      }}
    />
  ),
  "/section/hero/page-wheel-hero": <PageWheelHeroDemo />,
  "/section/hero/rope-gallery": (
    <Playground
      of={RopeGallery}
      props={{ brand: "Pegged", sections: ropeSections }}
      controls={{
        brand: { type: "text" },
        speed: { type: "range", min: -4, max: 4, step: 0.25, value: 1 },
      }}
    />
  ),
  "/section/process/process-line-about": (
    <ProcessLineAbout
      name="Ada"
      words={aboutWords}
      role="Programmer"
      bio="I design and build thoughtful digital products for startups and brands, working directly with clients from the first call to launch day, with clean code and careful attention to every detail."
      photo="/demo/about/sunset-tower.webp"
      mark="/demo/about/logo-white.svg"
      socials={aboutSocials}
      tools={TOOLS}
    />
  ),
  "/section/footer/hillside-footer": (
    <HillsidePreview />
  ),
  "/section/footer/elastic-footer": (
    <Playground
      of={ElasticFooter}
      props={{
        name: "Rubato",
        tagline: "Dance classes for people who say they can’t.",
        columns: danceLinks,
        className: "min-h-dvh",
      }}
      controls={{ name: { type: "text" }, accent: { type: "color", value: "#ff8a5c" } }}
    />
  ),
  "/section/footer/pool-footer": (
    <Playground
      of={PoolFooter}
      props={{
        name: "The Lido",
        tagline: "Open-air swimming, heated all year round.",
        columns: lidoLinks,
        className: "min-h-dvh",
      }}
      controls={{ name: { type: "text" } }}
    />
  ),
  "/component/sections/project-showcase": (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-16">
      <Playground
        of={ProjectShowcase}
        props={{ projects }}
        controls={{
          projects: { type: "items", min: 1 },
          accentColor: { type: "color", label: "Accent", value: "#3b82f6" },
        }}
      />
    </div>
  ),
  "/component/charts/tile-chart": <TileChartDemo />,
  "/component/charts/fold-chart": <FoldChartDemo />,
  "/component/charts/mirror-hills": <MirrorHillsDemo />,
  "/component/charts/bar-chart": (
    <ChartStage>
      <Playground
        of={BarChart}
        props={{ title: "Cups of coffee sold", views: cups }}
        controls={{
          color: { type: "color", value: "#1f9a83" },
        }}
      />
    </ChartStage>
  ),
  "/component/charts/line-chart": (
    <ChartStage>
      <LineChart title="Temperature" views={rooms} suffix="°" />
    </ChartStage>
  ),
  "/component/charts/area-chart": (
    <ChartStage>
      <Playground
        of={AreaChart}
        props={{ title: "Newsletter readers", views: letterReaders }}
        controls={{
          color: { type: "color", value: "#7c4fd0" },
        }}
      />
    </ChartStage>
  ),
  "/component/charts/point-chart": (
    <ChartStage>
      <PointChart title="Flats to rent" views={flats} x={{ suffix: " m²" }} y={{ prefix: "$" }} names={["Cheaper than usual", "Pricier than usual"]} />
    </ChartStage>
  ),
  "/component/charts/donut-chart": (
    <ChartStage>
      <DonutChart title="Where the day goes" views={hours} suffix=" h" />
    </ChartStage>
  ),
  "/component/charts/pie-chart": (
    <ChartStage>
      <Playground
        of={PieChart}
        props={{ title: "What a coffee pays for", views: coffee, suffix: "¢" }}
        controls={{
          color: { type: "color", value: "#5e3c28" },
        }}
      />
    </ChartStage>
  ),
  "/component/charts/rank-chart": (
    <ChartStage>
      <Playground
        of={RankChart}
        props={{ title: "Most borrowed books", views: loans }}
        controls={{
          color: { type: "color", value: "#c4452f" },
        }}
      />
    </ChartStage>
  ),
  "/component/cards/pricing-cards": (
    <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
      <PricingCards plans={pricingPlans} />
    </div>
  ),
};

// A component without a demo, a demo without a component, or a name used twice in
// one category fails the build.
const hrefs = allDocs.map(componentHref);
const missing = hrefs.filter((href) => !(href in previews));
const stale = Object.keys(previews).filter((href) => !hrefs.includes(href));
const repeated = hrefs.filter((href, index) => hrefs.indexOf(href) !== index);
if (missing.length || stale.length || repeated.length)
  throw new Error(
    `Previews out of sync. Missing: ${missing.join(", ") || "none"}. Not in registry: ${stale.join(", ") || "none"}. Used twice: ${repeated.join(", ") || "none"}.`,
  );
