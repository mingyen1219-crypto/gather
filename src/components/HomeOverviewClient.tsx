"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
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
import { useLanguage } from "@/components/LanguageProvider";
import { useSeason } from "@/components/SeasonalBackground";
import UserAvatar from "@/components/UserAvatar";
import {
  ArrowRight,
  Camera,
  Check,
  GripVertical,
  MessageSquareHeart,
  Pin,
  Plus,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";

export default function HomeOverviewClient({
  profile,
  circles,
  pinnedCircleIds = [],
  activePromptsByCircle,
  memberCountsByCircle,
  streaksByCircle = {},
  recentMoments,
  profilesById,
  promptLibrary,
}: {
  profile: Profile;
  circles: Circle[];
  pinnedCircleIds?: number[];
  activePromptsByCircle: Record<number, WeeklyPrompt | undefined>;
  memberCountsByCircle: Record<number, number>;
  streaksByCircle?: Record<number, number>;
  recentMoments: (DailyMoment & { circleName: string; circleEmoji: string })[];
  profilesById: Record<string, Profile>;
  promptLibrary: PromptLibraryItem[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();
  const { isDarkTheme } = useSeason();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [editingCoverCircle, setEditingCoverCircle] = useState<Circle | null>(
    null
  );

  // Drag-and-drop ordering & pin state
  const [orderedCircles, setOrderedCircles] = useState<Circle[]>(circles);
  const [pinnedIds, setPinnedIds] = useState<number[]>(pinnedCircleIds);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const didDragRef = useRef(false);

  // Sync when server prop changes (e.g., new circle created or cover updated)
  useEffect(() => {
    setOrderedCircles(circles);
  }, [circles]);

  useEffect(() => {
    setPinnedIds(pinnedCircleIds);
  }, [pinnedCircleIds]);

  function groupPinnedFirst(list: Circle[], nextPinnedIds: number[]): Circle[] {
    const pinnedSet = new Set(nextPinnedIds);
    const pinned = list.filter((c) => pinnedSet.has(c.id));
    const unpinned = list.filter((c) => !pinnedSet.has(c.id));
    return [...pinned, ...unpinned];
  }

  async function handleTogglePin(circleId: number) {
    const wasPinned = pinnedIds.includes(circleId);
    const nextPinned = !wasPinned;
    const nextPinnedIds = nextPinned
      ? [...pinnedIds, circleId]
      : pinnedIds.filter((id) => id !== circleId);

    const nextOrdered = groupPinnedFirst(orderedCircles, nextPinnedIds);
    setPinnedIds(nextPinnedIds);
    setOrderedCircles(nextOrdered);

    try {
      const { error } = await supabase.rpc("set_circle_pinned", {
        p_circle_id: circleId,
        p_is_pinned: nextPinned,
      });
      if (error) {
        console.error("Failed to update circle pin state:", error.message);
        // Fallback to direct column update if RPC failed
        const { error: directErr } = await supabase
          .from("circle_members")
          .update({ is_pinned: nextPinned })
          .eq("circle_id", circleId)
          .eq("user_id", profile.id);
        if (directErr) {
          console.error("Direct circle pin update failed:", directErr.message);
          return;
        }
      }
      showOrderNotice(nextPinned ? t("home.pinned") : t("home.unpinCircle"));
      void persistCircleOrder(nextOrdered);
      router.refresh();
    } catch (err) {
      console.error("Unexpected error toggling pin:", err);
    }
  }

  function showOrderNotice(text: string) {
    setOrderNotice(text);
    setTimeout(() => setOrderNotice(null), 2200);
  }

  async function persistCircleOrder(nextList: Circle[]) {
    const ids = nextList.map((c) => c.id);
    try {
      const { error } = await supabase.rpc("save_circle_sort_order", {
        p_circle_ids: ids,
      });
      if (error) {
        // Fallback silently if SQL migration hasn't been run yet
        try {
          window.localStorage.setItem(
            `gather-circle-order-${profile.id}`,
            JSON.stringify(ids)
          );
        } catch {
          // ignore
        }
        return;
      }
      showOrderNotice("Circle order saved");
      router.refresh();
    } catch {
      // ignore network/migration errors; optimistic order remains visible
    }
  }

  function reorderList(sourceId: number, targetId: number) {
    if (sourceId === targetId) return;
    const fromIndex = orderedCircles.findIndex((c) => c.id === sourceId);
    const toIndex = orderedCircles.findIndex((c) => c.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const next = [...orderedCircles];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    const grouped = groupPinnedFirst(next, pinnedIds);
    setOrderedCircles(grouped);
    void persistCircleOrder(grouped);
  }

  function handleKeyboardMove(circleId: number, direction: -1 | 1) {
    const idx = orderedCircles.findIndex((c) => c.id === circleId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= orderedCircles.length) return;
    reorderList(circleId, orderedCircles[targetIdx].id);
  }

  const firstName = profile.display_name.split(" ")[0] || "Friend";

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-7 py-5 sm:py-10 overflow-x-hidden">
      {/* Warm Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p
            className={`text-xs font-bold uppercase tracking-widest ${
              isDarkTheme ? "text-[#93c5fd]" : "text-[#2563eb]"
            }`}
          >
            {t("home.welcome")}
          </p>
          <h1
            className={`font-serif-editorial text-3xl sm:text-4xl mt-1 ${
              isDarkTheme ? "text-slate-50" : "text-[#0f172a]"
            }`}
          >
            {t("home.greeting")} {firstName}
          </h1>
          <p
            className={`text-sm mt-1 ${
              isDarkTheme ? "text-slate-200/90" : "text-[#64748b]"
            }`}
          >
            {t("home.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#f0f9ff] border border-[#cbd5e1] text-[#0f172a] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Ticket className="w-4 h-4 text-[#2563eb]" />
            <span>{t("home.joinWithCode")}</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t("home.startCircle")}</span>
          </button>
        </div>
      </div>

      {/* Order saved indicator */}
      {orderedCircles.length > 1 && (
        <div
          className={`mt-6 flex items-center justify-between gap-2 text-xs ${
            isDarkTheme ? "text-slate-200/90" : "text-[#64748b]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <GripVertical
              className={`w-3.5 h-3.5 ${
                isDarkTheme ? "text-slate-300" : "text-[#94a3b8]"
              }`}
            />
            <span>{t("home.dragHint")}</span>
          </span>
          {orderNotice && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0f172a] text-white text-[11px] font-semibold">
              <Check className="w-3 h-3 text-[#8ED3AB]" />
              <span>{orderNotice}</span>
            </span>
          )}
        </div>
      )}

      {/* Circles Grid */}
      {orderedCircles.length > 0 ? (
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-5">
          {orderedCircles.map((circle) => {
            const theme =
              CIRCLE_THEMES[circle.cover_theme] || CIRCLE_THEMES.terracotta;
            const prompt = activePromptsByCircle[circle.id];
            const memberCount = memberCountsByCircle[circle.id] || 1;
            const streak = streaksByCircle[circle.id] || 0;
            const coverUrl = getSafeCoverUrl(circle.cover_image_url);
            const isPinned = pinnedIds.includes(circle.id);
            const isDragging = draggedId === circle.id;
            const isDragOver =
              dragOverId === circle.id &&
              draggedId !== null &&
              draggedId !== circle.id;

            return (
              <div
                key={circle.id}
                draggable={orderedCircles.length > 1}
                onDragStart={(e) => {
                  didDragRef.current = true;
                  setDraggedId(circle.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(circle.id));
                }}
                onDragOver={(e) => {
                  if (draggedId === null || draggedId === circle.id) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverId !== circle.id) setDragOverId(circle.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === circle.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId =
                    draggedId ?? Number(e.dataTransfer.getData("text/plain"));
                  if (Number.isFinite(sourceId)) {
                    reorderList(sourceId, circle.id);
                  }
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                  setTimeout(() => {
                    didDragRef.current = false;
                  }, 120);
                }}
                className={`rounded-3xl transition-all duration-200 flex ${
                  isDragging
                    ? "opacity-45 scale-[0.98]"
                    : isDragOver
                      ? "ring-2 ring-[#2563eb] ring-offset-2 scale-[1.01]"
                      : ""
                }`}
              >
                <Link
                  href={`/circles/${circle.id}`}
                  onClick={(e) => {
                    if (didDragRef.current) {
                      e.preventDefault();
                    }
                  }}
                  className={`w-full group rounded-3xl bg-white/90 backdrop-blur-sm border overflow-hidden shadow-2xs hover:shadow-md hover:border-[#93c5fd] transition flex flex-col justify-between ${
                    isPinned
                      ? "border-[#93c5fd] ring-1 ring-[#93c5fd]/60"
                      : "border-white/80"
                  }`}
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
                            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/30 pointer-events-none" />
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

                      <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          draggable={false}
                          aria-label={
                            isPinned
                              ? t("home.unpinCircle")
                              : t("home.pinCircle")
                          }
                          title={
                            isPinned
                              ? t("home.unpinCircle")
                              : t("home.pinCircle")
                          }
                          onDragStart={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            void handleTogglePin(circle.id);
                          }}
                          className={`p-2 rounded-xl border transition cursor-pointer ${
                            isPinned
                              ? "bg-[#2563eb] hover:bg-[#1d4ed8] border-white/40 text-white shadow-xs"
                              : "bg-black/25 hover:bg-black/45 border-white/20 text-white/90 hover:text-white"
                          }`}
                        >
                          <Pin
                            className={`w-3.5 h-3.5 ${
                              isPinned ? "fill-white" : ""
                            }`}
                          />
                        </button>
                        {orderedCircles.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Reorder ${circle.name} (drag or use arrow keys)`}
                            title="Drag to reorder"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                                e.preventDefault();
                                handleKeyboardMove(circle.id, -1);
                              } else if (
                                e.key === "ArrowRight" ||
                                e.key === "ArrowDown"
                              ) {
                                e.preventDefault();
                                handleKeyboardMove(circle.id, 1);
                              }
                            }}
                            className="p-2 rounded-xl bg-black/25 hover:bg-black/45 border border-white/20 text-white/85 hover:text-white transition cursor-grab active:cursor-grabbing touch-none"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </button>
                        )}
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
                    <span className="inline-flex items-center gap-2">
                      <span>{t("home.openThread")}</span>
                      {isPinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#dbeafe] text-[#1e40af] text-[10px] font-bold uppercase tracking-wider">
                          <Pin className="w-2.5 h-2.5 fill-[#1e40af]" />
                          <span>{t("home.pinned")}</span>
                        </span>
                      )}
                      {streak >= 1 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fef3c7] border border-[#fde68a] text-[#92400e] text-[10px] font-bold">
                          <span>🔥</span>
                          <span>
                            {streak === 1
                              ? t("streak.single")
                              : t("streak.plural").replace(
                                  "{n}",
                                  String(streak)
                                )}
                          </span>
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748b]">
                      #{circle.invite_code}
                    </span>
                  </div>
                </Link>
              </div>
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
            <Camera
              className={`w-4 h-4 ${
                isDarkTheme ? "text-[#93c5fd]" : "text-[#4A7862]"
              }`}
            />
            <h2
              className={`font-serif-editorial text-2xl ${
                isDarkTheme ? "text-slate-50" : "text-[#0f172a]"
              }`}
            >
              {t("home.lifeLately")}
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
                      <UserAvatar
                        name={authorName}
                        avatarColor={author?.avatar_color || "sage"}
                        avatarUrl={author?.avatar_url}
                        sizeClass="w-8 h-8"
                        textClass="text-xs"
                      />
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
                      {t("common.viewArrow")}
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
