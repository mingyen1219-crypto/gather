import { createClient } from "@/lib/supabase/server";
import type { InviteTeaser } from "@/lib/database.types";
import LoginClient from "@/components/LoginClient";

function extractInviteCode(nextPath: string): string | null {
  if (!nextPath.startsWith("/join/")) return null;
  const raw = nextPath.slice("/join/".length).split(/[/?#]/)[0] || "";
  const clean = decodeURIComponent(raw).trim().toUpperCase();
  return clean || null;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next || "/";
  const initialError = params.error || null;
  const inviteCode = extractInviteCode(nextPath);

  let inviteTeaser: InviteTeaser | null = null;
  let hostName: string | null = null;

  if (inviteCode) {
    try {
      const supabase = await createClient();
      const [{ data: hostData, error: hostErr }, { data: teaserData, error: teaserErr }] =
        await Promise.all([
          supabase.rpc("get_invite_host_name", {
            p_invite_code: inviteCode,
          }),
          supabase.rpc("get_public_invite_teaser", {
            p_code: inviteCode,
          }),
        ]);

      if (!hostErr && typeof hostData === "string" && hostData.trim()) {
        hostName = hostData.trim();
      }
      if (!teaserErr && teaserData && teaserData[0]) {
        inviteTeaser = teaserData[0];
      }
    } catch {
      // Gracefully render the VIP ticket shell even before the SQL migration is run
    }
  }

  return (
    <LoginClient
      nextPath={nextPath}
      initialError={initialError}
      inviteCode={inviteCode}
      inviteTeaser={inviteTeaser}
      hostName={hostName}
    />
  );
}
