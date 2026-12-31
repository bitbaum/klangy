import { PLAYER_LANGUAGES } from "@/lib/player";
import { answer, names } from "@/lib/player-page";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  PLAYER_LANGUAGES.flatMap((locale) => names.with.map((id) => ({ locale, id })));

type Params = { params: Promise<{ locale: string; id: string }> };

export async function GET(_: Request, { params }: Params) {
  const { locale, id } = await params;
  return answer("with", id, locale);
}
