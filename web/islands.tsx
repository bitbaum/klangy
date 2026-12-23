// What the fleet's shared React pieces add to the player's plain files, in one bundle
// (one copy of React): scripts/stage.mjs builds this to public/js/vendor/islands.js,
// and player/js/account.js loads it on the web only.
import { mountAccount, type HandedAccount } from "./account";
import { mountSay, type HandedSay } from "./say";

const handed = window as unknown as { KlangyAccount?: HandedAccount; KlangySay?: HandedSay };
if (handed.KlangyAccount) mountAccount(handed.KlangyAccount);
if (handed.KlangySay) mountSay(handed.KlangySay);
