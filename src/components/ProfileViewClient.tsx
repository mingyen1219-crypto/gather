"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Circle, Profile } from "@/lib/database.types";
import { formatRelativeTime, getSafeSongUrl } from "@/lib/themes";
import { useLanguage } from "@/components/LanguageProvider";
import UserAvatar from "@/components/UserAvatar";
import { EditProfileModal } from "@/components/CircleModals";
import { PhotoGridWithLightbox } from "@/components/FeedItemInteractions";
import {
  ArrowLeft,
  Calendar,
  Camera,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquareHeart,
  Music,
  Pencil,
  Users,
} from "lucide-react";

export type ProfileFeedItem =
  | {
      kind: "answer";
      id: number;
      circleId: number;
      circleName: string;
      circleEmoji: string;
      createdAt: string;
      content: string;
      mood: string | null;
      photoPaths: string[];
    }
  | {
      kind: "moment";
      id: number;
      circleId: number;
      circleName: string;
      circleEmoji: string;
      createdAt: string;
      content: string;
      locationLabel: string | null;
      photoPaths: string[];
    }
  | {
      kind: "music";
      id: number;
      circleId: number;
      circleName: string;
      circleEmoji: string;
      createdAt: string;
      title: string;
      artist: string;
      note: string;
      songUrl: string | null;
    };

