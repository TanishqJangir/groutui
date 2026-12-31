import type { RopePhoto, RopeSection } from "./ui/rope-gallery";

// The photos in the Rope Gallery preview, from the portrait samples. Preview only.
const photo = (file: string, title: string, note: string, text: string, ...facts: [string, string][]): RopePhoto => ({
  src: `/sample/portrait/${file}.webp`, title, note, text, facts,
});

export const ropeSections: RopeSection[] = [
  {
    name: "One Piece",
    title: "Pirates, and one Marine",
    text: "Nine faces from the Grand Line. Take one down for a closer look.",
    photos: [
      photo("red/luffy1", "Luffy", "Captain", "Ate the wrong fruit as a boy, borrowed a straw hat, and has been sailing to become King of the Pirates ever since.", ["Crew", "Straw Hat Pirates"], ["Power", "Gum-Gum Fruit"], ["Weakness", "The sea, and meat"]),
      photo("green/zoro2", "Zoro", "Swordsman", "The first to join. He means to be the greatest swordsman alive, if he can find the way there.", ["Crew", "Straw Hat Pirates"], ["Style", "Three Sword Style"], ["Weakness", "Directions"]),
      photo("orange/nami1", "Nami", "Navigator", "Reads the weather before it happens, and is drawing a map of the whole world.", ["Crew", "Straw Hat Pirates"], ["Weapon", "Clima-Tact"], ["Weakness", "Treasure"]),
      photo("orange/sanji1", "Sanji", "Cook", "Fights only with his legs, because a cook's hands are for cooking.", ["Crew", "Straw Hat Pirates"], ["Style", "Black Leg"], ["Dream", "The All Blue"]),
      photo("purple/robin1", "Robin", "Archaeologist", "The last scholar of Ohara, and the only one left who can read the ancient stones.", ["Crew", "Straw Hat Pirates"], ["Power", "Flower-Flower Fruit"], ["Dream", "The true history"]),
      photo("red/ace3", "Ace", "Division commander", "Luffy's sworn brother. He went to sea first, and set most of it on fire.", ["Crew", "Whitebeard Pirates"], ["Power", "Flame-Flame Fruit"], ["Known as", "Fire Fist"]),
      photo("pink/shanks1", "Shanks", "Captain", "He gave a boy his straw hat, and an arm to keep him from a sea monster.", ["Crew", "Red Hair Pirates"], ["Power", "Haki"], ["Known as", "Red-Haired Shanks"]),
      photo("white/garp1", "Garp", "Vice admiral", "Luffy's grandfather, on the other side of the law. Throws cannonballs by hand.", ["Serves", "The Marines"], ["Power", "His bare fists"], ["Known as", "The Hero of the Marines"]),
      photo("pink/doflamingo1", "Doflamingo", "Captain", "Pulls the strings of a whole kingdom, in a coat of pink feathers.", ["Crew", "Donquixote Pirates"], ["Power", "String-String Fruit"], ["Known as", "Heavenly Demon"]),
    ],
  },
  {
    name: "Demon Slayer",
    title: "Those who breathe, and those who bite",
    text: "Swordsmen on one side of the night, demons on the other.",
    photos: [
      photo("yellow/zenetsu2", "Zenitsu", "Demon Slayer", "Afraid of everything while he is awake. Asleep, he is faster than anyone can see.", ["Side", "Demon Slayer Corps"], ["Style", "Thunder Breathing"]),
      photo("orange/rengoku1", "Rengoku", "Flame Hashira", "Loud, warm and never in doubt. He lost no passenger on the Mugen Train.", ["Side", "Demon Slayer Corps"], ["Style", "Flame Breathing"]),
      photo("blue/myst1", "Muichiro", "Mist Hashira", "Became a Hashira two months after he first picked up a sword.", ["Side", "Demon Slayer Corps"], ["Style", "Mist Breathing"], ["Age", "14"]),
      photo("girls/shinobu1", "Shinobu", "Insect Hashira", "Not strong enough to cut off a demon's head, so she made a poison that does the work.", ["Side", "Demon Slayer Corps"], ["Style", "Insect Breathing"]),
      photo("red/yurichi1", "Yoriichi", "The first Sun Breather", "Every breathing style comes from his. The demon king still fears his earrings.", ["Side", "Demon Slayer Corps"], ["Style", "Sun Breathing"]),
      photo("black/kakushibo1", "Kokushibo", "Upper Rank One", "Yoriichi's twin. He became a demon to have the time to catch up with his brother.", ["Side", "Twelve Kizuki"], ["Style", "Moon Breathing"]),
      photo("grey/akaza1", "Akaza", "Upper Rank Three", "Offers every strong opponent eternal life, and takes a no badly.", ["Side", "Twelve Kizuki"], ["Art", "Destructive Death"]),
    ],
  },
  {
    name: "Naruto",
    title: "The village, and who left it",
    text: "Five shinobi, two of them on the wrong side of the wall.",
    photos: [
      photo("orange/naruto1", "Naruto", "Leaf Village", "Nobody wanted him near, so he decided to become the one they all look up to.", ["Clan", "Uzumaki"], ["Known for", "Rasengan"]),
      photo("white/itachi1", "Itachi", "Akatsuki", "He let his little brother hate him, and never said why.", ["Clan", "Uchiha"], ["Eyes", "Mangekyo Sharingan"]),
      photo("girls/hinata2", "Hinata", "Leaf Village", "Quiet, until someone she loves is in trouble.", ["Clan", "Hyuga"], ["Eyes", "Byakugan"]),
      photo("red/madara1", "Madara", "Uchiha founder", "Helped to found the Leaf Village, then came back to end it.", ["Clan", "Uchiha"], ["Eyes", "Rinnegan"]),
      photo("yellow/sunate1", "Tsunade", "Fifth Hokage", "The best healer there is, and the worst gambler.", ["Clan", "Senju"], ["Known for", "Medical ninjutsu"]),
    ],
  },
  {
    name: "Everyone else",
    title: "Worth a peg of their own",
    text: "One from each of the shows we could not leave out.",
    photos: [
      photo("orange/dog1", "Ichigo", "Bleach", "Always saw ghosts. Then one evening he was given a sword for it.", ["Role", "Substitute Soul Reaper"], ["Sword", "Zangetsu"]),
      photo("blue/kilua1", "Killua", "Hunter × Hunter", "Raised to be an assassin, and left home to have a friend.", ["Family", "Zoldyck"], ["Known for", "Lightning Nen"]),
      photo("red/goku1", "Goku", "Dragon Ball", "Came from space, grew up in the woods, and only ever wanted a good fight.", ["People", "Saiyan"], ["Known for", "Kamehameha"]),
      photo("grey/yami1", "Yami", "Black Clover", "Leads the worst squad in the kingdom, and tells them to go past their limits right now.", ["Role", "Captain, Black Bulls"], ["Magic", "Dark"]),
      photo("red/saitama1", "Saitama", "One-Punch Man", "Trained until his hair fell out. Now every fight ends too soon.", ["Role", "Hero, for fun"], ["Known for", "One punch"]),
      photo("girls/unahane1", "Unohana", "Bleach", "The kindest voice in the Soul Society. Nobody dares to talk back to it.", ["Role", "Captain, Squad 4"], ["Sword", "Minazuki"]),
      photo("white/jinwoo1", "Jinwoo", "Solo Leveling", "The weakest hunter of all, until he was the only one who could level up.", ["Role", "Shadow Monarch"], ["Known for", "Shadow army"]),
    ],
  },
];
