"use client";

import { useEffect } from "react";
import { ENTERED, frontDoor } from "@/lib/player";

/**
 * Going in. The page /about is also what a first visitor sees at the player's
 * own address (proxy.ts). A link from there into the player leads to the same
 * address, so the browser would stay where it is: this remembers that somebody
 * went in, and loads the address again. Shows nothing.
 */
export function Enter() {
  useEffect(() => {
    const here = () =>
      frontDoor({ pathname: location.pathname, search: location.search, entered: false }) !== null;
    const enter = () => {
      document.cookie = `${ENTERED}=1; path=/; max-age=31536000; samesite=lax`;
    };
    // somebody came with a place in their hand (/#mix): that is where they want to be
    if (here() && location.hash) {
      enter();
      location.reload();
      return;
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.origin !== location.origin) return;
      if (frontDoor({ pathname: a.pathname, search: a.search, entered: false }) === null) return;
      enter();
      // the same address shows another page now, and the browser does not know
      if (here() && a.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "")) {
        e.preventDefault();
        location.assign(a.href);
        if (a.hash) location.reload();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
