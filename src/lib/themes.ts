import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export const CIRCLE_THEMES: Record<
  string,
  {
    label: string;
    bannerBg: string;
    softBg: string;
    accentText: string;
    badgeBg: string;
    buttonBg: string;
    ringColor: string;
    swatch: string;
  }
> = {
  terracotta: {
    label: "Terracotta Hearth",
    bannerBg: "from-[#C85A32] via-[#B84C27] to-[#8F381B]",
    softBg: "bg-[#FBF1EC]",
    accentText: "text-[#B84C27]",
    badgeBg: "bg-[#F5E0D6] text-[#9A3A19]",
    buttonBg: "bg-[#C85A32] hover:bg-[#B04B26] text-white",
    ringColor: "ring-[#E6B8A6]",
    swatch: "#C85A32",
  },
  amber: {
    label: "Golden Hour",
    bannerBg: "from-[#C9832B] via-[#B5701D] to-[#8C5311]",
    softBg: "bg-[#FCF5E8]",
    accentText: "text-[#A66316]",
    badgeBg: "bg-[#F6E6C8] text-[#8A4F0E]",
    buttonBg: "bg-[#C9832B] hover:bg-[#B06F1E] text-white",
    ringColor: "ring-[#EAD0A2]",
    swatch: "#C9832B",
  },
  sage: {
    label: "Garden Porch",
    bannerBg: "from-[#4A7862] via-[#3D6853] to-[#2C4F3E]",
    softBg: "bg-[#EEF5F1]",
    accentText: "text-[#3B6651]",
    badgeBg: "bg-[#D9EAE0] text-[#2A4D3C]",
    buttonBg: "bg-[#4A7862] hover:bg-[#3C6552] text-white",
    ringColor: "ring-[#B6D4C3]",
    swatch: "#4A7862",
  },
  ocean: {
    label: "Coastal Train",
    bannerBg: "from-[#3D6B88] via-[#315973] to-[#234358]",
    softBg: "bg-[#EEF4F8]",
    accentText: "text-[#2F5873]",
    badgeBg: "bg-[#D6E5EF] text-[#224359]",
    buttonBg: "bg-[#3D6B88] hover:bg-[#315973] text-white",
    ringColor: "ring-[#B3CFE1]",
    swatch: "#3D6B88",
  },
  plum: {
    label: "Late Night Vinyl",
    bannerBg: "from-[#7A496B] via-[#663A59] to-[#4B2941]",
    softBg: "bg-[#F7EFF5]",
    accentText: "text-[#693B5B]",
    badgeBg: "bg-[#EAD7E4] text-[#522B46]",
    buttonBg: "bg-[#7A496B] hover:bg-[#653A58] text-white",
    ringColor: "ring-[#D5B5CB]",
    swatch: "#7A496B",
  },
};

export const AVATAR_COLORS: Record<string, string> = {
  terracotta: "bg-[#D96B43] text-white",
  amber: "bg-[#D18B32] text-white",
  sage: "bg-[#4D7C65] text-white",
  ocean: "bg-[#3F6F8C] text-white",
  plum: "bg-[#7D4E6E] text-white",
  rose: "bg-[#B8576C] text-white",
};

export const PROMPT_CATEGORIES: Record<
  string,
  { label: string; emoji: string; pillClass: string }
> = {
  daily_life: {
    label: "Daily Life",
    emoji: "☕",
    pillClass: "bg-[#F5E6D8] text-[#8E4B20]",
  },
  memories: {
    label: "Memories & Past",
    emoji: "🎞️",
    pillClass: "bg-[#EAE0F0] text-[#5C3A70]",
  },
  gratitude: {
    label: "Gratitude",
    emoji: "🌿",
    pillClass: "bg-[#DCECE2] text-[#2E5B43]",
  },
  dreams: {
    label: "Future & Plans",
    emoji: "🧭",
    pillClass: "bg-[#DBE8F2] text-[#28516E]",
  },
  fun: {
    label: "Just for Fun",
    emoji: "🎲",
    pillClass: "bg-[#F9E3E8] text-[#8F354B]",
  },
  custom: {
    label: "Circle Original",
    emoji: "✨",
    pillClass: "bg-[#F3E7CE] text-[#7D5714]",
  },
};

const CUSTOM_THEME_STYLES = [
  "bg-[#F9E3E8] text-[#8F354B]",
  "bg-[#F3E7CE] text-[#7D5714]",
  "bg-[#E3EEF7] text-[#28516E]",
  "bg-[#EAE0F0] text-[#5C3A70]",
  "bg-[#DCECE2] text-[#2E5B43]",
  "bg-[#F5E6D8] text-[#8E4B20]",
];

