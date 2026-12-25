import { describe, expect, it } from "vitest";
import { afterSignIn } from "./routes";

describe("where signing in leads", () => {
  // /de became /de/de and /piece/x became /en/piece/x: both are nowhere
  it.each(["/", "/de", "/es#mix", "/#make", "/piece/satie-gymnopedie-1", "/fr/by/satie?at=1"])(
    "back to the player at %s",
    (next) => {
      expect(afterSignIn(next, "de")).toBe(next);
      expect(afterSignIn(next, "en")).toBe(next);
    },
  );

  it("to a page beside the player, in the reader's language", () => {
    expect(afterSignIn("/account", "fr")).toBe("/fr/account");
    expect(afterSignIn("/de/account?x=1", "en")).toBe("/de/account?x=1");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "",
    null,
    undefined,
  ])("never to %s, but to the music", (next) => {
    expect(afterSignIn(next, "en")).toBe("/");
    expect(afterSignIn(next, "de")).toBe("/de");
  });
});
