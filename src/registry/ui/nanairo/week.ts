export interface Picture {
  src: string;
  title: string;
  /** The top of the picture is too bright for a white clock. */
  darkClock?: boolean;
}

export interface Day {
  id: string;
  name: string;
  kanji: string;
  sign: string;
  text: string;
  color: string;
  ink: string;
  pictures: Picture[];
}

const INK = "#1d1547";
const CREAM = "#fff4ea";

const picture = (name: string, title: string, darkClock?: boolean): Picture => ({
  src: `/demo/nanairo/${name}.webp`,
  title,
  darkClock,
});

// Monday first. Light and dark days alternate, so every change of day is a clear one.
export const WEEK: Day[] = [
  {
    id: "monday",
    name: "Monday",
    kanji: "月",
    sign: "Moon day",
    text: "A thin moon by a tower, a dark wood and an empty bridge. The week starts quietly.",
    color: "#dcdce4",
    ink: INK,
    pictures: [
      picture("crescent-tower", "Crescent moon"),
      picture("winter-woods", "Winter woods"),
      picture("empty-bridge", "Empty bridge", true),
      picture("rainy-street", "Rainy street"),
    ],
  },
  {
    id: "tuesday",
    name: "Tuesday",
    kanji: "火",
    sign: "Fire day, for Mars",
    text: "Mars is the fire star. Fireworks over a bridge, a red sun and a peak that glows.",
    color: "#b5121f",
    ink: CREAM,
    pictures: [
      picture("fireworks-bridge", "Fireworks"),
      picture("sandstone", "Sandstone"),
      picture("red-peak", "Red peak"),
      picture("red-steel", "Red steel"),
      picture("red-sun", "Red sun"),
    ],
  },
  {
    id: "wednesday",
    name: "Wednesday",
    kanji: "水",
    sign: "Water day, for Mercury",
    text: "Mercury is the water star. Steps into the sea, a lake under snow and a glacier.",
    color: "#a6cbee",
    ink: INK,
    pictures: [
      picture("marina-steps", "Marina steps"),
      picture("behind-the-falls", "Under the falls", true),
      picture("snow-lake", "Snow lake"),
      picture("glacier", "Glacier"),
    ],
  },
  {
    id: "thursday",
    name: "Thursday",
    kanji: "木",
    sign: "Wood day, for Jupiter",
    text: "Jupiter is the wood star. Bamboo, a tall waterfall and a bridge in the trees.",
    color: "#47702c",
    ink: CREAM,
    pictures: [
      picture("bamboo", "Bamboo"),
      picture("falls-bridge", "Bridge over the falls"),
      picture("tree-bridge", "Bridge in the trees", true),
    ],
  },
  {
    id: "friday",
    name: "Friday",
    kanji: "金",
    sign: "Gold day, for Venus",
    text: "Venus is the gold star. Golden leaves, a golden station and a sea of clouds.",
    color: "#f7a13d",
    ink: INK,
    pictures: [
      picture("autumn-trail", "Autumn trail"),
      picture("lake-bench", "Bench by the lake"),
      picture("grand-central", "Grand Central"),
      picture("cloud-sea", "Sea of clouds", true),
      picture("autumn-road", "Autumn road"),
    ],
  },
  {
    id: "saturday",
    name: "Saturday",
    kanji: "土",
    sign: "Earth day, for Saturn",
    text: "Saturn is the earth star. Violet mountains, a purple bay and a sky full of stars.",
    color: "#5b4fa8",
    ink: CREAM,
    pictures: [
      picture("violet-peaks", "Violet peaks", true),
      picture("milky-way", "Milky Way"),
      picture("purple-dome", "Purple dome"),
      picture("purple-bay", "Purple bay"),
    ],
  },
  {
    id: "sunday",
    name: "Sunday",
    kanji: "日",
    sign: "Sun day",
    text: "A new sun, pink hills and blossom by a tower. Sit back, the week is done.",
    color: "#f3b6c1",
    ink: INK,
    pictures: [
      picture("sunrise", "Sunrise"),
      picture("pink-hills", "Pink hills", true),
      picture("pink-cloud", "Pink cloud"),
      picture("pink-bridge", "Pink bay", true),
      picture("blossom-tower", "Blossom tower", true),
    ],
  },
];

export const PICTURES = WEEK.flatMap((day) => day.pictures.map((shot) => ({ ...shot, day })));

/** Today's place in WEEK. Date counts from Sunday, WEEK from Monday. */
export const todayIndex = () => (new Date().getDay() + 6) % 7;
