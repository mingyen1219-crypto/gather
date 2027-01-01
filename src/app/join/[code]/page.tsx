import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CIRCLE_THEMES } from "@/lib/themes";
import JoinCircleButton from "./JoinCircleButton";
import { Users, ArrowLeft, Sparkles } from "lucide-react";

export default async function JoinInvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim().toUpperCase();
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] bg-fixed flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white/90 backdrop-blur-md rounded-3xl p-8 shadow-sm border border-white/80 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#dbeafe] text-2xl flex items-center justify-center mx-auto">
            🕯️
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#2563eb]">
            Circle Invitation
          </p>
          <h1 className="font-serif-editorial text-3xl text-[#0f172a] mt-1">
            You’re invited to Gather
          </h1>
          <p className="text-sm text-[#64748b] mt-3 leading-relaxed">
            A friend shared invite code{" "}
            <span className="font-mono font-semibold px-2 py-0.5 rounded-md bg-[#e0f2fe] text-[#0f172a]">
              {cleanCode}
            </span>{" "}
            with you. Sign in or create an account to preview and join the
            circle!
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(`/join/${cleanCode}`)}`}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-sm transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>Sign in to Join Circle</span>
          </Link>
        </div>
      </div>
    );
  }

  const { data: previewRows, error } = await supabase.rpc(
    "preview_circle_invite",
    {
      p_code: cleanCode,
    }
  );

  const preview = previewRows?.[0];

  if (error || !preview) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] bg-fixed flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white/90 backdrop-blur-md rounded-3xl p-8 shadow-sm border border-white/80 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FDF0ED] text-2xl flex items-center justify-center mx-auto">
            🧭
          </div>
          <h1 className="font-serif-editorial text-2xl text-[#0f172a] mt-4">
            Invite code not found
          </h1>
          <p className="text-sm text-[#64748b] mt-2">
            We couldn’t find a friend circle matching{" "}
            <span className="font-mono font-semibold">{cleanCode}</span>. Double
            check the link or ask your friend for a fresh invite code.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#2563eb] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to your circles</span>
          </Link>
        </div>
      </div>
    );
  }

  if (preview.already_member) {
    redirect(`/circles/${preview.circle_id}`);
  }

  const theme = CIRCLE_THEMES[preview.cover_theme] || CIRCLE_THEMES.terracotta;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] bg-fixed flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white/90 backdrop-blur-md rounded-3xl overflow-hidden shadow-md border border-white/80">
        <div
          className={`bg-gradient-to-br ${theme.bannerBg} p-8 text-white text-center`}
        >
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 text-3xl flex items-center justify-center mx-auto shadow-sm">
            {preview.emoji}
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-white/80">
            You’ve Been Invited
          </p>
          <h1 className="font-serif-editorial text-3xl mt-1">{preview.name}</h1>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/20 text-xs font-medium">
            <Users className="w-3.5 h-3.5" />
            <span>
              {preview.member_count}{" "}
              {Number(preview.member_count) === 1 ? "friend" : "friends"} inside
            </span>
          </div>
        </div>

        <div className="p-7 text-center">
          {preview.description ? (
            <p className="text-sm text-[#475569] leading-relaxed">
              “{preview.description}”
            </p>
          ) : (
            <p className="text-sm text-[#475569]">
              Join this circle to answer weekly questions and share everyday
              photos & memories together.
            </p>
          )}

          <div className="mt-6">
            <JoinCircleButton code={cleanCode} buttonClass={theme.buttonBg} />
          </div>

          <Link
            href="/"
            className="mt-4 inline-block text-xs font-medium text-[#64748b] hover:text-[#0f172a]"
          >
            Return home instead
          </Link>
        </div>
      </div>
    </div>
  );
}
