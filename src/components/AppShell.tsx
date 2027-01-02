"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Circle, Profile, PromptLibraryItem } from "@/lib/database.types";
import { AVATAR_COLORS, getInitials } from "@/lib/themes";
import {
  CreateCircleModal,
  EditProfileModal,
  JoinByCodeModal,
} from "@/components/CircleModals";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { SeasonSwitcher } from "@/components/SeasonalBackground";
import UserAvatar from "@/components/UserAvatar";
import {
  Home,
  LogOut,
  Megaphone,
  Menu,
  Pencil,
  Pin,
  Plus,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from "lucide-react";

const QUICK_SWITCH_DEMO = [
  { label: "Maya", email: "maya@gather.demo" },
  { label: "Leo", email: "leo@gather.demo" },
  { label: "Chloe", email: "chloe@gather.demo" },
];

export default function AppShell({
  profile,
  userEmail,
  circles,
  pinnedCircleIds = [],
  promptLibrary,
  isAdmin = false,
  announcementBanner = "",
  children,
}: {
  profile: Profile;
  userEmail: string;
  circles: Circle[];
  pinnedCircleIds?: number[];
  promptLibrary: PromptLibraryItem[];
  isAdmin?: boolean;
  announcementBanner?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [switchingDemo, setSwitchingDemo] = useState<string | null>(null);

  const supabase = createClient();
  const { t, syncFromProfile } = useLanguage();
  const isDemoUser = userEmail.endsWith("@gather.demo");

  useEffect(() => {
    syncFromProfile(profile.preferred_language);
  }, [profile.preferred_language, syncFromProfile]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleQuickSwitch(email: string) {
    if (email === userEmail) return;
    setSwitchingDemo(email);
    await supabase.auth.signInWithPassword({
      email,
      password: "gather-friends-2026",
    });
    setSwitchingDemo(null);
    setMobileMenuOpen(false);
    router.refresh();
  }

  const avatarClass =
    AVATAR_COLORS[profile.avatar_color] || AVATAR_COLORS.terracotta;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <span className="w-9 h-9 rounded-xl bg-[#0f172a] text-white flex items-center justify-center text-lg shadow-xs">
              🕯️
            </span>
            <div>
              <span className="font-serif-editorial text-xl font-medium tracking-tight text-[#0f172a] block leading-none">
                Gather
              </span>
              <span className="text-[11px] text-[#64748b]">
                {t("nav.tagline")}
              </span>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-[#e0f2fe] text-[#64748b]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Signed-in User Card */}
        <div className="mt-6 p-3.5 rounded-2xl bg-white/90 backdrop-blur-sm border border-white/80 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/profile/${profile.id}`}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 min-w-0 flex-1 group"
            >
              <UserAvatar
                name={profile.display_name}
                avatarColor={profile.avatar_color}
                avatarUrl={profile.avatar_url}
                sizeClass="w-9 h-9"
                textClass="text-xs"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0f172a] group-hover:text-[#2563eb] transition truncate">
                  {profile.display_name}
                </p>
                <p className="text-xs text-[#64748b] truncate">
                  {profile.current_status || t("nav.setStatus")}
                </p>
              </div>
            </Link>
            <button
              type="button"
              title="Edit your profile & status"
              onClick={() => setProfileOpen(true)}
              className="p-1.5 rounded-lg hover:bg-[#f0f9ff] text-[#64748b] hover:text-[#0f172a] shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Primary Navigation */}
        <nav className="mt-6 space-y-1">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname === "/"
                ? "bg-[#0f172a] text-white"
                : "text-[#475569] hover:bg-[#e0f2fe]"
            }`}
          >
            <Home className="w-4 h-4" />
            <span>{t("nav.home")}</span>
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                pathname.startsWith("/admin")
                  ? "bg-[#0f172a] text-[#93c5fd]"
                  : "text-[#475569] hover:bg-[#e0f2fe]"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t("nav.admin")}</span>
            </Link>
          )}
        </nav>

        {/* Friend Circles List */}
        <div className="mt-6">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
              {t("nav.yourCircles")}
            </span>
            <span className="text-[11px] font-semibold text-[#64748b]">
              {circles.length}
            </span>
          </div>

          <div className="space-y-1">
            {circles.map((circle) => {
              const active = pathname === `/circles/${circle.id}`;
              const isPinned = pinnedCircleIds.includes(circle.id);
              return (
                <Link
                  key={circle.id}
                  href={`/circles/${circle.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm transition ${
                    active
                      ? "bg-[#dbeafe] text-[#1e40af] font-semibold border border-[#93c5fd]"
                      : "text-[#334155] hover:bg-[#e0f2fe] font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="text-base shrink-0">{circle.emoji}</span>
                    <span className="truncate">{circle.name}</span>
                  </span>
                  {isPinned && (
                    <Pin
                      aria-label={t("home.pinned")}
                      className="w-3.5 h-3.5 text-[#2563eb] fill-[#2563eb] shrink-0"
                    />
                  )}
                </Link>
              );
            })}

            {circles.length === 0 && (
              <p className="px-3 py-3 text-xs text-[#64748b] bg-[#e0f2fe] rounded-xl">
                No circles yet! Start one below or enter an invite code.
              </p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCreateOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("nav.newCircle")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setJoinOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-[#f0f9ff] border border-[#cbd5e1] text-[#0f172a] text-xs font-semibold transition cursor-pointer"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>{t("nav.joinCode")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Language, Season Switcher, Demo Switcher & Sign Out */}
      <div className="pt-4 border-t border-[#cbd5e1] space-y-2.5">
        <LanguageSwitcher userId={profile.id} />
        <SeasonSwitcher />

        {isDemoUser && (
          <div className="p-3 rounded-2xl bg-[#eff6ff] border border-[#bfdbfe]">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1e40af]">
              <Users className="w-3.5 h-3.5" />
              <span>{t("nav.demoPerspective")}</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {QUICK_SWITCH_DEMO.map((friend) => {
                const isCurrent = userEmail === friend.email;
                const isLoading = switchingDemo === friend.email;
                return (
                  <button
                    key={friend.email}
                    type="button"
                    disabled={switchingDemo !== null}
                    onClick={() => handleQuickSwitch(friend.email)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isCurrent
                        ? "bg-[#0f172a] text-white"
                        : "bg-white text-[#475569] hover:bg-[#ffffff]"
                    }`}
                  >
                    {isLoading ? "..." : friend.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold text-[#64748b] hover:text-[#A6351E] hover:bg-[#F6EBE7] transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t("nav.signOut")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-white/70 bg-white/75 backdrop-blur-md sticky top-0 h-screen overflow-y-auto shadow-[1px_0_24px_rgba(37,99,235,0.05)]">
        {sidebarContent}
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 w-full max-w-full bg-white/85 backdrop-blur-md border-b border-white/70 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 shadow-2xs">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#0f172a] text-white flex items-center justify-center text-base shrink-0">
            🕯️
          </span>
          <span className="font-serif-editorial text-lg font-medium text-[#0f172a] truncate">
            Gather
          </span>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-[#2563eb] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-white border border-[#bfdbfe] text-[#0f172a] shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#f1f5f9] h-full shadow-2xl z-50 overflow-y-auto">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-full min-w-0 overflow-x-hidden">
        {announcementBanner && (
          <div className="bg-gradient-to-r from-[#0f172a] via-[#4A2E20] to-[#2563eb] text-white px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 text-center">
            <Megaphone className="w-4 h-4 shrink-0 text-[#93c5fd]" />
            <span>{announcementBanner}</span>
          </div>
        )}
        {children}
      </main>

      {/* Shared Modals */}
      <CreateCircleModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        userId={profile.id}
        promptLibrary={promptLibrary}
      />
      <JoinByCodeModal open={joinOpen} onClose={() => setJoinOpen(false)} />
      <EditProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={profile}
      />
    </div>
  );
}
