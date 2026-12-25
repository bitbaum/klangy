import { getLocale, getTranslations } from "next-intl/server";
import { buttonQuiet, notice } from "@/components/ui";
import { playerHome } from "@/lib/player";

/** Accounts are not switched on for this deployment. Says so, and leads somewhere. */
export async function AccountsUnavailable() {
  const t = await getTranslations("Auth");
  return (
    <div className="grid gap-4">
      <p className={notice} role="status">
        {t("unavailable")}
      </p>
      <a href={playerHome(await getLocale())} className={buttonQuiet}>
        {t("backHome")}
      </a>
    </div>
  );
}
