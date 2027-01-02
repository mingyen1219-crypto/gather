import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { computeMemberWeeklyStreaks } from "@/lib/themes";
import AppShell from "@/components/AppShell";
import ProfileViewClient, {
  type ProfileFeedItem,
} from "@/components/ProfileViewClient";
import { ArrowLeft } from "lucide-react";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/profile/${id}`)}`);
  }

  const [
    { data: myProfile },
    { data: targetProfile },
    { data: circlesData },
    { data: promptLibraryData },
    { data: isAdminData },
    { data: settingsRow },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("circles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("prompt_library").select("*").order("id", { ascending: true }),
    supabase.rpc("is_admin"),
    supabase
      .from("site_settings")
      .select("announcement_banner, announcement_active")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (!myProfile) {
    redirect("/login");
  }

  const myCircles = circlesData || [];
  const isOwnProfile = user.id === id;

  // Load viewer's pinned circles so sidebar stays consistent
  const pinnedCircleIds: number[] = [];
  if (myCircles.length > 0) {
    const { data: pinRows, error: pinErr } = await supabase
      .from("circle_members")
      .select("circle_id, is_pinned")
      .eq("user_id", user.id)
      .in(
        "circle_id",
        myCircles.map((c) => c.id)
      );
    if (!pinErr && pinRows) {
      for (const row of pinRows as { circle_id: number; is_pinned?: boolean | null }[]) {
        if (row.is_pinned) pinnedCircleIds.push(row.circle_id);
      }
    }
  }

  if (!targetProfile) {
    return (
      <AppShell
        profile={myProfile}
        userEmail={user.email || ""}
        circles={myCircles}
        pinnedCircleIds={pinnedCircleIds}
        promptLibrary={promptLibraryData || []}
        isAdmin={Boolean(isAdminData)}
        announcementBanner={
          settingsRow?.announcement_active ? settingsRow.announcement_banner : ""
        }
      >
        <div className="max-w-lg mx-auto px-6 py-20 text-center">
          <h1 className="font-serif-editorial text-3xl text-[#0f172a]">
            Profile not available
          </h1>
          <p className="text-sm text-[#64748b] mt-2">
            You can only view profiles of friends who share a circle with you.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f172a] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  // Strictly restrict to circles shared with the logged-in viewer,
  // and respect each user's show_on_profile toggle
  let sharedCircles = myCircles;
  let visibleProfileCircles = myCircles;
  const hiddenCircleIds: number[] = [];

  if (myCircles.length > 0) {
    const myCircleIds = myCircles.map((c) => c.id);
    const { data: targetMemberships } = await supabase
      .from("circle_members")
      .select("circle_id")
      .eq("user_id", targetProfile.id)
      .in("circle_id", myCircleIds);

    if (!isOwnProfile) {
      const sharedIdSet = new Set(
        (targetMemberships || []).map((m) => m.circle_id)
      );
      sharedCircles = myCircles.filter((c) => sharedIdSet.has(c.id));
    }

    // Load show_on_profile independently so missing column falls back cleanly to visible
    const { data: visRows, error: visErr } = await supabase
      .from("circle_members")
      .select("circle_id, show_on_profile")
      .eq("user_id", targetProfile.id)
      .in("circle_id", sharedCircles.map((c) => c.id));

    if (!visErr && visRows) {
      for (const row of visRows as {
        circle_id: number;
        show_on_profile?: boolean | null;
      }[]) {
        if (row.show_on_profile === false) {
          hiddenCircleIds.push(row.circle_id);
        }
      }
    }

    const hiddenSet = new Set(hiddenCircleIds);
    visibleProfileCircles = isOwnProfile
      ? sharedCircles
      : sharedCircles.filter((c) => !hiddenSet.has(c.id));
  }

  const sharedCircleIds = sharedCircles.map((c) => c.id);
  const circleMap = Object.fromEntries(sharedCircles.map((c) => [c.id, c]));

  let feedItems: ProfileFeedItem[] = [];
  const signedUrls: Record<string, string> = {};
  let streak = 0;

  if (sharedCircleIds.length > 0) {
    const [{ data: answers }, { data: moments }, { data: songs }] =
      await Promise.all([
        supabase
          .from("prompt_responses")
          .select("*")
          .eq("user_id", targetProfile.id)
          .in("circle_id", sharedCircleIds)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("daily_moments")
          .select("*")
          .eq("user_id", targetProfile.id)
          .in("circle_id", sharedCircleIds)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("music_shares")
          .select("*")
          .eq("user_id", targetProfile.id)
          .in("circle_id", sharedCircleIds)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    const allPhotoPaths = Array.from(
      new Set([
        ...(answers || []).flatMap((a) => a.photo_paths || []),
        ...(moments || []).flatMap((m) => m.photo_paths || []),
      ])
    );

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

    const answerItems: ProfileFeedItem[] = (answers || []).map((a) => ({
      kind: "answer",
      id: a.id,
      circleId: a.circle_id,
      circleName: circleMap[a.circle_id]?.name || "Circle",
      circleEmoji: circleMap[a.circle_id]?.emoji || "🕯️",
      createdAt: a.created_at,
      content: a.content,
      mood: a.mood,
      photoPaths: a.photo_paths || [],
    }));

    const momentItems: ProfileFeedItem[] = (moments || []).map((m) => ({
      kind: "moment",
      id: m.id,
      circleId: m.circle_id,
      circleName: circleMap[m.circle_id]?.name || "Circle",
      circleEmoji: circleMap[m.circle_id]?.emoji || "🕯️",
      createdAt: m.created_at,
      content: m.caption,
      locationLabel: m.location_label,
      photoPaths: m.photo_paths || [],
    }));

    const musicItems: ProfileFeedItem[] = (songs || []).map((s) => ({
      kind: "music",
      id: s.id,
      circleId: s.circle_id,
      circleName: circleMap[s.circle_id]?.name || "Circle",
      circleEmoji: circleMap[s.circle_id]?.emoji || "🕯️",
      createdAt: s.created_at,
      title: s.title,
      artist: s.artist,
      note: s.note,
      songUrl: s.song_url,
    }));

    feedItems = [...answerItems, ...momentItems, ...musicItems].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const streakMap = computeMemberWeeklyStreaks(
      feedItems.map((i) => ({
        user_id: targetProfile.id,
        created_at: i.createdAt,
      }))
    );
    streak = streakMap[targetProfile.id] || 0;
  }

  return (
    <AppShell
      profile={myProfile}
      userEmail={user.email || ""}
      circles={myCircles}
      pinnedCircleIds={pinnedCircleIds}
      promptLibrary={promptLibraryData || []}
      isAdmin={Boolean(isAdminData)}
      announcementBanner={
        settingsRow?.announcement_active ? settingsRow.announcement_banner : ""
      }
    >
      <ProfileViewClient
        profile={targetProfile}
        isOwnProfile={isOwnProfile}
        sharedCircles={visibleProfileCircles}
        hiddenCircleIds={hiddenCircleIds}
        streak={streak}
        feedItems={feedItems}
        signedUrls={signedUrls}
      />
    </AppShell>
  );
}
