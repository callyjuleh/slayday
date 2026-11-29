// Anong style ang bagay sa bawat activity
export const ACTIVITIES = {
  "Class day": ["Casual"],
  "Presentation": ["Formal"],
  "Hangout": ["Casual", "Streetwear"],
  "Study session": ["Casual"],
  "Formal event": ["Formal"],
  "Sports / PE": ["Sporty"],
};

const HOT_WORDS = ["shorts", "tank", "sleeveless", "dress", "skirt", "tee", "t-shirt", "crop", "linen", "sandals", "slides"];
const COLD_WORDS = ["jacket", "hoodie", "sweater", "cardigan", "coat", "jeans", "pants", "trousers", "long sleeve", "jogger", "sweatshirt", "boots"];
const RAIN_OUTERWEAR = ["jacket", "raincoat", "windbreaker", "waterproof", "hoodie"];
const RAIN_SHOES = ["sneakers", "boots", "closed", "waterproof"];
const OPEN_SHOES = ["sandals", "slides", "flip"];

function hasWord(text, words) {
  return words.some((word) => text.includes(word));
}

// Pagtukoy kung anong klase ng panahon ang araw na yan
export function getWeatherProfile(day) {
  const rainy = day.rainy || day.rainChance >= 50;
  let temp = "mild";
  if (day.max >= 32) temp = "hot";
  else if (day.max < 26) temp = "cool";
  return { temp, rainy };
}

function score(item, profile, preferredStyles) {
  const text = `${item.name} ${item.style || ""}`.toLowerCase();
  let s = 0;

  if (profile.temp === "hot") {
    if (hasWord(text, HOT_WORDS)) s += 2;
    if (hasWord(text, COLD_WORDS)) s -= 2;
  }
  if (profile.temp === "cool") {
    if (hasWord(text, COLD_WORDS)) s += 2;
    if (hasWord(text, HOT_WORDS)) s -= 1;
  }
  if (profile.rainy) {
    if (item.type === "Outerwear" && hasWord(text, RAIN_OUTERWEAR)) s += 2;
    if (item.type === "Shoes") {
      if (hasWord(text, RAIN_SHOES)) s += 1;
      if (hasWord(text, OPEN_SHOES)) s -= 3;
    }
    if (item.type === "Accessory" && text.includes("umbrella")) s += 3;
  }
  if (preferredStyles.includes(item.style)) s += 2;

  return s;
}

function pickBest(items, type, profile, preferredStyles, offset) {
  const candidates = items.filter((i) => i.type === type && i.status === "clean");
  if (candidates.length === 0) return null;

  const ranked = [...candidates].sort(
    (a, b) => score(b, profile, preferredStyles) - score(a, profile, preferredStyles)
  );
  return ranked[offset % ranked.length];
}

function getTip(profile) {
  if (profile.rainy) return "Rain is likely. Bring outerwear and wear closed shoes.";
  if (profile.temp === "hot") return "It will be hot. Choose light, breathable clothes.";
  if (profile.temp === "cool") return "It will be cool. Layer up with a jacket or hoodie.";
  return "Comfortable weather. Any casual outfit works.";
}

// day = isang item mula sa weather.daily
// options = { activity, offset }
export function getWeatherOutfit(day, items, options = {}) {
  const { activity = null, offset = 0 } = options;
  const preferredStyles = ACTIVITIES[activity] || [];
  const profile = getWeatherProfile(day);

  const types = ["Top", "Bottom", "Shoes"];
  if (profile.rainy || profile.temp === "cool") types.push("Outerwear");

  const picks = types.map((type) => ({
    type,
    item: pickBest(items, type, profile, preferredStyles, offset),
  }));

  if (profile.rainy) {
    const umbrella = items.find(
      (i) =>
        i.type === "Accessory" &&
        i.status === "clean" &&
        i.name.toLowerCase().includes("umbrella")
    );
    if (umbrella) picks.push({ type: "Accessory", item: umbrella });
  }

  return { profile, tip: getTip(profile), picks };
}