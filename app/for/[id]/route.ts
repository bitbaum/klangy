import { answer, names } from "@/lib/player-page";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => names.for.map((id) => ({ id }));

/** A playlist that was sent to somebody: the player, with a preview that says so. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer("for", (await params).id, "en");
}
