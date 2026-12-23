// The account corner of the player: @bitbaum/accountkit's own control, mounted into
// plain files. scripts/stage.mjs bundles this to public/js/vendor/account.js.
// player/js/account.js prints the signed-out link first and hands over the words
// (window.KlangyAccount), so nothing moves when the answer arrives.
import { AccountControl, fetchAccountSummary, type AccountUser } from "@bitbaum/accountkit";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

type Summary = { signedIn: false } | { signedIn: true; user: AccountUser };
type Handed = {
  slot: HTMLElement;
  signIn: string;
  account: string;
  labels: { signIn: string; account: string; signOut: string; trigger: string; menu: string };
};

function Account({ signIn, account, labels }: Omit<Handed, "slot">) {
  const [state, setState] = useState<AccountUser | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void fetchAccountSummary<Summary>("/api/account", { signal: controller.signal }).then((s) => {
      if (s?.signedIn) setState(s.user);
    });
    return () => controller.abort();
  }, []);
  return (
    <AccountControl
      state={state}
      signIn={{ href: signIn, label: labels.signIn }}
      align="start"
      labels={{ signOut: labels.signOut, trigger: labels.trigger, menu: labels.menu }}
      groups={[{ id: "places", items: [{ id: "account", label: labels.account, href: account }] }]}
      onSignOut={async () => {
        const r = await fetch("/api/auth/sign-out", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: "{}",
        });
        if (!r.ok) throw new Error("sign-out");
        setState(null);
      }}
    />
  );
}

const handed = (window as unknown as { KlangyAccount?: Handed }).KlangyAccount;
if (handed) createRoot(handed.slot).render(<Account {...handed} />);
