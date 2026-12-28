"use client";

import { useState } from "react";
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
import {
  Home,
  LogOut,
  Megaphone,
  Menu,
  Pencil,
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
  promptLibrary,
  isAdmin = false,
  announcementBanner = "",
  children,
}: {
  profile: Profile;
  userEmail: string;
  circles: Circle[];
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
  const isDemoUser = userEmail.endsWith("@gather.demo");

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
            <span className="w-9 h-9 rounded-xl bg-[#241F1C] text-white flex items-center justify-center text-lg shadow-xs">
              🕯️
            </span>
            <div>
              <span className="font-serif-editorial text-xl font-medium tracking-tight text-[#241F1C] block leading-none">
                Gather
              </span>
              <span className="text-[11px] text-[#7C7067]">
                Weekly rituals & life lately
              </span>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-[#EFE7DC] text-[#6E635A]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Signed-in User Card */}
        <div className="mt-6 p-3.5 rounded-2xl bg-white border border-[#EAE1D5] shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-full ${avatarClass} text-xs font-bold flex items-center justify-center shrink-0`}
              >
                {getInitials(profile.display_name)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#241F1C] truncate">
                  {profile.display_name}
                </p>
                <p className="text-xs text-[#7C7067] truncate">
                  {profile.current_status || "Set a little status..."}
                </p>
              </div>
            </div>
            <button
              type="button"
              title="Edit your profile & status"
              onClick={() => setProfileOpen(true)}
              className="p-1.5 rounded-lg hover:bg-[#F5EFE6] text-[#7C7067] hover:text-[#241F1C] shrink-0 cursor-pointer"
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
                ? "bg-[#241F1C] text-white"
                : "text-[#574E47] hover:bg-[#EFE7DC]"
            }`}
          >
            <Home className="w-4 h-4" />
            <span>All Circles Home</span>
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                pathname.startsWith("/admin")
                  ? "bg-[#241F1C] text-[#F3B391]"
                  : "text-[#574E47] hover:bg-[#EFE7DC]"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Console</span>
            </Link>
          )}
        </nav>

        {/* Friend Circles List */}
        <div className="mt-6">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#877A70]">
              Your Friend Circles
            </span>
            <span className="text-[11px] font-semibold text-[#877A70]">
              {circles.length}
            </span>
          </div>

          <div className="space-y-1">
            {circles.map((circle) => {
              const active = pathname === `/circles/${circle.id}`;
              return (
                <Link
                  key={circle.id}
                  href={`/circles/${circle.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
                    active
                      ? "bg-[#F3E3D8] text-[#8E3818] font-semibold border border-[#E5C7B4]"
                      : "text-[#3D352F] hover:bg-[#EFE7DC] font-medium"
                  }`}
                >
                  <span className="text-base shrink-0">{circle.emoji}</span>
                  <span className="truncate">{circle.name}</span>
                </Link>
              );
            })}

            {circles.length === 0 && (
              <p className="px-3 py-3 text-xs text-[#7C7067] bg-[#F4EFE8] rounded-xl">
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
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Circle</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setJoinOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-[#F5EFE6] border border-[#DFD5C8] text-[#241F1C] text-xs font-semibold transition cursor-pointer"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Join Code</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Demo Switcher & Sign Out */}
      <div className="pt-4 border-t border-[#E6DDD0] space-y-3">
        {isDemoUser && (
          <div className="p-3 rounded-2xl bg-[#F2EBE1] border border-[#E3D8C8]">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8C4623]">
              <Users className="w-3.5 h-3.5" />
              <span>Demo Perspective</span>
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
                        ? "bg-[#241F1C] text-white"
                        : "bg-white text-[#574E47] hover:bg-[#FFFDF9]"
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
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold text-[#6E635A] hover:text-[#A6351E] hover:bg-[#F6EBE7] transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF6F0]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-[#E8DFD3] bg-[#F7F2EA] sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-xs border-b border-[#E8DFD3] px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-[#241F1C] text-white flex items-center justify-center text-base">
            🕯️
          </span>
          <span className="font-serif-editorial text-lg font-medium text-[#241F1C]">
            Gather
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-[#C85A32] text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-white border border-[#E5DACB] text-[#241F1C]"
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
          <div className="relative w-72 max-w-[85vw] bg-[#F7F2EA] h-full shadow-2xl z-50 overflow-y-auto">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        {announcementBanner && (
          <div className="bg-gradient-to-r from-[#2B211D] via-[#4A2E20] to-[#C85A32] text-white px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 text-center">
            <Megaphone className="w-4 h-4 shrink-0 text-[#F3B391]" />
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