export function normalizeThemeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function formatThemeLabel(key: string): string {
  return key
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getPromptCategoryInfo(categoryKey: string): {
  label: string;
  emoji: string;
  pillClass: string;
} {
  if (PROMPT_CATEGORIES[categoryKey]) {
    return PROMPT_CATEGORIES[categoryKey];
  }
  let hash = 0;
  for (let i = 0; i < categoryKey.length; i++) {
    hash = (hash * 31 + categoryKey.charCodeAt(i)) >>> 0;
  }
  return {
    label: formatThemeLabel(categoryKey) || "Custom",
    emoji: "🏷️",
    pillClass: CUSTOM_THEME_STYLES[hash % CUSTOM_THEME_STYLES.length],
  };
}

export const MOMENT_TAGS: Record<
  string,
  { label: string; emoji: string; badgeClass: string }
> = {
  daily: {
    label: "Everyday Moment",
    emoji: "☕",
    badgeClass: "bg-[#F4EAE0] text-[#7D4E2D]",
  },
  photo: {
    label: "Photo Drop",
    emoji: "📸",
    badgeClass: "bg-[#E2ECE7] text-[#2F5B46]",
  },
  memory: {
    label: "Throwback Memory",
    emoji: "🎞️",
    badgeClass: "bg-[#ECE2F0] text-[#5D3A6E]",
  },
  lifelately: {
    label: "Life Lately",
    emoji: "💌",
    badgeClass: "bg-[#F7E3E7] text-[#87384A]",
  },
  HANGOUT: {
    label: "Get-Together Plan",
    emoji: "🍕",
    badgeClass: "bg-[#E0EAF2] text-[#2B5370]",
  },
};

export const MOOD_OPTIONS = [
  "☕ Cozy",
  "🌅 Nostalgic",
  "✨ Grateful",
  "😂 Laughing",
  "🌿 Peaceful",
  "🥳 Excited",
  "💭 Reflective",
];

export const REACTION_EMOJIS = ["❤️", "🥹", "😂", "✨", "☕", "🔥", "🫂", "🎵"];

export const MUSIC_VIBE_TAGS: Record<
  string,
  { label: string; emoji: string; badgeClass: string }
> = {
  chill: {
    label: "Chill",
    emoji: "☕",
    badgeClass: "bg-[#E5EFEA] text-[#2F5B46]",
  },
  throwback: {
    label: "Throwback",
    emoji: "📼",
    badgeClass: "bg-[#ECE2F0] text-[#5D3A6E]",
  },
  hype: {
    label: "Upbeat",
    emoji: "⚡",
    badgeClass: "bg-[#FCEAD6] text-[#9A4E16]",
  },
  late_night: {
    label: "Late Night",
    emoji: "🌙",
    badgeClass: "bg-[#E2E6F2] text-[#2F3F6B]",
  },
  road_trip: {
    label: "Road Trip",
    emoji: "🚗",
    badgeClass: "bg-[#DBEAF2] text-[#28516E]",
  },
  comfort: {
    label: "On Repeat",
    emoji: "🎧",
    badgeClass: "bg-[#F9E3E8] text-[#8F354B]",
  },
};

export function getSafeSongUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getMusicEmbedInfo(
  raw?: string | null
): { provider: "spotify" | "youtube"; embedUrl: string } | null {
  const safeUrl = getSafeSongUrl(raw);
  if (!safeUrl) return null;
  try {
    const url = new URL(safeUrl);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "open.spotify.com") {
      const match = url.pathname.match(/\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
      if (match) {
        return {
          provider: "spotify",
          embedUrl: `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`,
        };
      }
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) {
        return {
          provider: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${v}`,
        };
      }
    }

    if (host === "youtu.be") {
      const id = url.pathname.slice(1).split("/")[0];
      if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
        return {
          provider: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const CIRCLE_EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: "Nature & Cozy",
    emojis: ["🏕️", "🔥", "🌙", "⭐", "🌈", "🌊", "🍀", "🌻"],
  },
  {
    label: "Music & Fun",
    emojis: ["🎵", "🎸", "🎧", "🎬", "🎮", "📷", "🎨", "📚"],
  },
  {
    label: "Food & Treats",
    emojis: ["☕", "🍕", "🍜", "🍦", "🧋", "🎂", "🍻", "🥐"],
  },
  {
    label: "Places & Life",
    emojis: ["✈️", "🚗", "🏙️", "🏠", "🎓", "💼", "🕯️", "🌿"],
  },
  {
    label: "Vibes & Hearts",
    emojis: ["❤️", "✨", "😂", "🎉", "🫶", "🐾", "🥂", "🌅"],
  },
];

export const CIRCLE_EMOJIS = CIRCLE_EMOJI_GROUPS.flatMap((g) => g.emojis);

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Compresses large client-side images cleanly to WebP/JPEG max 1600px so uploads
 * to Supabase Storage are fast and crisp on mobile & desktop.
 */
export async function compressImageForUpload(file: File): Promise<Blob> {
  if (typeof window === "undefined" || file.type === "image/gif") {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob || file),
        "image/jpeg",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export async function uploadCirclePhotos(
  supabase: SupabaseClient<Database>,
  circleId: number,
  userId: string,
  files: File[]
): Promise<string[]> {
  const uploadedPaths: string[] = [];
  for (const file of files) {
    const processedBlob = await compressImageForUpload(file);
    const ext = file.type === "image/gif" ? "gif" : "jpg";
    const rand = Math.random().toString(36).slice(2, 8);
    const path = `${circleId}/${userId}/${Date.now()}-${rand}.${ext}`;
    const contentType = file.type === "image/gif" ? "image/gif" : "image/jpeg";

    const { error } = await supabase.storage
      .from("circle-media")
      .upload(path, processedBlob, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Photo upload failed: ${error.message}`);
    }
    uploadedPaths.push(path);
  }
  return uploadedPaths;
}

export function getSafeCoverUrl(raw?: string | null): string | null {
  return getSafeSongUrl(raw);
}

export async function uploadCircleCoverPhoto(
  supabase: SupabaseClient<Database>,
  circleId: number,
  file: File
): Promise<string> {
  const processedBlob = await compressImageForUpload(file);
  const ext = file.type === "image/gif" ? "gif" : "jpg";
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${circleId}/cover-${Date.now()}-${rand}.${ext}`;
  const contentType = file.type === "image/gif" ? "image/gif" : "image/jpeg";

  const { error } = await supabase.storage
    .from("circle-covers")
    .upload(path, processedBlob, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Cover upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from("circle-covers").getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadUserAvatar(
  supabase: SupabaseClient<Database>,
  userId: string,
  file: File
): Promise<string> {
  const processedBlob = await compressImageForUpload(file);
  const ext = file.type === "image/gif" ? "gif" : "jpg";
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${userId}/avatar-${Date.now()}-${rand}.${ext}`;
  const contentType = file.type === "image/gif" ? "image/gif" : "image/jpeg";

  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, processedBlob, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Avatar upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Counts consecutive weekly prompts (newest first) with at least 1 answer.
 * If the newest active prompt hasn't been answered yet, checks from the previous
 * prompt so a freshly posted question doesn't prematurely hide the streak.
 */
export function computeWeeklyStreak(
  promptsNewestFirst: { id: number }[],
  answeredPromptIds: Set<number>
): number {
  if (promptsNewestFirst.length === 0) return 0;

  let startIndex = 0;
  if (
    !answeredPromptIds.has(promptsNewestFirst[0].id) &&
    promptsNewestFirst.length > 1
  ) {
    startIndex = 1;
  }

  let streak = 0;
  for (let i = startIndex; i < promptsNewestFirst.length; i++) {
    if (answeredPromptIds.has(promptsNewestFirst[i].id)) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

const MS_PER_DAY = 86400000;
const MS_PER_WEEK = 7 * MS_PER_DAY;
// Jan 1, 1970 was a Thursday; +3 days aligns week boundaries cleanly to Monday 00:00 UTC
function getMondayWeekIndex(timestampMs: number): number {
  return Math.floor((timestampMs + 3 * MS_PER_DAY) / MS_PER_WEEK);
}

/**
 * Computes each member's consecutive active weekly streak inside a circle.
 * Multiple posts in the same week count once. Starts from previous week if the
 * current week has no activity yet so streaks don't drop prematurely.
 */
export function computeMemberWeeklyStreaks(
  activities: { user_id: string; created_at: string }[],
  nowMs: number = Date.now()
): Record<string, number> {
  const weeksByUser = new Map<string, Set<number>>();
  for (const item of activities) {
    const ms = new Date(item.created_at).getTime();
    if (!Number.isFinite(ms)) continue;
    const wk = getMondayWeekIndex(ms);
    let set = weeksByUser.get(item.user_id);
    if (!set) {
      set = new Set<number>();
      weeksByUser.set(item.user_id, set);
    }
    set.add(wk);
  }

  const currentWeek = getMondayWeekIndex(nowMs);
  const result: Record<string, number> = {};

  for (const [userId, weeks] of weeksByUser.entries()) {
    let cursor = weeks.has(currentWeek)
      ? currentWeek
      : weeks.has(currentWeek - 1)
        ? currentWeek - 1
        : null;

    if (cursor === null) {
      result[userId] = 0;
      continue;
    }

    let streak = 0;
    while (weeks.has(cursor)) {
      streak += 1;
      cursor -= 1;
    }
    result[userId] = streak;
  }

  return result;
}
