"use client";

import { AVATAR_COLORS, getInitials, getSafeCoverUrl } from "@/lib/themes";

export default function UserAvatar({
  name,
  avatarColor,
  avatarUrl,
  sizeClass = "w-9 h-9",
  textClass = "text-xs",
  children,
}: {
  name: string;
  avatarColor?: string | null;
  avatarUrl?: string | null;
  sizeClass?: string;
  textClass?: string;
  children?: React.ReactNode;
}) {
  const safeUrl = getSafeCoverUrl(avatarUrl);
  const colorClass =
    AVATAR_COLORS[avatarColor || "terracotta"] || AVATAR_COLORS.terracotta;

  return (
    <div className={`relative ${sizeClass} shrink-0`}>
      <div
        className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center font-bold ${textClass} ${
          safeUrl ? "bg-[#e0f2fe] ring-1 ring-white/80" : colorClass
        }`}
      >
        {safeUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeUrl}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          getInitials(name || "Friend")
        )}
      </div>
      {children}
    </div>
  );
}
