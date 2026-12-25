// The page keeps the visitor's hour: dawn, day, dusk or night,
// from the real sun over the place guessed from the time zone. ?at=<ISO time> overrides it.
// Runs in <head>, before the first paint, so the page never flashes the wrong light. The pages beside the player use it
// too (app/[locale]/layout.tsx); `dark` is what the shared components of those pages go by.
(function theme() {
  const root = document.documentElement;
  const GROUND = { dawn: "#07080f", day: "#eef2f7", dusk: "#09070e", night: "#040405" };
  function apply() {
    const m = siteMoment(), p = phaseAt(m.date, guessPlace());
    root.dataset.phase = p.phase;
    root.classList.toggle("dark", p.phase !== "day");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", GROUND[p.phase]);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", p.phase === "day" ? "light" : "dark");
    return m.fixed;
  }
  const fixed = apply();
  // a page left open turns with the day; checked every five minutes, which is plenty for twilight
  if (!fixed) setInterval(apply, 300000);
})();
