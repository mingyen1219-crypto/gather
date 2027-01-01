"use client";

import { useState } from "react";
import Link from "next/link";
import type {
  Circle,
  DailyMoment,
  Profile,
  PromptLibraryItem,
  WeeklyPrompt,
} from "@/lib/database.types";
import {
  AVATAR_COLORS,
  CIRCLE_THEMES,
  formatRelativeTime,
  getInitials,
  getSafeCoverUrl,
} from "@/lib/themes";
import {
  CircleCoverModal,
  CreateCircleModal,
  JoinByCodeModal,
} from "@/components/CircleModals";
import {
  ArrowRight,
  Camera,
  MessageSquareHeart,
  Plus,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";

export default function HomeOverviewClient({
  profile,
  circles,
  activePromptsByCircle,
  memberCountsByCircle,
  recentMoments,
  profilesById,
  promptLibrary,
}: {
  profile: Profile;
  circles: Circle[];
  activePromptsByCircle: Record<number, WeeklyPrompt | undefined>;
  memberCountsByCircle: Record<number, number>;
  recentMoments: (DailyMoment & { circleName: string; circleEmoji: string })[];
  profilesById: Record<string, Profile>;
  promptLibrary: PromptLibraryItem[];
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [editingCoverCircle, setEditingCoverCircle] = useState<Circle | null>(
    null
  );

  const firstName = profile.display_name.split(" ")[0] || "Friend";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-7 py-7 sm:py-10">
      {/* Warm Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#2563eb]">
            Welcome Home
          </p>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl text-[#0f172a] mt-1">
            Good to see you, {firstName}
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Catch up on this week’s ritual questions or drop a photo from your
            day.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#f0f9ff] border border-[#cbd5e1] text-[#0f172a] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Ticket className="w-4 h-4 text-[#2563eb]" />
            <span>Join with Code</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Start a Circle</span>
          </button>
        </div>
      </div>

      {/* Circles Grid */}
      {circles.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
          {circles.map((circle) => {
            const theme =
              CIRCLE_THEMES[circle.cover_theme] || CIRCLE_THEMES.terracotta;
            const prompt = activePromptsByCircle[circle.id];
            const memberCount = memberCountsByCircle[circle.id] || 1;
            const coverUrl = getSafeCoverUrl(circle.cover_image_url);

            return (
              <Link
                key={circle.id}
                href={`/circles/${circle.id}`}
                className="group rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 overflow-hidden shadow-2xs hover:shadow-md hover:border-[#93c5fd] transition flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`relative overflow-hidden bg-gradient-to-br ${theme.bannerBg} p-5 text-white flex items-center justify-between min-h-[96px]`}
                  >
                    {coverUrl && (
                      <>
                        <img
                          src={coverUrl}
                          alt={`${circle.name} cover`}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/30" />
                      </>
                    )}

                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <span className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-2xl shrink-0">
                        {circle.emoji}
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-serif-editorial text-xl truncate drop-shadow-xs">
                          {circle.name}
                        </h2>
                        <p className="text-xs text-white/90 inline-flex items-center gap-1 drop-shadow-xs">
                          <Users className="w-3 h-3" />
                          <span>
                            {memberCount}{" "}
                            {memberCount === 1 ? "friend" : "friends"}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Change cover photo for ${circle.name}`}
                        title="Change cover photo"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setEditingCoverCircle(circle);
                        }}
                        className="p-2 rounded-xl bg-black/25 hover:bg-black/45 border border-white/20 text-white/90 hover:text-white transition cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                      </button>
                      <ArrowRight className="w-5 h-5 text-white/85 group-hover:translate-x-1 transition shrink-0 drop-shadow-xs" />
                    </div>
                  </div>

                  <div className="p-5">
                    {prompt ? (
                      <>
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2563eb]">
                          <MessageSquareHeart className="w-3.5 h-3.5" />
                          <span>{prompt.week_label}</span>
                        </div>
                        <p className="font-serif-editorial text-lg text-[#0f172a] mt-1.5 line-clamp-3 leading-snug">
                          “{prompt.question}”
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-[#64748b]">
                        {circle.description ||
                          "Open circle to start this week's question!"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-[#f8fafc] border-t border-[#dbeafe] flex items-center justify-between text-xs font-semibold text-[#475569]">
                  <span>Open weekly thread & daily photos</span>
                  <span className="font-mono text-[11px] text-[#64748b]">
                    #{circle.invite_code}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-8 sm:p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#dbeafe] text-3xl flex items-center justify-center mx-auto">
            🕯️
          </div>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[#0f172a] mt-4">
            Start your first friend circle
          </h2>
          <p className="text-sm text-[#64748b] mt-2 max-w-md mx-auto leading-relaxed">
            Create a private space for your close friends or family, or join the
            sample circle right now using invite code{" "}
            <span className="font-mono font-bold text-[#0f172a]">GATHER26</span>
            .
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="px-5 py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create a Friend Circle</span>
            </button>
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="px-5 py-3 rounded-xl bg-[#e0f2fe] hover:bg-[#dbeafe] text-[#0f172a] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>Enter Invite Code (GATHER26)</span>
            </button>
          </div>
        </div>
      )}

      {/* Recent Everyday Moments Across Circles */}
      {recentMoments.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center gap-2 mb-4">
            <Camera className="w-4 h-4 text-[#4A7862]" />
            <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
              Life Lately Across Your Circles
            </h2>
          </div>

          <div className="space-y-3">
            {recentMoments.map((m) => {
              const author = profilesById[m.user_id];
              const authorName = author?.display_name || "Friend";
              const avatarColor =
                AVATAR_COLORS[author?.avatar_color || "sage"] ||
                AVATAR_COLORS.sage;

              return (
                <Link
                  key={m.id}
                  href={`/circles/${m.circle_id}?tab=daily`}
                  className="block rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 p-4 sm:p-5 hover:border-[#D5C5B3] transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full ${avatarColor} text-xs font-bold flex items-center justify-center`}
                      >
                        {getInitials(authorName)}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-[#0f172a]">
                          {authorName}{" "}
                          <span className="font-normal text-[#64748b]">
                            in {m.circleEmoji} {m.circleName}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#64748b]">
                          {formatRelativeTime(m.created_at)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#2563eb]">
                      View →
                    </span>
                  </div>
                  {m.caption && (
                    <p className="mt-2.5 text-sm text-[#334155] line-clamp-2">
                      {m.caption}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <CreateCircleModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        userId={profile.id}
        promptLibrary={promptLibrary}
      />
      <JoinByCodeModal open={joinOpen} onClose={() => setJoinOpen(false)} />
      {editingCoverCircle && (
        <CircleCoverModal
          open={Boolean(editingCoverCircle)}
          onClose={() => setEditingCoverCircle(null)}
          circle={editingCoverCircle}
        />
      )}
    </div>
  );
}
