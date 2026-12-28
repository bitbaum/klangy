// How well a piece suits the hour and the season, by its mood: 1 is as well as any. The player draws by it (js/music.js), and
// so does the list for the Tlonix desktop (scripts/worlds.mjs), so there is one opinion about what belongs to a night.
globalThis.KlangyOdds = function odds(mood, { time, season }) {
  let w = 1;
  const at = (m, k) => { if (mood === m) w *= k; };
  if (time === "night") { at("Night", 2.6); at("Deep", 2); }
  if (time === "evening") { at("Night", 1.7); at("Deep", 1.6); }
  if (time === "morning") at("Morning", 3);
  if (time === "day") { at("Morning", 1.8); at("Rain", 1.2); }
  if (season === "winter") { at("Deep", 1.3); at("Night", 1.2); }
  if (season === "autumn") at("Rain", 1.3);
  if (season === "spring" || season === "summer") at("Morning", 1.25);
  return w;
};
