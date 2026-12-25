import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignInForm } from "@/components/auth/SignInForm";
import { AccountsUnavailable } from "@/components/auth/Unavailable";
import { Door } from "@/components/auth/Door";
import { getPathname, leadOn } from "@/i18n/navigation";
import { toLocale } from "@/i18n/routing";
import { signInMethods } from "@/lib/auth/methods";
import { authStatus } from "@/lib/auth/server";
import { getSession } from "@/lib/auth/session";
import { mailConfigured } from "@/lib/mail";
import { afterSignIn, ROUTES } from "@/lib/routes";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations({ locale: toLocale((await params).locale), namespace: "Auth" });
  return { title: t("signIn"), robots: { index: false } };
}

export default async function SignInPage({ params, searchParams }: Props) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  const query = await searchParams;
  const next = afterSignIn(query.next, locale);

  if (await getSession()) leadOn(next);

  return (
    <Door title={t("signIn")} second={t("signInSecond")} lead={t("signInLead")}>
      {authStatus().ready ? (
        <SignInForm
          methods={signInMethods(process.env, mailConfigured())}
          next={next}
          signInPath={getPathname({ href: ROUTES.signIn, locale })}
          initialError={Boolean(query.error)}
        />
      ) : (
        <AccountsUnavailable />
      )}
    </Door>
  );
}
