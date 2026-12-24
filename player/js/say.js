// The sentence boxes get a microphone. On the web the box a person sees is
// @bitbaum/chatkit's (web/say.tsx): it listens in the browser where that works and
// otherwise records and lets this server write it down. The plain boxes stay in the
// page and stay the truth, so from a computer's own disk and in a phone app,
// where there is no such server, everything is as it was.
onPage(() => {
  if (!OWN_PAGES) return;
  const boxFor = (input) => {
    if (!input) return null;
    const slot = document.createElement("div");
    slot.className = "say-box"; slot.hidden = true;
    input.before(slot);
    const label = input.getAttribute("aria-label") || $(`label[for="${input.id}"]`)?.textContent || $("#" + (input.getAttribute("aria-labelledby") || "x"))?.textContent || input.placeholder;
    return { input, slot, label: label.trim() };
  };
  const boxes = ["#ask-q", "#st-q", "#st-c"].map((id) => boxFor($(id))).filter(Boolean);
  if (!boxes.length) return;
  window.KlangySay = {
    boxes,
    /** A box drawn later than this (the two in Mix). */
    add(input) { const box = boxFor(input); if (!box) return; if (this.mount) this.mount(box); else boxes.push(box); },
    transcribeUrl: "/api/transcribe",
    labels: {
      voice: t("Say it instead of typing"), voiceStop: t("Stop recording"), cancelRecording: t("Cancel the recording"), confirmRecording: t("Done, use what I said"),
      listening: t("Listening…"), transcribing: t("Writing it down…"), dismiss: t("Close"), retryTake: t("Try again"),
      dictation: {
        mic: t("The microphone is blocked. Allow it for this site and try again."), silence: t("Nothing was heard. Try again, a little closer to the microphone."),
        unavailable: t("Speaking is not available right now. Type instead, or try again later."), signIn: t("Sign in to speak instead of typing."),
        busy: t("Too many people are speaking right now. Try again in a moment."), fileTooLarge: t("That recording is too long to write down here."),
      },
    },
  };
});
