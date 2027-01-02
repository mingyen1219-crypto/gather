"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { InviteTeaser } from "@/lib/database.types";
import { CIRCLE_THEMES, getSafeCoverUrl } from "@/lib/themes";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
  Lock,
  MessageCircleHeart,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";

const DEMO_FRIENDS = [
  {
    name: "Maya Lin",
    email: "maya@gather.demo",
    role: "Circle Host · Making cinnamon tea ☕",
    color: "bg-[#D96B43]",
    initials: "ML",
  },
  {
    name: "Leo Alvarez",
    email: "leo@gather.demo",
    role: "Chicago · Back from thrift hunting",
    color: "bg-[#4D7C65]",
    initials: "LA",
  },
  {
    name: "Chloe Park",
    email: "chloe@gather.demo",
    role: "San Francisco · Reading on the fire escape 📖",
    color: "bg-[#3F6F8C]",
    initials: "CP",
  },
];

export default function LoginClient({
  nextPath,
  initialError,
  inviteCode,
  inviteTeaser,
  hostName = null,
}: {
  nextPath: string;
  initialError: string | null;
  inviteCode: string | null;
  inviteTeaser: InviteTeaser | null;
  hostName?: string | null;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const isInviteFlow = Boolean(inviteCode);

  const [mode, setMode] = useState<"signin" | "signup">(
    isInviteFlow ? "signup" : "signin"
  );
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      if (mode === "signup") {
        const trimmedName = displayName.trim() || email.split("@")[0] || "Friend";
        const redirectUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              display_name: trimmedName,
            },
          },
        });

        if (signUpError) throw signUpError;

        if (data.session) {
          router.push(nextPath);
          router.refresh();
          return;
        }

        setInfoMessage(
          isInviteFlow
            ? "We sent a confirmation link to your email! Once confirmed, you'll land right inside your friend circle."
            : "We sent a confirmation link to your email! Once confirmed, you'll land right inside Gather. (Or click any Demo Friend below to try a live circle immediately.)"
        );
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        router.push(nextPath);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(demoEmail: string) {
    setError(null);
    setInfoMessage(null);
    setDemoLoadingEmail(demoEmail);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: demoEmail,
        password: "gather-friends-2026",
      });
      if (signInError) throw signInError;
      window.location.assign(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
      setDemoLoadingEmail(null);
    }
  }

  /* =========================================================
   * VIP INVITE TICKET VIEW (/login?next=/join/[code])
   * ======================================================= */
  if (isInviteFlow && inviteCode) {
    const circleTheme =
      CIRCLE_THEMES[inviteTeaser?.cover_theme || "ocean"] || CIRCLE_THEMES.ocean;
    const coverUrl = getSafeCoverUrl(inviteTeaser?.cover_image_url);
    const circleName = inviteTeaser?.name || "this private circle";
    const memberCount = Number(inviteTeaser?.member_count || 0);
    const responseCount = Number(inviteTeaser?.response_count || 0);

    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10 sm:px-8 sm:py-14">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-center">
          {/* LEFT: VIP Frosted-Glass Invite Ticket */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/75 backdrop-blur-md border border-white/90 text-xs font-bold uppercase tracking-wider text-[#1e40af] shadow-2xs">
                <Ticket className="w-3.5 h-3.5 text-[#2563eb]" />
                <span>{t("auth.privateInvitation")}</span>
              </div>
              <LanguageSwitcher variant="pill" />
            </div>

            <div className="rounded-[2rem] overflow-hidden bg-white/75 backdrop-blur-xl border border-white/85 shadow-[0_24px_70px_rgba(37,99,235,0.14)]">
              {/* Circle Cover Banner */}
              <div
                className={`relative h-52 sm:h-60 bg-gradient-to-br ${circleTheme.bannerBg} p-6 sm:p-8 flex flex-col justify-between text-white overflow-hidden`}
              >
                {coverUrl ? (
                  <>
                    <img
                      src={coverUrl}
                      alt={`${circleName} cover`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25" />
                  </>
                ) : (
                  <>
                    <div className="absolute -right-14 -top-14 w-60 h-60 rounded-full bg-white/15 blur-2xl pointer-events-none" />
                    <div className="absolute -left-10 -bottom-16 w-48 h-48 rounded-full bg-black/15 blur-2xl pointer-events-none" />
                  </>
                )}

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/30 backdrop-blur-sm border border-white/25 text-[11px] font-mono font-semibold tracking-wider text-white">
                    <Sparkles className="w-3 h-3 text-[#93c5fd]" />
                    <span>CODE: {inviteCode}</span>
                  </span>

                  {inviteTeaser && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/30 backdrop-blur-sm border border-white/25 text-xs font-medium text-white">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {memberCount} {memberCount === 1 ? "friend" : "friends"}
                      </span>
                    </span>
                  )}
                </div>

                <div className="relative z-10 flex items-end gap-4">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center text-3xl sm:text-4xl shrink-0 shadow-sm">
                    {inviteTeaser?.emoji || "🕯️"}
                  </div>
                  <div className="min-w-0">
                    {!hostName && (
                      <p className="text-xs font-semibold uppercase tracking-widest text-white/85 drop-shadow-xs">
                        {t("auth.youreInvited")}
                      </p>
                    )}
                    <h1 className="font-serif-editorial text-2xl sm:text-4xl text-white leading-tight truncate drop-shadow-xs mt-0.5">
                      {hostName
                        ? t("auth.hostInvitedYou").replace("{name}", hostName)
                        : inviteTeaser
                          ? inviteTeaser.name
                          : t("auth.yourFriendCircle")}
                    </h1>
                    {hostName && inviteTeaser?.name && (
                      <p className="text-xs sm:text-sm text-white/85 truncate drop-shadow-xs mt-0.5">
                        {inviteTeaser.name}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Ticket Body & Current Question Teaser */}
              <div className="p-6 sm:p-8 space-y-5">
                {inviteTeaser?.description && (
                  <p className="text-sm text-[#475569] leading-relaxed">
                    “{inviteTeaser.description}”
                  </p>
                )}

                {/* Weekly Question Teaser */}
                <div className="rounded-2xl bg-white/85 border border-[#dbeafe] p-5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#dbeafe] text-[#1e40af] text-[11px] font-bold uppercase tracking-wider">
                      <MessageCircleHeart className="w-3.5 h-3.5" />
                      <span>
                        {inviteTeaser?.week_label || "This Week's Question"}
                      </span>
                    </span>
                    {inviteTeaser && (
                      <span className="text-xs text-[#64748b] font-medium">
                        {responseCount}{" "}
                        {responseCount === 1 ? "friend shared" : "friends shared"}
                      </span>
                    )}
                  </div>

                  <p className="font-serif-editorial text-lg sm:text-xl text-[#0f172a] mt-3 leading-snug">
                    {inviteTeaser?.current_question
                      ? `“${inviteTeaser.current_question}”`
                      : "Join the circle to see this week’s prompt, candid photos, Music Time songs, and quick polls."}
                  </p>

                  {/* Blurred-out answers preview */}
                  <div className="relative mt-4 pt-4 border-t border-[#e0f2fe] rounded-xl overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="space-y-3 select-none blur-[6px] opacity-70 pointer-events-none py-1 px-1"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#2563eb] shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2.5 w-24 rounded-full bg-[#94a3b8]/60" />
                          <div className="h-2.5 w-full rounded-full bg-[#cbd5e1]" />
                          <div className="h-2.5 w-4/5 rounded-full bg-[#cbd5e1]" />
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#4D7C65] shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2.5 w-20 rounded-full bg-[#94a3b8]/60" />
                          <div className="h-2.5 w-11/12 rounded-full bg-[#cbd5e1]" />
                        </div>
                      </div>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-white/25 via-white/55 to-white/75 backdrop-blur-[1px]">
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0f172a]/90 text-white text-xs font-semibold shadow-md border border-white/15">
                        <Lock className="w-3.5 h-3.5 text-[#93c5fd]" />
                        <span>{t("auth.joinToUnlock")}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Sleek Frosted-Glass Auth Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[2rem] bg-white/85 backdrop-blur-xl border border-white/90 p-7 sm:p-8 shadow-[0_24px_60px_rgba(15,23,42,0.10)]">
              <div className="flex items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#0f172a] text-white flex items-center justify-center text-sm shadow-xs">
                    🕯️
                  </span>
                  <span className="font-serif-editorial text-lg text-[#0f172a]">
                    Gather
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1e40af] text-[11px] font-mono font-semibold">
                  CODE: {inviteCode}
                </span>
              </div>

              <div className="flex rounded-xl bg-[#e0f2fe]/80 p-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                    mode === "signup"
                      ? "bg-white text-[#0f172a] shadow-xs"
                      : "text-[#64748b] hover:text-[#0f172a]"
                  }`}
                >
                  {t("auth.createAccount")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                    mode === "signin"
                      ? "bg-white text-[#0f172a] shadow-xs"
                      : "text-[#64748b] hover:text-[#0f172a]"
                  }`}
                >
                  {t("auth.signIn")}
                </button>
              </div>

              <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
                {mode === "signup"
                  ? t("auth.claimInvite")
                  : t("auth.welcomeBackShort")}
              </h2>
              <p className="text-sm text-[#64748b] mt-1">
                {mode === "signup"
                  ? `Create your account to step inside ${circleName}.`
                  : `Sign in to accept your invite to ${circleName}.`}
              </p>

              {error && (
                <div className="mt-4 p-3.5 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-sm text-[#A6351E]">
                  {error}
                </div>
              )}

              {infoMessage && (
                <div className="mt-4 p-4 rounded-xl bg-[#EEF6F1] border border-[#C3DFCE] text-sm text-[#2A593F] flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#3D7A5A]" />
                  <span>{infoMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {mode === "signup" && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Alex Rivera"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/35 focus:border-[#2563eb] transition"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/35 focus:border-[#2563eb] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white/90 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/35 focus:border-[#2563eb] transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] focus:outline-none focus:ring-4 focus:ring-[#2563eb]/25 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-md hover:shadow-lg cursor-pointer group"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {mode === "signup"
                          ? t("auth.acceptInviteJoin")
                          : t("auth.signInAcceptInvite")}
                      </span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
   * STANDARD LOGIN VIEW (/login without invite link)
   * ======================================================= */
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Story & Royal Blue Hero */}
      <div className="lg:w-[54%] bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#2563eb] text-[#f0f9ff] p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#38bdf8]/25 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-80 h-80 rounded-full bg-[#60a5fa]/20 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-sm font-medium text-[#e0f2fe]">
              <span>🕯️</span>
              <span>{t("auth.badgeCozy")}</span>
            </div>
            <LanguageSwitcher variant="pill" />
          </div>

          <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.12] font-normal mt-7 max-w-xl tracking-tight">
            {t("auth.heroTitle1")}{" "}
            <span className="text-[#93c5fd] italic">
              {t("auth.heroTitleHighlight")}
            </span>{" "}
            {t("auth.heroTitle2")}
          </h1>

          <p className="mt-5 text-[#dbeafe] text-base sm:text-lg max-w-lg leading-relaxed">
            {t("auth.heroDesc")}
          </p>

          {/* Sample Weekly Ritual Preview Card */}
          <div className="mt-9 max-w-lg rounded-2xl bg-[#f8fafc] text-[#0f172a] p-5 sm:p-6 shadow-2xl border border-[#dbeafe]">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#1d4ed8]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#dbeafe]">
                ☕ Week 2 · Sunday Supper Club
              </span>
              <span className="text-[#64748b] font-normal normal-case">
                3 of 3 friends answered
              </span>
            </div>
            <p className="font-serif-editorial text-lg sm:text-xl mt-3 text-[#0f172a] leading-snug">
              “What was a small, ordinary moment from this week that you wish
              you could bottle up — and did it remind you of our old days?”
            </p>
            <div className="mt-4 pt-4 border-t border-[#e0f2fe] flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#D96B43] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                ML
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                <span className="font-semibold text-[#0f172a]">Maya:</span>{" "}
                Walked past a bakery at 7:30am just as the warm cardamom smell
                hit the cold sidewalk air. Immediately flashed back to our
                Saturday pastry runs in college...
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 grid grid-cols-3 gap-4 pt-8 border-t border-white/10 text-xs sm:text-sm text-[#dbeafe]">
          <div className="flex items-start gap-2.5">
            <MessageCircleHeart className="w-4 h-4 text-[#93c5fd] shrink-0 mt-0.5" />
            <span>Weekly prompts on life, nostalgia & dreams</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Camera className="w-4 h-4 text-[#93c5fd] shrink-0 mt-0.5" />
            <span>Private photo drops & candid daily check-ins</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Users className="w-4 h-4 text-[#93c5fd] shrink-0 mt-0.5" />
            <span>Invite-only circles with shareable code links</span>
          </div>
        </div>
      </div>

      {/* Right Authentication & Instant Demo Switcher */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md">
          <div className="bg-white/90 backdrop-blur-md rounded-3xl p-7 sm:p-8 shadow-sm border border-white/80">
            <div className="flex rounded-xl bg-[#e0f2fe] p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  mode === "signin"
                    ? "bg-white text-[#0f172a] shadow-xs"
                    : "text-[#64748b] hover:text-[#0f172a]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  mode === "signup"
                    ? "bg-white text-[#0f172a] shadow-xs"
                    : "text-[#64748b] hover:text-[#0f172a]"
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
              {mode === "signin"
                ? "Welcome back to the table"
                : "Pull up a chair"}
            </h2>
            <p className="text-sm text-[#64748b] mt-1">
              {mode === "signin"
                ? "Sign in to catch up on this week's question and photos."
                : "Create your account to start a circle or join with an invite code."}
            </p>

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-sm text-[#A6351E]">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mt-4 p-4 rounded-xl bg-[#EEF6F1] border border-[#C3DFCE] text-sm text-[#2A593F] flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#3D7A5A]" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-xs cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {mode === "signin" ? "Sign In" : "Create Account"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* 1-Click Live Demo Friend Circle Switcher */}
          <div className="mt-6 rounded-3xl bg-white/70 backdrop-blur-md border border-[#bfdbfe] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1e40af]">
                  {t("auth.instantPreview")}
                </p>
                <p className="text-sm font-medium text-[#334155] mt-0.5">
                  {t("auth.jumpIntoDemo")}
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-white/80 text-[#475569] font-mono">
                Code: GATHER26
              </span>
            </div>

            <div className="mt-3.5 space-y-2">
              {DEMO_FRIENDS.map((friend) => {
                const isThisLoading = demoLoadingEmail === friend.email;
                return (
                  <button
                    key={friend.email}
                    type="button"
                    disabled={demoLoadingEmail !== null}
                    onClick={() => handleDemoLogin(friend.email)}
                    className="w-full flex items-center justify-between p-2.5 pr-3.5 rounded-2xl bg-white hover:bg-[#f0f9ff] border border-[#cbd5e1] transition text-left group cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full ${friend.color} text-white text-xs font-bold flex items-center justify-center shrink-0`}
                      >
                        {friend.initials}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0f172a] group-hover:text-[#2563eb] transition">
                          {t("auth.continueAs")} {friend.name}
                        </p>
                        <p className="text-xs text-[#64748b]">{friend.role}</p>
                      </div>
                    </div>
                    {isThisLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#2563eb]" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-[#94a3b8] group-hover:text-[#2563eb] group-hover:translate-x-0.5 transition" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
