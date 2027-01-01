"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Sparkles,
  Camera,
  MessageCircleHeart,
  Users,
  ArrowRight,
  CheckCircle2,
  Loader2,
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

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const initialError = searchParams.get("error");

  const [mode, setMode] = useState<"signin" | "signup">("signin");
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
          "We sent a confirmation link to your email! Once confirmed, you'll land right inside Gather. (Or click any Demo Friend below to try a live circle immediately.)"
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] bg-fixed flex flex-col lg:flex-row">
      {/* Left Story & Royal Blue Hero */}
      <div className="lg:w-[54%] bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#2563eb] text-[#f0f9ff] p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#38bdf8]/25 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-80 h-80 rounded-full bg-[#60a5fa]/20 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-sm font-medium text-[#e0f2fe]">
            <span>🕯️</span>
            <span>Gather · Your cozy corner for close friends</span>
          </div>

          <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.12] font-normal mt-7 max-w-xl tracking-tight">
            One thoughtful question every week.{" "}
            <span className="text-[#93c5fd] italic">Little life moments</span>{" "}
            in between.
          </h1>

          <p className="mt-5 text-[#dbeafe] text-base sm:text-lg max-w-lg leading-relaxed">
            No algorithms, no public feeds, no doomscrolling. Just private
            circles with the people you care about—sharing memories, everyday
            photos, and what life actually feels like lately.
          </p>

          {/* Sample Weekly Ritual Preview Card */}
          <div className="mt-9 max-w-lg rounded-2xl bg-[#f8fafc] text-[#0f172a] p-5 sm:p-6 shadow-2xl border border-[#dbeafe]">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#1d4ed8]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#dbeafe]">
                ☕ Week 2 · Sunday Supper Club
              </span>
              <span className="text-[#7C6F65] font-normal normal-case">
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

        <div className="relative z-10 mt-10 grid grid-cols-3 gap-4 pt-8 border-t border-white/10 text-xs sm:text-sm text-[#E5D8CC]">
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
          {nextPath.startsWith("/join/") && (
            <div className="mb-6 p-4 rounded-2xl bg-[#dbeafe] border border-[#E6CBB3] text-sm text-[#6E3B19] flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-[#2563eb] shrink-0" />
              <div>
                <p className="font-semibold">You have a circle invitation!</p>
                <p className="text-xs opacity-90 mt-0.5">
                  Sign in or create an account below to accept your invite.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white/90 backdrop-blur-md rounded-3xl p-7 sm:p-8 shadow-sm border border-white/80">
            <div className="flex rounded-xl bg-[#e0f2fe] p-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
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
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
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
          <div className="mt-6 rounded-3xl bg-[#F4EDE3] border border-[#bfdbfe] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1e40af]">
                  Instant Live Preview
                </p>
                <p className="text-sm font-medium text-[#334155] mt-0.5">
                  Jump into the “Sunday Supper Club” friend circle:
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
                    className="w-full flex items-center justify-between p-2.5 pr-3.5 rounded-2xl bg-white hover:bg-[#ffffff] border border-[#cbd5e1] transition text-left group cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full ${friend.color} text-white text-xs font-bold flex items-center justify-center shrink-0`}
                      >
                        {friend.initials}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0f172a] group-hover:text-[#2563eb] transition">
                          Continue as {friend.name}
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] bg-fixed">
          <Loader2 className="w-6 h-6 animate-spin text-[#2563eb]" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
