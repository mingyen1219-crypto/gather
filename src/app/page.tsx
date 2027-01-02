import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, WeeklyPrompt } from "@/lib/database.types";
import { computeWeeklyStreak } from "@/lib/themes";
import AppShell from "@/components/AppShell";
import HomeOverviewClient from "@/components/HomeOverviewClient";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (!user) {
    redirect("/login");
  }

  // Ensure profile exists (fallback if created outside trigger)
  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    const fallbackName =
      (user.user_metadata?.display_name as string) ||
      user.email?.split("@")[0] ||
      "Friend";
    const { data: inserted } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        display_name: fallbackName,
      })
      .select("*")
      .single();
    profile = inserted;
  }

  if (!profile) {
    redirect("/login");
  }

  const [
    { data: circlesData },
    { data: promptLibraryData },
    { data: isAdminData },
    { data: settingsRow },
  ] = await Promise.all([
    supabase
      .from("circles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("prompt_library").select("*").order("id", { ascending: true }),
    supabase.rpc("is_admin"),
    supabase.from("site_settings").select("announcement_banner, announcement_active").eq("id", 1).maybeSingle(),
  ]);

  const circlesRaw = circlesData || [];
  const promptLibrary = promptLibraryData || [];
  const circleIds = circlesRaw.map((c) => c.id);

  // Load per-user is_pinned & sort_order independently so a missing sort_order column never breaks pinning
  const sortOrderByCircle: Record<number, number | null> = {};
  const pinnedCircleIds: number[] = [];
  if (circleIds.length > 0) {
    const [{ data: pinRows, error: pinErr }, { data: orderRows, error: orderErr }] =
      await Promise.all([
        supabase
          .from("circle_members")
          .select("circle_id, is_pinned")
          .eq("user_id", user.id)
          .in("circle_id", circleIds),
        supabase
          .from("circle_members")
          .select("circle_id, sort_order")
          .eq("user_id", user.id)
          .in("circle_id", circleIds),
      ]);

    if (!pinErr && pinRows) {
      for (const row of pinRows as { circle_id: number; is_pinned?: boolean | null }[]) {
        if (row.is_pinned) {
          pinnedCircleIds.push(row.circle_id);
        }
      }
    } else if (pinErr) {
      console.error("Failed to load circle pin state:", pinErr.message);
    }

    if (!orderErr && orderRows) {
      for (const row of orderRows as { circle_id: number; sort_order?: number | null }[]) {
        if (typeof row.sort_order === "number") {
          sortOrderByCircle[row.circle_id] = row.sort_order;
        }
      }
    }
  }

  const pinnedSet = new Set(pinnedCircleIds);
  const circles = [...circlesRaw].sort((a, b) => {
    const pinA = pinnedSet.has(a.id) ? 0 : 1;
    const pinB = pinnedSet.has(b.id) ? 0 : 1;
    if (pinA !== pinB) return pinA - pinB;
    const orderA = sortOrderByCircle[a.id];
    const orderB = sortOrderByCircle[b.id];
    const hasA = typeof orderA === "number";
    const hasB = typeof orderB === "number";
    if (hasA && hasB && orderA !== orderB) return orderA - orderB;
    if (hasA && !hasB) return -1;
    if (!hasA && hasB) return 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const activePromptsByCircle: Record<number, WeeklyPrompt | undefined> = {};
  const memberCountsByCircle: Record<number, number> = {};
  const streaksByCircle: Record<number, number> = {};
  const profilesById: Record<string, Profile> = { [profile.id]: profile };
  let recentMoments: {
    id: number;
    circle_id: number;
    user_id: string;
    caption: string;
    photo_paths: string[];
    moment_tag: string;
    location_label: string | null;
    created_at: string;
    circleName: string;
    circleEmoji: string;
  }[] = [];

  if (circleIds.length > 0) {
    const [
      { data: allPrompts },
      { data: allResponseRefs },
      { data: allMembers },
      { data: momentsData },
      { data: visibleProfiles },
    ] = await Promise.all([
      supabase
        .from("weekly_prompts")
        .select("*")
        .in("circle_id", circleIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("prompt_responses")
        .select("prompt_id, circle_id")
        .in("circle_id", circleIds),
      supabase
        .from("circle_members")
        .select("circle_id, user_id")
        .in("circle_id", circleIds),
      supabase
        .from("daily_moments")
        .select("*")
        .in("circle_id", circleIds)
        .order("created_at", { ascending: false })
        .limit(6),
      supabase.from("profiles").select("*"),
    ]);

    for (const p of visibleProfiles || []) {
      profilesById[p.id] = p;
    }

    const promptsByCircle: Record<number, WeeklyPrompt[]> = {};
    for (const wp of allPrompts || []) {
      if (!promptsByCircle[wp.circle_id]) promptsByCircle[wp.circle_id] = [];
      promptsByCircle[wp.circle_id].push(wp);
      if (wp.is_active && !activePromptsByCircle[wp.circle_id]) {
        activePromptsByCircle[wp.circle_id] = wp;
      }
    }

    const answeredPromptIds = new Set(
      (allResponseRefs || []).map((r) => r.prompt_id)
    );
    for (const cid of circleIds) {
      streaksByCircle[cid] = computeWeeklyStreak(
        promptsByCircle[cid] || [],
        answeredPromptIds
      );
    }

    for (const m of allMembers || []) {
      memberCountsByCircle[m.circle_id] =
        (memberCountsByCircle[m.circle_id] || 0) + 1;
    }

    const circleMap = Object.fromEntries(circles.map((c) => [c.id, c]));
    recentMoments = (momentsData || []).map((m) => ({
      ...m,
      circleName: circleMap[m.circle_id]?.name || "Circle",
      circleEmoji: circleMap[m.circle_id]?.emoji || "🕯️",
    }));
  }

  return (
    <AppShell
      profile={profile}
      userEmail={user.email || ""}
      circles={circles}
      pinnedCircleIds={pinnedCircleIds}
      promptLibrary={promptLibrary}
      isAdmin={Boolean(isAdminData)}
      announcementBanner={
        settingsRow?.announcement_active ? settingsRow.announcement_banner : ""
      }
    >
      <HomeOverviewClient
        profile={profile}
        circles={circles}
        pinnedCircleIds={pinnedCircleIds}
        activePromptsByCircle={activePromptsByCircle}
        memberCountsByCircle={memberCountsByCircle}
        streaksByCircle={streaksByCircle}
        recentMoments={recentMoments}
        profilesById={profilesById}
        promptLibrary={promptLibrary}
      />
    </AppShell>
  );
}
