"use client";
import { useLocale } from "next-intl";
import { authLabelsFor } from "@bitbaum/accountkit/auth";
import { DEFAULT_ROLE } from "@/lib/auth/roles";

/**
 * Product locale adapter; controls and their states/styles belong to accountkit.
 * DJoyride says "du" in German, and a listener's page does not say that they are a customer.
 */
export function useSharedAuth() {
  const labels = authLabelsFor(useLocale(), { informal: true });
  const roles = { ...labels.account.roles, [DEFAULT_ROLE]: "" };
  return { labels: { ...labels, account: { ...labels.account, roles } } };
}
