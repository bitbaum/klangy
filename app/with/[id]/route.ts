import { answer, names } from "@/lib/player-page";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => names.with.map((id) => ({ id }));

/** The door to a room of people who listen together: the player, with a preview that says so. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer("with", (await params).id, "en");
}
