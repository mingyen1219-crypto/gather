"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type {
  AdminUserRow,
  Circle,
  CommentRow,
  DailyMoment,
  MemberActivityRow,
  PromptLibraryItem,
  PromptResponse,
  SiteSettings,
  WeeklyPrompt,
} from "@/lib/database.types";
import {
  AVATAR_COLORS,
  CIRCLE_THEMES,
  PROMPT_CATEGORIES,
  formatRelativeTime,
  generateInviteCode,
  getInitials,
  getPromptCategoryInfo,
  normalizeThemeKey,
} from "@/lib/themes";
import {
  BookOpen,
  Camera,
  Check,
  Copy,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  Megaphone,
  MessageSquareHeart,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserMinus,
  Users,
  X,
} from "lucide-react";

type AdminStats = {
  users_count: number;
  circles_count: number;
  prompts_count: number;
  library_count: number;
  responses_count: number;
  moments_count: number;
  comments_count: number;
  reactions_count: number;
};

type AdminTab =
  | "overview"
  | "prompts"
  | "circles"
  | "users"
  | "inactive"
  | "moderation"
  | "settings";

export default function AdminConsole({
  currentUserId,
  stats,
  users,
  memberActivity,
  circles,
  memberCountsByCircle,
  activePromptsByCircle,
  promptLibrary,
  recentResponses,
  recentMoments,
  recentComments,
  authorNamesById,
  circleNamesById,
  initialSettings,
}: {
  currentUserId: string;
  stats: AdminStats;
  users: AdminUserRow[];
  memberActivity: MemberActivityRow[];
  circles: Circle[];
  memberCountsByCircle: Record<number, number>;
  activePromptsByCircle: Record<number, WeeklyPrompt | undefined>;
  promptLibrary: PromptLibraryItem[];
  recentResponses: PromptResponse[];
  recentMoments: DailyMoment[];
  recentComments: CommentRow[];
  authorNamesById: Record<string, string>;
  circleNamesById: Record<number, string>;
  initialSettings: SiteSettings;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | number | null>(null);

  // Prompt Library state
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [customThemes, setCustomThemes] = useState<string[]>([]);
  const [showNewThemeInput, setShowNewThemeInput] = useState(false);
  const [newThemeName, setNewThemeName] = useState("");
  const [newPromptCat, setNewPromptCat] = useState("daily_life");
  const [newPromptQuestion, setNewPromptQuestion] = useState("");
  const [newPromptSubtitle, setNewPromptSubtitle] = useState("");
  const [editingPromptId, setEditingPromptId] = useState<number | null>(null);
  const [editPromptCat, setEditPromptCat] = useState("daily_life");
  const [editPromptQuestion, setEditPromptQuestion] = useState("");
  const [editPromptSubtitle, setEditPromptSubtitle] = useState("");

  // Circles editing state
  const [editingCircleId, setEditingCircleId] = useState<number | null>(null);
  const [editCircleName, setEditCircleName] = useState("");
  const [editCircleDesc, setEditCircleDesc] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Moderation sub-tab
  const [modTab, setModTab] = useState<"moments" | "responses" | "comments">(
    "moments"
  );

  // Inactive Members & Moderation state
  const [inactiveCircleFilter, setInactiveCircleFilter] = useState<string>("all");
  const [inactiveThresholdDays, setInactiveThresholdDays] = useState<number>(14);
  const [onlyShowInactive, setOnlyShowInactive] = useState<boolean>(false);
  const [pendingRemoval, setPendingRemoval] = useState<MemberActivityRow | null>(null);
  const [removingMember, setRemovingMember] = useState(false);

  // Site Settings state
  const [siteName, setSiteName] = useState(initialSettings.site_name);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [announcementBanner, setAnnouncementBanner] = useState(
    initialSettings.announcement_banner
  );
  const [announcementActive, setAnnouncementActive] = useState(
    initialSettings.announcement_active
  );
  const [allowPublicSignup, setAllowPublicSignup] = useState(
    initialSettings.allow_public_signup
  );
  const [savingSettings, setSavingSettings] = useState(false);

  function notify(text: string, type: "success" | "error" = "success") {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3200);
  }

  // --- Prompt Library Handlers ---
  function handleCreateTheme() {
    const key = normalizeThemeKey(newThemeName);
    if (!key) {
      notify("Enter a theme name (e.g. Gossip)", "error");
      return;
    }
    if (key === "all" || key === "custom") {
      notify("Please choose a different theme name", "error");
      return;
    }
    const label = getPromptCategoryInfo(key).label;
    if (!availableThemeKeys.includes(key)) {
      setCustomThemes((prev) => [...prev, key]);
    }
    setNewPromptCat(key);
    setLibraryFilter(key);
    setNewThemeName("");
    setShowNewThemeInput(false);
    notify(`Theme "${label}" ready — add questions under it below!`);
  }

  async function handleAddPrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!newPromptQuestion.trim()) return;
    setBusyId("add-prompt");
    try {
      const { error } = await supabase.from("prompt_library").insert({
        category: newPromptCat,
        question: newPromptQuestion.trim(),
        subtitle: newPromptSubtitle.trim(),
      });
      if (error) throw error;
      setNewPromptQuestion("");
      setNewPromptSubtitle("");
      notify("Added new question to library");
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to add prompt", "error");
    } finally {
      setBusyId(null);
    }
  }

  function startEditPrompt(item: PromptLibraryItem) {
    setEditingPromptId(item.id);
    setEditPromptCat(item.category);
    setEditPromptQuestion(item.question);
    setEditPromptSubtitle(item.subtitle);
  }

  async function handleSavePrompt(id: number) {
    if (!editPromptQuestion.trim()) return;
    setBusyId(`prompt-${id}`);
    try {
      const { error } = await supabase
        .from("prompt_library")
        .update({
          category: editPromptCat,
          question: editPromptQuestion.trim(),
          subtitle: editPromptSubtitle.trim(),
        })
        .eq("id", id);
      if (error) throw error;
      setEditingPromptId(null);
      notify("Updated prompt");
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update prompt", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeletePrompt(id: number) {
    if (!window.confirm("Remove this question from the prompt library?")) return;
    setBusyId(`del-prompt-${id}`);
    try {
      const { error } = await supabase
        .from("prompt_library")
        .delete()
        .eq("id", id);
      if (error) throw error;
      notify("Removed prompt from library");
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete prompt", "error");
    } finally {
      setBusyId(null);
    }
  }

  // --- Circle Handlers ---
  function startEditCircle(c: Circle) {
    setEditingCircleId(c.id);
    setEditCircleName(c.name);
    setEditCircleDesc(c.description);
  }

  async function handleSaveCircle(id: number) {
    if (!editCircleName.trim()) return;
    setBusyId(`circle-${id}`);
    try {
      const { error } = await supabase
        .from("circles")
        .update({
          name: editCircleName.trim(),
          description: editCircleDesc.trim(),
        })
        .eq("id", id);
      if (error) throw error;
      setEditingCircleId(null);
      notify("Circle updated");
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update circle", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRegenerateCode(id: number) {
    setBusyId(`code-${id}`);
    try {
      const newCode = generateInviteCode();
      const { error } = await supabase
        .from("circles")
        .update({ invite_code: newCode })
        .eq("id", id);
      if (error) throw error;
      notify(`Invite code rotated to ${newCode}`);
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to rotate code", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteCircle(circle: Circle) {
    if (
      !window.confirm(
        `Permanently delete "${circle.name}" and all its prompts, photos, and messages?`
      )
    )
      return;
    setBusyId(`del-circle-${circle.id}`);
    try {
      const { error } = await supabase
        .from("circles")
        .delete()
        .eq("id", circle.id);
      if (error) throw error;
      notify(`Deleted circle "${circle.name}"`);
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete circle", "error");
    } finally {
      setBusyId(null);
    }
  }

  // --- User Admin Role Handler ---
  async function handleToggleAdmin(user: AdminUserRow) {
    const makeAdmin = !user.is_admin;
    const label = makeAdmin
      ? `Grant Admin access to ${user.display_name}?`
      : `Remove Admin access from ${user.display_name}?`;
    if (!window.confirm(label)) return;
    setBusyId(`user-${user.id}`);
    try {
      const { error } = await supabase.rpc("admin_set_user_admin", {
        p_user_id: user.id,
        p_is_admin: makeAdmin,
      });
      if (error) throw error;
      notify(
        makeAdmin
          ? `${user.display_name} is now an admin`
          : `Removed admin access from ${user.display_name}`
      );
      router.refresh();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not update user role",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  }

  // --- Moderation Handlers ---
  async function handleDeleteContent(
    table: "daily_moments" | "prompt_responses" | "comments",
    id: number
  ) {
    if (!window.confirm("Delete this item permanently?")) return;
    setBusyId(`${table}-${id}`);
    try {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
      notify("Item removed");
      router.refresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete item", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmRemoveMember() {
    if (!pendingRemoval) return;
    setRemovingMember(true);
    try {
      const { error } = await supabase.rpc("admin_remove_member_from_circle", {
        p_membership_id: pendingRemoval.membership_id,
      });
      if (error) throw error;
      notify(
        `Removed ${pendingRemoval.display_name} from ${pendingRemoval.circle_name}`
      );
      setPendingRemoval(null);
      router.refresh();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to remove member",
        "error"
      );
    } finally {
      setRemovingMember(false);
    }
  }

  // --- Site Settings Handler ---
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { error } = await supabase
        .from("site_settings")
        .update({
          site_name: siteName.trim() || "Gather",
          tagline: tagline.trim(),
          announcement_banner: announcementBanner.trim(),
          announcement_active: announcementActive,
          allow_public_signup: allowPublicSignup,
        })
        .eq("id", 1);
      if (error) throw error;
      notify("Site settings saved!");
      router.refresh();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save settings",
        "error"
      );
    } finally {
      setSavingSettings(false);
    }
  }

  const builtInThemeKeys = Object.keys(PROMPT_CATEGORIES).filter(
    (k) => k !== "custom"
  );
  const libraryThemeKeys = Array.from(
    new Set(promptLibrary.map((p) => p.category))
  ).filter((k) => k && k !== "custom" && !builtInThemeKeys.includes(k));
  const availableThemeKeys = Array.from(
    new Set([...builtInThemeKeys, ...libraryThemeKeys, ...customThemes])
  );

  const filteredLibrary =
    libraryFilter === "all"
      ? promptLibrary
      : promptLibrary.filter((p) => p.category === libraryFilter);

  const scopedActivity =
    inactiveCircleFilter === "all"
      ? memberActivity
      : memberActivity.filter(
          (m) => String(m.circle_id) === inactiveCircleFilter
        );

  const inactiveCount = scopedActivity.filter(
    (m) => m.days_inactive >= inactiveThresholdDays
  ).length;

  const displayedActivity = onlyShowInactive
    ? scopedActivity.filter((m) => m.days_inactive >= inactiveThresholdDays)
    : scopedActivity;

  const navTabs: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: "prompts",
      label: "Prompt Library",
      icon: <BookOpen className="w-4 h-4" />,
      count: promptLibrary.length,
    },
    {
      id: "circles",
      label: "Circles",
      icon: <MessageSquareHeart className="w-4 h-4" />,
      count: circles.length,
    },
    {
      id: "users",
      label: "Users",
      icon: <Users className="w-4 h-4" />,
      count: users.length,
    },
    {
      id: "inactive",
      label: "Inactive Members",
      icon: <UserMinus className="w-4 h-4" />,
      count: inactiveCount,
    },
    {
      id: "moderation",
      label: "Moderation",
      icon: <Shield className="w-4 h-4" />,
      count: recentMoments.length + recentResponses.length + recentComments.length,
    },
    { id: "settings", label: "Site Settings", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-7 py-7 sm:py-9">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0f172a] text-[#93c5fd] text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin Backend</span>
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl text-[#0f172a] mt-2">
            Site Management
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Manage weekly prompt ideas, friend circles, users, content
            moderation, and site-wide announcements.
          </p>
        </div>

        <Link
          href="/"
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#f0f9ff] border border-[#cbd5e1] text-xs font-semibold text-[#0f172a] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>Back to App</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-lg border text-sm font-semibold flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-[#0f172a] text-white border-[#1e293b]"
              : "bg-[#FDF0ED] text-[#A6351E] border-[#F3C5BA]"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="w-4 h-4 text-[#8ED3AB]" />
          ) : (
            <X className="w-4 h-4" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#bfdbfe]">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === t.id
                ? "bg-[#0f172a] text-white shadow-xs"
                : "bg-transparent text-[#64748b] hover:bg-[#e0f2fe] hover:text-[#0f172a]"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            {typeof t.count === "number" && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] ${
                  tab === t.id
                    ? "bg-white/20 text-white"
                    : "bg-[#dbeafe] text-[#475569]"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === "overview" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Users", value: stats.users_count, emoji: "👥", color: "bg-[#EEF4F8] text-[#2F5873]" },
              { label: "Friend Circles", value: stats.circles_count, emoji: "🕯️", color: "bg-[#eff6ff] text-[#1d4ed8]" },
              { label: "Weekly Answers", value: stats.responses_count, emoji: "💬", color: "bg-[#FCF5E8] text-[#A66316]" },
              { label: "Daily Moments", value: stats.moments_count, emoji: "📸", color: "bg-[#EEF5F1] text-[#3B6651]" },
              { label: "Curated Prompts", value: stats.library_count, emoji: "📚", color: "bg-[#F7EFF5] text-[#693B5B]" },
              { label: "Active & Past Weeks", value: stats.prompts_count, emoji: "📅", color: "bg-[#e0f2fe] text-[#475569]" },
              { label: "Comments", value: stats.comments_count, emoji: "💌", color: "bg-[#FDF0ED] text-[#1e40af]" },
              { label: "Reactions", value: stats.reactions_count, emoji: "❤️", color: "bg-[#F9E3E8] text-[#8F354B]" },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#64748b]">
                    {card.label}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${card.color}`}
                  >
                    {card.emoji}
                  </span>
                </div>
                <p className="font-serif-editorial text-3xl text-[#0f172a] mt-2">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6">
              <h2 className="font-serif-editorial text-xl text-[#0f172a]">
                Recent Friend Circles
              </h2>
              <div className="mt-4 space-y-2.5">
                {circles.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#f0f9ff] border border-[#dbeafe]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl">{c.emoji}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0f172a] truncate">
                          {c.name}
                        </p>
                        <p className="text-xs text-[#64748b] font-mono">
                          Code: {c.invite_code} ·{" "}
                          {memberCountsByCircle[c.id] || 0} members
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/circles/${c.id}`}
                      className="text-xs font-semibold text-[#2563eb] hover:underline shrink-0"
                    >
                      Open →
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-editorial text-xl text-[#0f172a]">
                  Announcement Banner
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("settings")}
                  className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                >
                  Edit →
                </button>
              </div>
              <div className="mt-4 p-4 rounded-2xl bg-[#f0f9ff] border border-[#dbeafe]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  <Megaphone className="w-4 h-4 text-[#2563eb]" />
                  <span
                    className={
                      announcementActive ? "text-[#2E6F4E]" : "text-[#64748b]"
                    }
                  >
                    {announcementActive ? "Live on site" : "Currently hidden"}
                  </span>
                </div>
                <p className="text-sm text-[#334155] mt-2">
                  {announcementBanner ||
                    "No site-wide announcement set. Enable one in Site Settings to greet all users."}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab("prompts")}
                  className="px-3.5 py-2 rounded-xl bg-[#2563eb] text-white text-xs font-semibold cursor-pointer"
                >
                  + Add Weekly Prompt
                </button>
                <button
                  type="button"
                  onClick={() => setTab("moderation")}
                  className="px-3.5 py-2 rounded-xl bg-[#e0f2fe] text-[#0f172a] text-xs font-semibold cursor-pointer"
                >
                  Review Recent Posts
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROMPT LIBRARY */}
      {tab === "prompts" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleAddPrompt}
            className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-serif-editorial text-xl text-[#0f172a]">
                Add a New Weekly Question to Library
              </h2>
              <button
                type="button"
                onClick={() => setShowNewThemeInput((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e0f2fe] text-xs font-semibold text-[#2563eb] cursor-pointer self-start sm:self-auto"
              >
                {showNewThemeInput ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Theme</span>
                  </>
                )}
              </button>
            </div>

            {showNewThemeInput && (
              <div className="p-3.5 rounded-2xl bg-[#f0f9ff] border border-[#bfdbfe] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  maxLength={32}
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCreateTheme();
                    }
                  }}
                  placeholder='Add a custom theme (e.g. "Gossip", "Hot Takes", "Travel")...'
                  className="flex-1 px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                />
                <button
                  type="button"
                  onClick={handleCreateTheme}
                  className="px-4 py-2 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Theme</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newPromptCat}
                onChange={(e) => setNewPromptCat(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm font-medium"
              >
                {availableThemeKeys.map((key) => {
                  const info = getPromptCategoryInfo(key);
                  return (
                    <option key={key} value={key}>
                      {info.emoji} {info.label}
                    </option>
                  );
                })}
              </select>
              <input
                type="text"
                value={newPromptSubtitle}
                onChange={(e) => setNewPromptSubtitle(e.target.value)}
                placeholder="Optional helper subtitle..."
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm"
              />
            </div>
            <textarea
              rows={2}
              required
              value={newPromptQuestion}
              onChange={(e) => setNewPromptQuestion(e.target.value)}
              placeholder={`Write a thoughtful question for "${getPromptCategoryInfo(newPromptCat).label}"...`}
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busyId === "add-prompt" || !newPromptQuestion.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {busyId === "add-prompt" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>Add to Library</span>
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setLibraryFilter("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                libraryFilter === "all"
                  ? "bg-[#0f172a] text-white"
                  : "bg-white border border-[#bfdbfe] text-[#475569] hover:bg-[#f0f9ff]"
              }`}
            >
              All ({promptLibrary.length})
            </button>
            {availableThemeKeys.map((catKey) => {
              const info = getPromptCategoryInfo(catKey);
              const count = promptLibrary.filter((p) => p.category === catKey).length;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setLibraryFilter(catKey)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    libraryFilter === catKey
                      ? "bg-[#0f172a] text-white"
                      : "bg-white border border-[#bfdbfe] text-[#475569] hover:bg-[#f0f9ff]"
                  }`}
                >
                  {info.emoji} {info.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {filteredLibrary.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-[#cbd5e1] p-8 text-center">
                <p className="text-sm font-semibold text-[#0f172a]">
                  No questions in “{getPromptCategoryInfo(libraryFilter).label}” yet
                </p>
                <p className="text-xs text-[#64748b] mt-1">
                  Use the form above to add your first question to this theme.
                </p>
              </div>
            ) : (
              filteredLibrary.map((item) => {
                const cat = getPromptCategoryInfo(item.category);
                const isEditing = editingPromptId === item.id;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 p-5"
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <select
                          value={editPromptCat}
                          onChange={(e) => setEditPromptCat(e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-[#cbd5e1] text-xs font-semibold"
                        >
                          {availableThemeKeys.map((key) => {
                            const info = getPromptCategoryInfo(key);
                            return (
                              <option key={key} value={key}>
                                {info.emoji} {info.label}
                              </option>
                            );
                          })}
                        </select>
                      <textarea
                        rows={2}
                        value={editPromptQuestion}
                        onChange={(e) => setEditPromptQuestion(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-[#cbd5e1] text-sm"
                      />
                      <input
                        type="text"
                        value={editPromptSubtitle}
                        onChange={(e) => setEditPromptSubtitle(e.target.value)}
                        placeholder="Subtitle..."
                        className="w-full px-3.5 py-2 rounded-xl border border-[#cbd5e1] text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPromptId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSavePrompt(item.id)}
                          disabled={busyId === `prompt-${item.id}`}
                          className="px-4 py-1.5 rounded-lg bg-[#0f172a] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cat.pillClass}`}
                        >
                          {cat.emoji} {cat.label}
                        </span>
                        <p className="text-sm font-semibold text-[#0f172a] mt-2">
                          {item.question}
                        </p>
                        {item.subtitle && (
                          <p className="text-xs text-[#64748b] mt-1">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label="Edit prompt"
                          onClick={() => startEditPrompt(item)}
                          className="p-2 rounded-lg text-[#64748b] hover:text-[#0f172a] hover:bg-[#f0f9ff] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete prompt"
                          onClick={() => handleDeletePrompt(item.id)}
                          disabled={busyId === `del-prompt-${item.id}`}
                          className="p-2 rounded-lg text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB: CIRCLES */}
      {tab === "circles" && (
        <div className="mt-6 space-y-4">
          {circles.map((circle) => {
            const theme =
              CIRCLE_THEMES[circle.cover_theme] || CIRCLE_THEMES.terracotta;
            const activePrompt = activePromptsByCircle[circle.id];
            const isEditing = editingCircleId === circle.id;

            return (
              <div
                key={circle.id}
                className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 shadow-2xs"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editCircleName}
                      onChange={(e) => setEditCircleName(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-[#cbd5e1] text-sm font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={editCircleDesc}
                      onChange={(e) => setEditCircleDesc(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-[#cbd5e1] text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingCircleId(null)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveCircle(circle.id)}
                        disabled={busyId === `circle-${circle.id}`}
                        className="px-4 py-1.5 rounded-xl bg-[#0f172a] text-white text-xs font-semibold cursor-pointer"
                      >
                        Save Circle
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${theme.bannerBg} text-white text-2xl flex items-center justify-center shrink-0`}
                      >
                        {circle.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="font-serif-editorial text-xl text-[#0f172a]">
                            {circle.name}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#f0f9ff] text-[11px] font-semibold text-[#475569]">
                            {memberCountsByCircle[circle.id] || 0} members
                          </span>
                        </div>
                        {circle.description && (
                          <p className="text-xs text-[#64748b] mt-1">
                            {circle.description}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center flex-wrap gap-2 text-xs">
                          <span className="font-mono font-semibold px-2.5 py-1 rounded-lg bg-[#f0f9ff] border border-[#bfdbfe] text-[#0f172a]">
                            Code: {circle.invite_code}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(
                                `${window.location.origin}/join/${circle.invite_code}`
                              );
                              setCopiedCode(circle.invite_code);
                              setTimeout(() => setCopiedCode(null), 2000);
                            }}
                            className="inline-flex items-center gap-1 text-[#2563eb] font-semibold hover:underline cursor-pointer"
                          >
                            {copiedCode === circle.invite_code ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Copied link
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy invite
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRegenerateCode(circle.id)}
                            disabled={busyId === `code-${circle.id}`}
                            className="inline-flex items-center gap-1 text-[#64748b] hover:text-[#0f172a] cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Rotate code
                          </button>
                        </div>
                        {activePrompt && (
                          <p className="mt-2.5 text-xs text-[#475569]">
                            <span className="font-semibold text-[#1e40af]">
                              Active prompt:
                            </span>{" "}
                            “{activePrompt.question}”
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        href={`/circles/${circle.id}`}
                        className="px-3 py-1.5 rounded-xl bg-[#f0f9ff] hover:bg-[#dbeafe] text-xs font-semibold text-[#0f172a]"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        aria-label="Edit circle"
                        onClick={() => startEditCircle(circle)}
                        className="p-2 rounded-xl text-[#64748b] hover:bg-[#f0f9ff] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete circle"
                        onClick={() => handleDeleteCircle(circle)}
                        disabled={busyId === `del-circle-${circle.id}`}
                        className="p-2 rounded-xl text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: USERS */}
      {tab === "users" && (
        <div className="mt-6 rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f0f9ff] border-b border-[#dbeafe] text-xs uppercase tracking-wider text-[#64748b]">
                <tr>
                  <th className="py-3.5 px-5 font-semibold">User</th>
                  <th className="py-3.5 px-4 font-semibold">Role</th>
                  <th className="py-3.5 px-4 font-semibold">Circles</th>
                  <th className="py-3.5 px-4 font-semibold">Posts</th>
                  <th className="py-3.5 px-4 font-semibold">Joined</th>
                  <th className="py-3.5 px-5 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dbeafe]">
                {users.map((u) => {
                  const color =
                    AVATAR_COLORS[u.avatar_color] || AVATAR_COLORS.amber;
                  const isOwner = u.admin_role === "owner";

                  return (
                    <tr key={u.id} className="hover:bg-[#FDFBF8]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full ${color} text-xs font-bold flex items-center justify-center shrink-0`}
                          >
                            {getInitials(u.display_name)}
                          </div>
                          <div>
                            <p className="font-semibold text-[#0f172a]">
                              {u.display_name}
                              {u.id === currentUserId && (
                                <span className="ml-1.5 text-[11px] font-normal text-[#64748b]">
                                  (you)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#64748b]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {u.is_admin ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0f172a] text-[#93c5fd] text-[11px] font-semibold">
                            <ShieldCheck className="w-3 h-3" />
                            {isOwner ? "Owner" : "Admin"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#e0f2fe] text-[#475569] text-[11px] font-semibold">
                            Member
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#334155]">
                        {u.circle_count}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569]">
                        {Number(u.response_count) + Number(u.moment_count)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748b]">
                        {formatRelativeTime(u.created_at)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {!isOwner ? (
                          <button
                            type="button"
                            disabled={busyId === `user-${u.id}`}
                            onClick={() => handleToggleAdmin(u)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                              u.is_admin
                                ? "bg-[#FDF0ED] text-[#A6351E] hover:bg-[#F9DDD6]"
                                : "bg-[#e0f2fe] text-[#0f172a] hover:bg-[#cbd5e1]"
                            }`}
                          >
                            {u.is_admin ? "Remove Admin" : "Make Admin"}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#94a3b8]">
                            Protected
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: INACTIVE MEMBERS & MODERATION */}
      {tab === "inactive" && (
        <div className="mt-6 space-y-5">
          <div className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 sm:p-6 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif-editorial text-xl sm:text-2xl text-[#0f172a]">
                  Inactive Members & Moderation
                </h2>
                <p className="text-xs text-[#64748b] mt-0.5">
                  Tracks each member’s latest post, weekly answer, song share,
                  poll vote, reaction, or comment. Removing a member preserves
                  all their past contributions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by circle"
                  value={inactiveCircleFilter}
                  onChange={(e) => setInactiveCircleFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-xs font-semibold text-[#0f172a]"
                >
                  <option value="all">All Circles</option>
                  {circles.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.emoji} {c.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Inactivity threshold"
                  value={inactiveThresholdDays}
                  onChange={(e) =>
                    setInactiveThresholdDays(Number(e.target.value))
                  }
                  className="px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-xs font-semibold text-[#0f172a]"
                >
                  <option value={7}>Inactive 7+ days</option>
                  <option value={14}>Inactive 14+ days</option>
                  <option value={30}>Inactive 30+ days</option>
                  <option value={60}>Inactive 60+ days</option>
                </select>

                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#f0f9ff] border border-[#bfdbfe] text-xs font-semibold text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyShowInactive}
                    onChange={(e) => setOnlyShowInactive(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#2563eb]"
                  />
                  <span>Flagged only ({inactiveCount})</span>
                </label>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f0f9ff] border-b border-[#dbeafe] text-xs uppercase tracking-wider text-[#64748b]">
                  <tr>
                    <th className="py-3.5 px-5 font-semibold">Member</th>
                    <th className="py-3.5 px-4 font-semibold">Circle</th>
                    <th className="py-3.5 px-4 font-semibold">Last Active</th>
                    <th className="py-3.5 px-4 font-semibold">Days Inactive</th>
                    <th className="py-3.5 px-4 font-semibold">Activity</th>
                    <th className="py-3.5 px-5 font-semibold text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dbeafe]">
                  {displayedActivity.map((row) => {
                    const isInactive =
                      row.days_inactive >= inactiveThresholdDays;
                    const color =
                      AVATAR_COLORS[row.avatar_color] || AVATAR_COLORS.amber;
                    const formattedDate = new Date(
                      row.last_active_at
                    ).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });

                    return (
                      <tr
                        key={row.membership_id}
                        className={
                          isInactive
                            ? "bg-[#FDF6F2] hover:bg-[#FCEEE7]"
                            : "hover:bg-[#FDFBF8]"
                        }
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-full ${color} text-xs font-bold flex items-center justify-center shrink-0`}
                            >
                              {getInitials(row.display_name)}
                            </div>
                            <div>
                              <p className="font-semibold text-[#0f172a]">
                                {row.display_name}
                                {row.is_site_owner && (
                                  <span className="ml-1.5 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-[#0f172a] text-[#93c5fd]">
                                    Owner
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[#64748b]">
                                {row.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#334155]">
                          {row.circle_emoji} {row.circle_name}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-[#0f172a]">
                            {formatRelativeTime(row.last_active_at)}
                          </p>
                          <p className="text-[11px] text-[#64748b]">
                            {formattedDate}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums ${
                              isInactive
                                ? "bg-[#F8D8CE] text-[#A6351E]"
                                : "bg-[#E7F3EC] text-[#2B6345]"
                            }`}
                          >
                            {row.days_inactive === 0
                              ? "Active today"
                              : `${row.days_inactive}d inactive`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#475569] tabular-nums">
                          {row.total_actions}{" "}
                          {Number(row.total_actions) === 1
                            ? "action"
                            : "actions"}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {row.is_site_owner || row.user_id === currentUserId ? (
                            <span className="text-[11px] text-[#94a3b8]">
                              Protected
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingRemoval(row)}
                              className="px-3 py-1.5 rounded-xl bg-[#FDF0ED] hover:bg-[#F9DDD6] text-[#A6351E] text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {displayedActivity.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 px-5 text-center text-sm text-[#64748b]"
                      >
                        {onlyShowInactive
                          ? `No members have been inactive for ${inactiveThresholdDays}+ days in this view.`
                          : "No circle memberships found."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Member Removal */}
      {pendingRemoval && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-[#dbeafe]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FDF0ED] text-[#B4341C] flex items-center justify-center shrink-0">
                <UserMinus className="w-5 h-5" />
              </div>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                onClick={() => setPendingRemoval(null)}
                className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="font-serif-editorial text-2xl text-[#0f172a] mt-4">
              Remove {pendingRemoval.display_name}?
            </h3>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              Are you sure you want to remove{" "}
              <strong>{pendingRemoval.display_name}</strong> from{" "}
              <strong>
                {pendingRemoval.circle_emoji} {pendingRemoval.circle_name}
              </strong>
              ? They will lose access to the circle immediately, while all of
              their past posts, songs, votes, and comments stay safely preserved.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={removingMember}
                onClick={() => setPendingRemoval(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingMember}
                onClick={handleConfirmRemoveMember}
                className="px-5 py-2.5 rounded-xl bg-[#B4341C] hover:bg-[#992A15] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
              >
                {removingMember ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserMinus className="w-4 h-4" />
                )}
                <span>Remove Member</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MODERATION */}
      {tab === "moderation" && (
        <div className="mt-6 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setModTab("moments")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                modTab === "moments"
                  ? "bg-[#0f172a] text-white"
                  : "bg-white border border-[#bfdbfe] text-[#475569]"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Daily Moments ({recentMoments.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setModTab("responses")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                modTab === "responses"
                  ? "bg-[#0f172a] text-white"
                  : "bg-white border border-[#bfdbfe] text-[#475569]"
              }`}
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
              <span>Weekly Answers ({recentResponses.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setModTab("comments")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                modTab === "comments"
                  ? "bg-[#0f172a] text-white"
                  : "bg-white border border-[#bfdbfe] text-[#475569]"
              }`}
            >
              <span>Replies ({recentComments.length})</span>
            </button>
          </div>

          {modTab === "moments" && (
            <div className="space-y-3">
              {recentMoments.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#64748b]">
                      <strong className="text-[#0f172a]">
                        {authorNamesById[m.user_id] || "Friend"}
                      </strong>{" "}
                      in{" "}
                      <span className="font-semibold">
                        {circleNamesById[m.circle_id] || `Circle #${m.circle_id}`}
                      </span>{" "}
                      · {formatRelativeTime(m.created_at)}
                      {m.photo_paths.length > 0 &&
                        ` · ${m.photo_paths.length} photo(s)`}
                    </p>
                    <p className="text-sm text-[#0f172a] mt-1.5">
                      {m.caption || "(Photo-only post)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteContent("daily_moments", m.id)}
                    disabled={busyId === `daily_moments-${m.id}`}
                    className="p-2 rounded-xl text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {modTab === "responses" && (
            <div className="space-y-3">
              {recentResponses.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#64748b]">
                      <strong className="text-[#0f172a]">
                        {authorNamesById[r.user_id] || "Friend"}
                      </strong>{" "}
                      in{" "}
                      <span className="font-semibold">
                        {circleNamesById[r.circle_id] || `Circle #${r.circle_id}`}
                      </span>{" "}
                      · {formatRelativeTime(r.created_at)}
                      {r.mood && ` · ${r.mood}`}
                    </p>
                    <p className="text-sm text-[#0f172a] mt-1.5">
                      {r.content || "(Photo-only answer)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteContent("prompt_responses", r.id)}
                    disabled={busyId === `prompt_responses-${r.id}`}
                    className="p-2 rounded-xl text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {modTab === "comments" && (
            <div className="space-y-3">
              {recentComments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#64748b]">
                      <strong className="text-[#0f172a]">
                        {authorNamesById[c.user_id] || "Friend"}
                      </strong>{" "}
                      in{" "}
                      <span className="font-semibold">
                        {circleNamesById[c.circle_id] || `Circle #${c.circle_id}`}
                      </span>{" "}
                      · {formatRelativeTime(c.created_at)}
                    </p>
                    <p className="text-sm text-[#0f172a] mt-1.5">{c.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteContent("comments", c.id)}
                    disabled={busyId === `comments-${c.id}`}
                    className="p-2 rounded-xl text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SITE SETTINGS */}
      {tab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <div>
            <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
              Global Site Settings
            </h2>
            <p className="text-xs text-[#64748b] mt-1">
              Changes save directly to Supabase and appear immediately across
              Gather.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
                Site Name
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
                Tagline
              </label>
              <input
                type="text"
                maxLength={120}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#f0f9ff] border border-[#bfdbfe] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#2563eb]" />
                <span className="text-sm font-semibold text-[#0f172a]">
                  Site-Wide Announcement Banner
                </span>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={announcementActive}
                  onChange={(e) => setAnnouncementActive(e.target.checked)}
                  className="w-4 h-4 accent-[#2563eb]"
                />
                <span>Show banner</span>
              </label>
            </div>
            <textarea
              rows={2}
              maxLength={300}
              value={announcementBanner}
              onChange={(e) => setAnnouncementBanner(e.target.value)}
              placeholder="e.g. Sunday prompt is live! Drop a throwback photo from 2026 ✨"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm"
            />
          </div>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-[#f0f9ff] border border-[#bfdbfe] cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#0f172a]">
                Allow New Account Sign-Ups
              </p>
              <p className="text-xs text-[#64748b]">
                Controls whether new visitors see public sign-up guidance.
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowPublicSignup}
              onChange={(e) => setAllowPublicSignup(e.target.checked)}
              className="w-4 h-4 accent-[#2563eb]"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
