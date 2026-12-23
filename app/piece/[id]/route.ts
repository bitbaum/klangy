import { answer, names } from "@/lib/player-page";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => names.piece.map((id) => ({ id }));

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer("piece", (await params).id, "en");
}
