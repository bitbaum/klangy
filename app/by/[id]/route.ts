import { answer, names } from "@/lib/player-page";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => names.by.map((id) => ({ id }));

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer("by", (await params).id, "en");
}
