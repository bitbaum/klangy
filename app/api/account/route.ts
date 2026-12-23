import { getSession } from "@/lib/auth/session";

/**
 * GET /api/account — who is signed in, for the player.
 *
 * The player is plain files, so that the same ones run on a desktop and in a
 * phone app; it cannot read a session while it is rendered. It asks here and
 * mounts @bitbaum/accountkit's control with the answer (web/account.tsx).
 * Nothing but a name and a picture leaves the server.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession().catch(() => null);
  const user = session?.user;
  return Response.json(
    user
      ? { signedIn: true, user: { name: user.name, email: user.email, image: user.image ?? null } }
      : { signedIn: false },
    { headers: { "Cache-Control": "no-store" } },
  );
}
