// The account corner. On the web the player has a server behind it that knows who is signed in;
// the control itself is @bitbaum/accountkit's (js/vendor/islands.js, from web/account.tsx).
// From a computer's own disk, and in a phone app, there is no such server: the corner stays empty.
onPage((signal) => {
  const slot = $("#ma-acct");
  if (!slot || !OWN_PAGES) return;
  // the pages about the account speak three of the player's five languages
  const speak = { de: "de", fr: "fr" }[LANG] || "en";
  const signIn = `/${speak}/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`;
  const labels = { signIn: t("Sign in"), account: t("Your account"), signOut: t("Sign out"), trigger: t("Account: {name}"), menu: t("Account") };
  // the signed-out state as accountkit prints it, so nothing moves when the control takes over
  const a = document.createElement("a");
  a.className = "acct-signin"; a.href = signIn; a.textContent = labels.signIn;
  slot.replaceChildren(a);
  slot.hidden = false;
  window.KlangyAccount = { slot, signIn, account: `/${speak}/account`, labels };
  // on a phone the corner floats over the page: it steps aside once a person reads on
  const main = $("#main");
  main?.addEventListener("scroll", () => slot.classList.toggle("away", main.scrollTop > 24), { passive: true, signal });
  const more = $("#ma-more");
  if (more) { $$("[data-more]", more).forEach((x) => { x.href = `/${speak}/${x.dataset.more}`; }); more.hidden = false; }
  const s = document.createElement("script");
  s.src = new URL("js/vendor/islands.js", document.baseURI).href; s.defer = true;
  document.head.append(s);
});