export default function ProfileViewClient({
  profile,
  isOwnProfile,
  sharedCircles,
  hiddenCircleIds = [],
  streak,
  feedItems,
  signedUrls,
}: {
  profile: Profile;
  isOwnProfile: boolean;
  sharedCircles: Circle[];
  hiddenCircleIds?: number[];
  streak: number;
  feedItems: ProfileFeedItem[];
  signedUrls: Record<string, string>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();
  const [filter, setFilter] = useState<"all" | "answer" | "moment" | "music">(
    "all"
  );
  const [editOpen, setEditOpen] = useState(false);
  const [localHiddenIds, setLocalHiddenIds] = useState<number[]>(hiddenCircleIds);

  const hashtags = Array.isArray(profile.hashtags) ? profile.hashtags : [];

  async function handleToggleCircleVisibility(circleId: number) {
    const currentlyHidden = localHiddenIds.includes(circleId);
    const nextShow = currentlyHidden;
    setLocalHiddenIds((prev) =>
      nextShow ? prev.filter((id) => id !== circleId) : [...prev, circleId]
    );
    try {
      const { error } = await supabase.rpc("set_circle_show_on_profile", {
        p_circle_id: circleId,
        p_show: nextShow,
      });
      if (error) {
        const { error: directErr } = await supabase
          .from("circle_members")
          .update({ show_on_profile: nextShow })
          .eq("circle_id", circleId)
          .eq("user_id", profile.id);
        if (directErr) {
          console.error("Could not update circle visibility:", directErr.message);
          return;
        }
      }
      router.refresh();
    } catch (err) {
      console.error("Error updating circle visibility:", err);
    }
  }

  const memberSince = new Date(profile.created_at).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  const streakLabel =
    streak === 1
      ? t("streak.single")
      : t("streak.plural").replace("{n}", String(streak));

  const visibleItems =
    filter === "all"
      ? feedItems
      : feedItems.filter((item) => item.kind === filter);

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-7 py-5 sm:py-9 overflow-x-hidden">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0f172a] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t("profile.backHome")}</span>
        </Link>
      </div>

      {/* Profile Hero Card */}
      <section className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
            <UserAvatar
              name={profile.display_name}
              avatarColor={profile.avatar_color}
              avatarUrl={profile.avatar_url}
              sizeClass="w-20 h-20 sm:w-24 sm:h-24"
              textClass="text-2xl sm:text-3xl"
            />
            <div className="min-w-0">
              <h1 className="font-serif-editorial text-2xl sm:text-3xl text-[#0f172a] truncate">
                {profile.display_name}
              </h1>
              {profile.current_status && (
                <p className="inline-flex items-center gap-1.5 px-3 py-1 mt-1.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-xs font-medium text-[#1e40af] max-w-full">
                  <span className="truncate">{profile.current_status}</span>
                </p>
              )}
              {profile.bio && (
                <p className="text-sm text-[#475569] mt-2.5 max-w-xl leading-relaxed whitespace-pre-line">
                  {profile.bio}
                </p>
              )}
              {hashtags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#e0f2fe] border border-[#bae6fd] text-[#0369a1] text-xs font-semibold"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start shrink-0 cursor-pointer transition"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t("profile.editProfile")}</span>
            </button>
          )}
        </div>

        {/* Subtle Stats Strip */}
        <div className="mt-6 pt-5 border-t border-[#e0f2fe] flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f8fafc] border border-[#e2e8f0] text-xs font-medium text-[#475569]">
            <Calendar className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>
              {t("profile.joined")} {memberSince}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f8fafc] border border-[#e2e8f0] text-xs font-medium text-[#475569]">
            <Users className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>
              {sharedCircles.length}{" "}
              {isOwnProfile
                ? t("profile.yourCircles")
                : t("profile.sharedCircles")}
            </span>
          </span>

          {streak >= 1 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#fef3c7] border border-[#fde68a] text-[#92400e] text-xs font-bold">
              <span>🔥</span>
              <span>{streakLabel}</span>
            </span>
          )}
        </div>

        {/* Shared Circles Pills (with self-managed show/hide toggle) */}
        {sharedCircles.length > 0 && (
          <div className="mt-4 space-y-2">
            {isOwnProfile && (
              <p className="text-[11px] text-[#64748b]">
                {t("profile.toggleVisibilityHint")}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {sharedCircles.map((c) => {
                const isHidden = localHiddenIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className={`inline-flex items-center rounded-full border text-xs font-semibold transition ${
                      isHidden
                        ? "bg-[#f8fafc] border-dashed border-[#cbd5e1] text-[#94a3b8]"
                        : "bg-white border-[#dbeafe] text-[#0f172a]"
                    }`}
                  >
                    <Link
                      href={`/circles/${c.id}`}
                      className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 hover:text-[#2563eb]"
                    >
                      <span>{c.emoji}</span>
                      <span>{c.name}</span>
                    </Link>
                    {isOwnProfile && (
                      <button
                        type="button"
                        onClick={() => void handleToggleCircleVisibility(c.id)}
                        title={
                          isHidden
                            ? t("profile.hiddenOnProfile")
                            : t("profile.showOnProfile")
                        }
                        aria-label={
                          isHidden
                            ? t("profile.hiddenOnProfile")
                            : t("profile.showOnProfile")
                        }
                        className="pr-2.5 pl-1 py-1.5 text-[#64748b] hover:text-[#2563eb] cursor-pointer"
                      >
                        {isHidden ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Activity Feed */}
      <section className="mt-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
            {t("profile.recentActivity")}
          </h2>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
            {(
              [
                { id: "all", label: t("profile.all") },
                { id: "answer", label: t("profile.answers") },
                { id: "moment", label: t("profile.moments") },
                { id: "music", label: t("profile.music") },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition shrink-0 cursor-pointer ${
                  filter === item.id
                    ? "bg-[#2563eb] text-white"
                    : "bg-white/85 border border-[#dbeafe] text-[#475569] hover:bg-[#eff6ff]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {visibleItems.map((item) => {
            const targetTab =
              item.kind === "moment"
                ? "daily"
                : item.kind === "music"
                  ? "music"
                  : "weekly";

            return (
              <article
                key={`${item.kind}-${item.id}`}
                className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 sm:p-6 shadow-2xs"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eff6ff] text-[#1e40af] text-[11px] font-semibold">
                      {item.kind === "answer" && (
                        <MessageSquareHeart className="w-3 h-3" />
                      )}
                      {item.kind === "moment" && <Camera className="w-3 h-3" />}
                      {item.kind === "music" && <Music className="w-3 h-3" />}
                      <span>
                        {item.kind === "answer"
                          ? t("profile.weeklyAnswer")
                          : item.kind === "moment"
                            ? t("profile.dailyMoment")
                            : t("profile.musicShare")}
                      </span>
                    </span>
                    <Link
                      href={`/circles/${item.circleId}?tab=${targetTab}`}
                      className="text-xs font-semibold text-[#475569] hover:text-[#2563eb]"
                    >
                      {item.circleEmoji} {item.circleName}
                    </Link>
                  </div>
                  <span className="text-xs text-[#64748b]">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>

                {item.kind === "music" ? (
                  <div className="mt-3.5 space-y-2.5">
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e3a8a] text-white flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                          <Disc3 className="w-5 h-5 text-[#93c5fd]" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-serif-editorial text-base truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-white/75 truncate">
                            {item.artist}
                          </p>
                        </div>
                      </div>
                      {getSafeSongUrl(item.songUrl) && (
                        <a
                          href={getSafeSongUrl(item.songUrl) || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-white text-[#0f172a] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                        >
                          <span>{t("circle.listen")}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    {item.note && (
                      <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                        {item.note}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {item.content && (
                      <p className="mt-3 text-sm sm:text-[15px] text-[#1e293b] leading-relaxed whitespace-pre-line">
                        {item.content}
                      </p>
                    )}
                    <PhotoGridWithLightbox
                      photoPaths={item.photoPaths}
                      signedUrls={signedUrls}
                    />
                  </>
                )}
              </article>
            );
          })}

          {visibleItems.length === 0 && (
            <div className="rounded-3xl bg-white/75 border border-dashed border-[#cbd5e1] p-10 text-center">
              <p className="text-sm text-[#64748b]">{t("profile.emptyFeed")}</p>
            </div>
          )}
        </div>
      </section>

      {isOwnProfile && (
        <EditProfileModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          profile={profile}
        />
      )}
    </div>
  );
}
