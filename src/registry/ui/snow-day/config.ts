// Units: CSS px, seconds, px/s, px/s². Mass is an area of loose snow, in px².
export const SNOW_CONFIG = {
  flakes: {
    density: 1.36e-4, // flakes per px²
    minRadius: 0.8,
    maxRadius: 1.5,
    minAlpha: 0.3,
    maxAlpha: 0.68,
    minSpeed: 11,
    maxSpeed: 28,
    sway: 10, // peak horizontal speed
    landingMass: 6,
    gustRadius: 60,
    gustStrength: 0.12, // share of pointer velocity passed to nearby flakes
  },
  pile: {
    step: 2, // column spacing
    overhang: 4, // how far a full pile hangs past the card's sides
    driftDepth: 10, // thin layer that forms first
    firstFill: 8, // seconds for the first thin layer
    refill: 30, // seconds to regrow the thin layer after it is swept
    moundFill: 90, // seconds for drifts to grow into full mounds
    floorScale: 0.4, // mounds along the bottom of the screen, against those on the card
    moundScale: 1, // 1 = 71 px peak
    maxSlope: 0.95, // px of height per px of width before snow slides
    relaxRate: 14, // 1/s
    crestRadius: 34, // sharper crests than this soften, px
    thin: 5, // snow this shallow comes off whole, so a sweep leaves the card bare, px
    bare: 3, // seconds before snow gathers again where it was taken off
  },
  pointer: {
    brush: 12, // radius
    slow: 1400, // faster sweeps push snow instead of rolling it
    wipe: 18, // half-width of what the pointer wipes off the floor
    wipeReach: 30, // and how far above that snow it works: it cannot go below the screen
    startTravel: 18, // sweep distance before a ball forms
    startMass: 70, // gathered snow needed to form one
    patience: 1, // seconds the pointer may rest before gathered snow drops
    minGrabDepth: 3,
    handful: 320, // mass scooped by a press
  },
  ball: {
    density: 1.6, // mass = density * PI * r²
    maxDiameter: 80, // a ball rolled bigger than this falls apart
    maxLoose: 20, // beyond this the oldest loose ball falls apart
    layer: 7, // px of depth picked up per px rolled
    layerPerRadius: 0.07,
    gravity: 1500,
    airDrag: 0.1, // 1/s
    rollDrag: 5, // 1/s
    tipSpeed: 120, // least a ball leaves the card's edge with once its middle is past it
    pushSpeed: 80, // most a hovering pointer leaves a ball with, on the card
    fling: 0.6, // share of the pointer's speed a ball swept off the edge flies with
    maxFling: 600, // and its limit: about as far as the side of a laptop screen
    nudge: 0.35, // share of a dragged ball's speed that a touched ball takes
    maxNudge: 70, // and its limit
    slopePull: 0.5, // share of gravity along the slope
    restitution: 0.18,
    contactRestitution: 0.1, // ball against ball
    shed: 450, // landing speed where lumps come off
    keep: 0.6, // share of a ball's snow left when it breaks; the rest is gone
    breakHeight: 140, // a fall of this many px bursts a ball
    maxThrow: 1500,
    throwWindow: 0.08, // seconds of pointer history used on release
    throwScale: 1,
  },
  man: {
    maxTiers: 3, // a fourth ball brings it down
    contactNormal: 0.62, // how nearly vertical contact must be to stack
    stackSpeed: 700,
    maxSizeRatio: 1.6, // upper / lower radius
    overlap: 0.83, // centre distance / sum of radii
    faceDelay: 0.2, // seconds after stacking
    refaceHide: 0.05, // a third ball: old face goes in ...
    refaceShow: 0.2, // ... new face and scarf come out
    popTime: 0.5, // seconds for face, arms and scarf to come out
    minSizeRatio: 0.72, // a smaller ball swells to this share of the one below it
    swellRate: 7, // 1/s
    maxOffset: 0.03, // how far off centre a ball settles, share of the radius below
    fourthDelay: 0.12,
    collapseTime: 0.45, // seconds for balls to melt into a heap
    knock: 400, // sideways impact of a thrown ball that topples it; touching never does
    maxSway: 1.2, // most a touch can set it rocking, rad/s
    maxTilt: 0.12, // and the lean past which it pushes no further, rad
    leanSpring: 70, // 1/s²
    leanDamping: 6, // 1/s
    gazeRate: 9, // 1/s
    gazeReach: 60, // px at which the head has turned about 70%
  },
};

export type SnowConfig = typeof SNOW_CONFIG;
