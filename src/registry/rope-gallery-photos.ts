import type { RopePhoto, RopeSection } from "./ui/rope-gallery";

// The photos in the Rope Gallery preview (public/demo/rope-gallery). Preview only.
const photo = (file: string, title: string, note: string, text: string, ...facts: [string, string][]): RopePhoto => ({
  src: `/demo/rope-gallery/${file}.webp`, title, note, text, facts,
});

export const ropeSections: RopeSection[] = [
  {
    name: "Coast",
    title: "Where the land runs out",
    text: "Nine from the edge of the sea. Take one down for a closer look.",
    photos: [
      photo("black-sand", "Black sand", "Early light", "The sea comes in white over sand the colour of coal.", ["Light", "First of the day"], ["Look for", "The line of foam"]),
      photo("umbrellas", "Yellow umbrellas", "Cocoa Beach, Florida", "From up here a day at the beach is a pattern of dots.", ["Seen from", "Above"], ["Look for", "The blue ones"]),
      photo("sea-wall", "The sea wall", "Bondi, Sydney", "Two swimmers wait for the wave that has just gone over the wall.", ["Place", "Bondi Icebergs"], ["Water", "Cold"]),
      photo("west-cove", "The long cove", "Late afternoon", "One curve of sand, and hardly anyone on it.", ["Light", "Low sun"], ["Look for", "The rocks at the end"]),
      photo("sea-lane", "The lane to the sea", "Afternoon", "Walk down the shade and the water is right there.", ["Light", "Shade"], ["Look for", "The strip of blue"]),
      photo("sea-arch", "Through the arch", "Low water", "Wait long enough and a boat crosses the gap.", ["Light", "Grey sky"], ["Look for", "The boat"]),
      photo("cap-de-barbaria", "Cap de Barbaria", "Formentera, Spain", "The road ends at this lighthouse, and so does the island.", ["Light", "Dusk"], ["Look for", "The lamp, just lit"]),
      photo("full-beach", "Everyone came", "Bondi, Sydney", "No two people on this beach are doing the same thing.", ["Light", "Full sun"], ["Look for", "The surfboards"]),
      photo("lifeguard", "Off duty", "Brandons Beach, Barbados", "A wooden tower, a strip of sea and nobody to watch.", ["Light", "Noon"], ["Look for", "The horizon"]),
    ],
  },
  {
    name: "Mountains",
    title: "Up where it is quiet",
    text: "Seven walks, from a green hill to a wall of ice.",
    photos: [
      photo("larches", "Larches", "First days of autumn", "The trees turn gold all at once, and the lake shows them twice.", ["Season", "Autumn"], ["Look for", "The mist behind"]),
      photo("hill-cabin", "The cabin", "Above the valley", "Nobody lives here now. The view stayed.", ["Season", "Summer"], ["Look for", "The cliffs"]),
      photo("ice-climber", "One red jacket", "Bridal Veil Falls", "A frozen waterfall, and one person halfway up it.", ["Season", "Winter"], ["Look for", "The rope"]),
      photo("mist-lake", "Mist mountain", "China", "The peak shows for a minute, then the cloud takes it back.", ["Light", "Overcast"], ["Look for", "The reflection"]),
      photo("ethiopian-road", "The long road", "Ethiopia", "It follows the ridge, because the ridge was there first.", ["Light", "Haze"], ["Look for", "The last bend"]),
      photo("clear-lake", "Clear lake", "Midday", "So clear that you can count the stones on the bottom.", ["Season", "Summer"], ["Look for", "The far shore"]),
      photo("bunderspitz", "Bunderspitz", "Switzerland", "Fog climbs one side while the sun holds the other.", ["Place", "The Alps"], ["Look for", "Fresh snow"]),
    ],
  },
  {
    name: "City",
    title: "Streets, mostly empty",
    text: "Five taken when the streets had room to breathe.",
    photos: [
      photo("new-york-minute", "A New York minute", "New York", "One avenue, straight on until it disappears.", ["Seen from", "High up"], ["Look for", "The lit windows"]),
      photo("canary-wharf", "Good shoes", "Canary Wharf, London", "Wet stone makes a second person out of the first.", ["Weather", "Just rained"], ["Look for", "The reflection"]),
      photo("brick-bicycle", "Last light", "Five minutes of sun", "The sun finds this wall once a day, and the bicycle knows it.", ["Light", "Evening"], ["Look for", "The shadow of a tree"]),
      photo("black-streets", "Wet street", "After the rain", "The towers keep the morning out for as long as they can.", ["Weather", "Rain"], ["Look for", "The one car"]),
      photo("barcelona", "White lines", "Barcelona", "A building that looks drawn by hand, with one very long pen.", ["Place", "Barcelona"], ["Look for", "Two lines that meet"]),
    ],
  },
  {
    name: "Doors",
    title: "Knock before you enter",
    text: "Seven doors and windows, each in its own colour.",
    photos: [
      photo("blue-door", "Number 38", "Morning", "Pale blue paint that has met a lot of keys.", ["Colour", "Blue on yellow"], ["Look for", "The handle"]),
      photo("ivy-door", "The garden shed", "Early autumn", "The ivy is in no hurry, and it is winning.", ["Colour", "Dark red"], ["Look for", "The steps"]),
      photo("red-door", "Red door", "Noon", "One red door, and a red line to lead you to it.", ["Colour", "Red on cream"], ["Look for", "The arch"]),
      photo("gable-window", "Under the gable", "Afternoon", "A blue curtain, closed, in a house shaped like a tent.", ["Colour", "Blue and oak"], ["Look for", "The point of the roof"]),
      photo("ivy-windows", "Ivy wall", "Autumn", "For a few weeks the whole house turns red.", ["Colour", "Rust"], ["Look for", "The leaves on the ground"]),
      photo("white-window", "One young tree", "Spring", "A white wall, a white window and the first green of the year.", ["Colour", "White"], ["Look for", "The trunk"]),
      photo("paris-window", "Open window", "Paris", "Nobody has made the bed yet, and nobody will.", ["Colour", "Grey"], ["Look for", "The flower boxes"]),
    ],
  },
];
