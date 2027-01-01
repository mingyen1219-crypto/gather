import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SiteSettings, WeeklyPrompt } from "@/lib/database.types";
import AppShell from "@/components/AppShell";
import AdminConsole from "@/components/AdminConsole";
import { ShieldAlert, ArrowLeft } from "lucide-react";

const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  site_name: "Gather",
  tagline: "Weekly rituals & life lately",
  announcement_banner: "",
  announcement_active: false,
  allow_public_signup: true,
  default_prompt_day: 0,
  updated_at: new Date().toISOString(),
};

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (!user) {
    redirect("/login?next=/admin");
  }

  const [{ data: profile }, { data: isAdminData }, { data: circlesData }, { data: promptLibraryData }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.rpc("is_admin"),
      supabase
        .from("circles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("prompt_library").select("*").order("id", { ascending: true }),
    ]);

  if (!profile) {
    redirect("/login");
  }

  const { data: settingsRow } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const settings = settingsRow || DEFAULT_SETTINGS;

  if (!isAdminData) {
    return (
      <AppShell
        profile={profile}
        userEmail={user.email || ""}
        circles={circlesData || []}
        promptLibrary={promptLibraryData || []}
        isAdmin={false}
        announcementBanner={settings.announcement_active ? settings.announcement_banner : ""}
      >
        <div className="max-w-lg mx-auto px-6 py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FDF0ED] text-[#1d4ed8] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-serif-editorial text-3xl text-[#0f172a] mt-5">
            Admin access required
          </h1>
          <p className="text-sm text-[#64748b] mt-2 leading-relaxed">
            Your account ({user.email}) doesn’t have administrator permissions
            for Gather. Ask the site owner to grant you access if needed.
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

  const [
    { data: statsRaw },
    { data: usersData },
    { data: memberActivityData },
    { data: membersData },
    { data: activePromptsData },
    { data: recentResponsesData },
    { data: recentMomentsData },
    { data: recentCommentsData },
    { data: allProfilesData },
  ] = await Promise.all([
    supabase.rpc("admin_get_dashboard_stats"),
    supabase.rpc("admin_list_users"),
    supabase.rpc("admin_get_member_activity"),
    supabase.from("circle_members").select("circle_id, user_id"),
    supabase
      .from("weekly_prompts")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("prompt_responses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("daily_moments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("comments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase.from("profiles").select("id, display_name"),
  ]);

  const circles = circlesData || [];
  const memberCountsByCircle: Record<number, number> = {};
  for (const m of membersData || []) {
    memberCountsByCircle[m.circle_id] =
      (memberCountsByCircle[m.circle_id] || 0) + 1;
  }

  const activePromptsByCircle: Record<number, WeeklyPrompt | undefined> = {};
  for (const wp of activePromptsData || []) {
    if (!activePromptsByCircle[wp.circle_id]) {
      activePromptsByCircle[wp.circle_id] = wp;
    }
  }

  const authorNamesById: Record<string, string> = {};
  for (const p of allProfilesData || []) {
    authorNamesById[p.id] = p.display_name;
  }

  const circleNamesById: Record<number, string> = {};
  for (const c of circles) {
    circleNamesById[c.id] = c.name;
  }

  const statsObj = (statsRaw as Record<string, number> | null) || {};
  const stats = {
    users_count: Number(statsObj.users_count || 0),
    circles_count: Number(statsObj.circles_count || circles.length),
    prompts_count: Number(statsObj.prompts_count || 0),
    library_count: Number(statsObj.library_count || (promptLibraryData || []).length),
    responses_count: Number(statsObj.responses_count || 0),
    moments_count: Number(statsObj.moments_count || 0),
    comments_count: Number(statsObj.comments_count || 0),
    reactions_count: Number(statsObj.reactions_count || 0),
  };

  return (
    <AppShell
      profile={profile}
      userEmail={user.email || ""}
      circles={circles}
      promptLibrary={promptLibraryData || []}
      isAdmin={true}
      announcementBanner={settings.announcement_active ? settings.announcement_banner : ""}
    >
      <AdminConsole
        currentUserId={user.id}
        stats={stats}
        users={usersData || []}
        memberActivity={memberActivityData || []}
        circles={circles}
        memberCountsByCircle={memberCountsByCircle}
        activePromptsByCircle={activePromptsByCircle}
        promptLibrary={promptLibraryData || []}
        recentResponses={recentResponsesData || []}
        recentMoments={recentMomentsData || []}
        recentComments={recentCommentsData || []}
        authorNamesById={authorNamesById}
        circleNamesById={circleNamesById}
        initialSettings={settings}
      />
    </AppShell>
  );
}
