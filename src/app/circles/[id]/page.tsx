import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/database.types";
import AppShell from "@/components/AppShell";
import CircleWorkspace from "@/components/CircleWorkspace";

export default async function CirclePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const circleId = Number(id);
  if (!Number.isFinite(circleId)) {
    notFound();
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile },
    { data: circlesData },
    { data: promptLibraryData },
    { data: circle },
    { data: isAdminData },
    { data: settingsRow },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("circles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("prompt_library").select("*").order("id", { ascending: true }),
    supabase.from("circles").select("*").eq("id", circleId).maybeSingle(),
    supabase.rpc("is_admin"),
    supabase.from("site_settings").select("announcement_banner, announcement_active").eq("id", 1).maybeSingle(),
  ]);

  if (!profile) {
    redirect("/login");
  }

  if (!circle) {
    notFound();
  }

  const [
    { data: membersData },
    { data: visibleProfiles },
    { data: promptsData },
    { data: responsesData },
    { data: momentsData },
    { data: musicSharesData },
    { data: pollsData },
    { data: pollOptionsData },
    { data: pollVotesData },
    { data: commentsData },
    { data: reactionsData },
  ] = await Promise.all([
    supabase
      .from("circle_members")
      .select("user_id, role, joined_at")
      .eq("circle_id", circleId)
      .order("joined_at", { ascending: true }),
    supabase.from("profiles").select("*"),
    supabase
      .from("weekly_prompts")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false }),
    supabase
      .from("prompt_responses")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false }),
    supabase
      .from("daily_moments")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false }),
    supabase
      .from("music_shares")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false }),
    supabase
      .from("polls")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false }),
    supabase
      .from("poll_options")
      .select("*")
      .eq("circle_id", circleId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("poll_votes")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: true }),
    supabase
      .from("comments")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: true }),
    supabase
      .from("reactions")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: true }),
  ]);

  const profilesById: Record<string, Profile> = {};
  for (const p of visibleProfiles || []) {
    profilesById[p.id] = p;
  }

  const allPrompts = promptsData || [];
  const activePrompt = allPrompts.find((p) => p.is_active) || null;
  const archivedPrompts = allPrompts.filter((p) => !p.is_active);
  const responses = responsesData || [];
  const dailyMoments = momentsData || [];

  // Batch-sign all private Storage photo paths in a single request
  const allPhotoPaths = Array.from(
    new Set([
      ...responses.flatMap((r) => r.photo_paths || []),
      ...dailyMoments.flatMap((m) => m.photo_paths || []),
    ])
  );

  const signedUrls: Record<string, string> = {};
  if (allPhotoPaths.length > 0) {
    const { data: signedData } = await supabase.storage
      .from("circle-media")
      .createSignedUrls(allPhotoPaths, 60 * 60 * 6);
    for (const item of signedData || []) {
      if (item.path && item.signedUrl) {
        signedUrls[item.path] = item.signedUrl;
      }
    }
  }

  const myMembership = (membersData || []).find((m) => m.user_id === user.id);
  const canManagePolls =
    Boolean(isAdminData) ||
    myMembership?.role === "owner" ||
    myMembership?.role === "admin";

  const initialTab =
    tab === "daily"
      ? "daily"
      : tab === "music"
      ? "music"
      : tab === "polls"
      ? "polls"
      : "weekly";

  const circlesRaw = circlesData || [];
  const allCircleIds = circlesRaw.map((c) => c.id);
  const sortOrderByCircle: Record<number, number | null> = {};
  const pinnedCircleIds: number[] = [];
  if (allCircleIds.length > 0) {
    const [{ data: pinRows, error: pinErr }, { data: orderRows, error: orderErr }] =
      await Promise.all([
        supabase
          .from("circle_members")
          .select("circle_id, is_pinned")
          .eq("user_id", user.id)
          .in("circle_id", allCircleIds),
        supabase
          .from("circle_members")
          .select("circle_id, sort_order")
          .eq("user_id", user.id)
          .in("circle_id", allCircleIds),
      ]);

    if (!pinErr && pinRows) {
      for (const row of pinRows as { circle_id: number; is_pinned?: boolean | null }[]) {
        if (row.is_pinned) {
          pinnedCircleIds.push(row.circle_id);
        }
      }
    } else if (pinErr) {
      console.error("Failed to load sidebar circle pin state:", pinErr.message);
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
  const sortedSidebarCircles = [...circlesRaw].sort((a, b) => {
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

  return (
    <AppShell
      profile={profile}
      userEmail={user.email || ""}
      circles={sortedSidebarCircles}
      pinnedCircleIds={pinnedCircleIds}
      promptLibrary={promptLibraryData || []}
      isAdmin={Boolean(isAdminData)}
      announcementBanner={
        settingsRow?.announcement_active ? settingsRow.announcement_banner : ""
      }
    >
      <CircleWorkspace
        circle={circle}
        currentUserId={user.id}
        members={membersData || []}
        profilesById={profilesById}
        activePrompt={activePrompt}
        archivedPrompts={archivedPrompts}
        responses={responses}
        dailyMoments={dailyMoments}
        musicShares={musicSharesData || []}
        polls={pollsData || []}
        pollOptions={pollOptionsData || []}
        pollVotes={pollVotesData || []}
        canManagePolls={canManagePolls}
        comments={commentsData || []}
        reactions={reactionsData || []}
        promptLibrary={promptLibraryData || []}
        signedUrls={signedUrls}
        initialTab={initialTab}
      />
    </AppShell>
  );
}
