import type { ArcWavePerson } from "./ui/arc-wave";

// The cards in the Arc Wave preview: twenty buildings with where or when they were seen,
// cropped to the card's shape (public/demo/arc-wave) and ordered so neighbours
// contrast. Preview only.
export const arcWaveTeam: ArcWavePerson[] = [
  ["golden-arcade", "Golden arcade", "Late sun"],
  ["twin-towers", "Two towers", "Looking up"],
  ["white-rotunda", "White rotunda", "Under the skylight"],
  ["metal-folds", "Metal folds", "Seattle"],
  ["geometric-dome", "Geometric dome", "Madrid"],
  ["venice-canal", "Quiet canal", "Venice"],
  ["tunnel-stairs", "Tunnel stairs", "Going up"],
  ["empire-state", "Empire State Building", "New York"],
  ["white-fins", "White fins", "Midday"],
  ["galleria", "Glass roof", "The inner court"],
  ["dark-tower", "Dark tower", "Barcelona"],
  ["toulouse-dome", "Hôpital de La Grave", "Toulouse"],
  ["neon-windows", "Coloured windows", "Morning"],
  ["milan-balconies", "Balconies", "Milan"],
  ["old-castle", "Old castle", "Before rain"],
  ["st-pauls", "St Paul’s Cathedral", "London"],
  ["holy-sepulchre", "Church dome", "Through the leaves"],
  ["lower-manhattan", "Lower Manhattan", "New York"],
  ["station-stairs", "Station stairs", "Sunset"],
  ["great-hall", "The great hall", "London"],
].map(([id, name, role]) => ({ id, name, role, image: `/demo/arc-wave/${id}.webp` }));
