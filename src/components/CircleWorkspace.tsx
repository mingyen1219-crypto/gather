"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type {
  Circle,
  CommentRow,
  DailyMoment,
  MusicShare,
  Profile,
  PromptLibraryItem,
  PromptResponse,
  ReactionRow,
  WeeklyPrompt,
} from "@/lib/database.types";
import {
  AVATAR_COLORS,
  CIRCLE_THEMES,
  MOMENT_TAGS,
  MOOD_OPTIONS,
  MUSIC_VIBE_TAGS,
  PROMPT_CATEGORIES,
  formatRelativeTime,
  getInitials,
  getMusicEmbedInfo,
  getSafeSongUrl,
  uploadCirclePhotos,
} from "@/lib/themes";
import {
  InviteFriendsModal,
  NewWeeklyPromptModal,
} from "@/components/CircleModals";
import {
  FeedItemInteractions,
  PhotoGridWithLightbox,
} from "@/components/FeedItemInteractions";
import {
  Archive,
  Camera,
  CheckCircle2,
  Disc3,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Music,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

export default function CircleWorkspace({
  circle,
  currentUserId,
  members,
  profilesById,
  activePrompt,
  archivedPrompts,
  responses,
  dailyMoments,
  musicShares,
  comments,
  reactions,
  promptLibrary,
  signedUrls,
  initialTab = "weekly",
}: {
  circle: Circle;
  currentUserId: string;
  members: { user_id: string; role: string; joined_at: string }[];
  profilesById: Record<string, Profile>;
  activePrompt: WeeklyPrompt | null;
  archivedPrompts: WeeklyPrompt[];
  responses: PromptResponse[];
  dailyMoments: DailyMoment[];
  musicShares: MusicShare[];
  comments: CommentRow[];
  reactions: ReactionRow[];
  promptLibrary: PromptLibraryItem[];
  signedUrls: Record<string, string>;
  initialTab?: "weekly" | "daily" | "archive" | "music";
}) {
  const router = useRouter();
  const supabase = createClient();
  const theme = CIRCLE_THEMES[circle.cover_theme] || CIRCLE_THEMES.terracotta;

  const [tab, setTab] = useState<"weekly" | "daily" | "archive" | "music">(initialTab);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [newPromptOpen, setNewPromptOpen] = useState(false);

  // Weekly response composer state
  const [answerText, setAnswerText] = useState("");
  const [answerMood, setAnswerMood] = useState<string>("☕ Cozy");
  const [answerFiles, setAnswerFiles] = useState<File[]>([]);
  const [answerPreviews, setAnswerPreviews] = useState<string[]>([]);
  const [postingAnswer, setPostingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const answerFileInputRef = useRef<HTMLInputElement>(null);

  // Daily moment composer state
  const [momentCaption, setMomentCaption] = useState("");
  const [momentTag, setMomentTag] = useState("daily");
  const [momentLocation, setMomentLocation] = useState("");
  const [momentFiles, setMomentFiles] = useState<File[]>([]);
  const [momentPreviews, setMomentPreviews] = useState<string[]>([]);
  const [postingMoment, setPostingMoment] = useState(false);
  const [momentError, setMomentError] = useState<string | null>(null);
  const momentFileInputRef = useRef<HTMLInputElement>(null);

  // Music Time composer state
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [songUrl, setSongUrl] = useState("");
  const [songNote, setSongNote] = useState("");
  const [songVibe, setSongVibe] = useState("chill");
  const [postingSong, setPostingSong] = useState(false);
  const [songError, setSongError] = useState<string | null>(null);

  const activeResponses = activePrompt
    ? responses.filter((r) => r.prompt_id === activePrompt.id)
    : [];

  const answeredUserIds = new Set(activeResponses.map((r) => r.user_id));
  const hasCurrentUserAnswered = answeredUserIds.has(currentUserId);

  function handleSelectFiles(
    e: React.ChangeEvent<HTMLInputElement>,
    target: "answer" | "moment"
  ) {
    const selected = Array.from(e.target.files || []).slice(0, 4);
    if (selected.length === 0) return;
    const urls = selected.map((file) => URL.createObjectURL(file));
    if (target === "answer") {
      setAnswerFiles((prev) => [...prev, ...selected].slice(0, 4));
      setAnswerPreviews((prev) => [...prev, ...urls].slice(0, 4));
    } else {
      setMomentFiles((prev) => [...prev, ...selected].slice(0, 4));
      setMomentPreviews((prev) => [...prev, ...urls].slice(0, 4));
    }
    e.target.value = "";
  }

  function removeQueuedFile(index: number, target: "answer" | "moment") {
    if (target === "answer") {
      setAnswerFiles((prev) => prev.filter((_, i) => i !== index));
      setAnswerPreviews((prev) => prev.filter((_, i) => i !== index));
    } else {
      setMomentFiles((prev) => prev.filter((_, i) => i !== index));
      setMomentPreviews((prev) => prev.filter((_, i) => i !== index));
    }
  }

  async function handlePostWeeklyAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activePrompt) return;
    if (!answerText.trim() && answerFiles.length === 0) return;

    setPostingAnswer(true);
    setAnswerError(null);
    try {
      let uploadedPaths: string[] = [];
      if (answerFiles.length > 0) {
        uploadedPaths = await uploadCirclePhotos(
          supabase,
          circle.id,
          currentUserId,
          answerFiles
        );
      }

      const { error } = await supabase.from("prompt_responses").insert({
        prompt_id: activePrompt.id,
        circle_id: circle.id,
        user_id: currentUserId,
        content: answerText.trim(),
        mood: answerMood || null,
        photo_paths: uploadedPaths,
      });

      if (error) throw error;

      setAnswerText("");
      setAnswerFiles([]);
      setAnswerPreviews([]);
      router.refresh();
    } catch (err) {
      setAnswerError(
        err instanceof Error ? err.message : "Could not share your answer"
      );
    } finally {
      setPostingAnswer(false);
    }
  }

  async function handlePostDailyMoment(e: React.FormEvent) {
    e.preventDefault();
    if (!momentCaption.trim() && momentFiles.length === 0) return;

    setPostingMoment(true);
    setMomentError(null);
    try {
      let uploadedPaths: string[] = [];
      if (momentFiles.length > 0) {
        uploadedPaths = await uploadCirclePhotos(
          supabase,
          circle.id,
          currentUserId,
          momentFiles
        );
      }

      const { error } = await supabase.from("daily_moments").insert({
        circle_id: circle.id,
        user_id: currentUserId,
        caption: momentCaption.trim(),
        moment_tag: momentTag,
        location_label: momentLocation.trim() || null,
        photo_paths: uploadedPaths,
      });

      if (error) throw error;

      setMomentCaption("");
      setMomentLocation("");
      setMomentFiles([]);
      setMomentPreviews([]);
      router.refresh();
    } catch (err) {
      setMomentError(
        err instanceof Error ? err.message : "Could not post moment"
      );
    } finally {
      setPostingMoment(false);
    }
  }

  async function handleDeleteResponse(id: number) {
    await supabase.from("prompt_responses").delete().eq("id", id);
    router.refresh();
  }

  async function handleDeleteMoment(id: number) {
    await supabase.from("daily_moments").delete().eq("id", id);
    router.refresh();
  }

  async function handlePostSong(e: React.FormEvent) {
    e.preventDefault();
    if (!songTitle.trim() || !songArtist.trim()) return;

    const trimmedUrl = songUrl.trim();
    if (trimmedUrl && !getSafeSongUrl(trimmedUrl)) {
      setSongError("Please enter a valid https:// link (Spotify, YouTube, Apple Music, etc.)");
      return;
    }

    setPostingSong(true);
    setSongError(null);
    try {
      const { error } = await supabase.from("music_shares").insert({
        circle_id: circle.id,
        user_id: currentUserId,
        title: songTitle.trim(),
        artist: songArtist.trim(),
        song_url: trimmedUrl || null,
        note: songNote.trim(),
        vibe_tag: songVibe,
      });
      if (error) throw error;

      setSongTitle("");
      setSongArtist("");
      setSongUrl("");
      setSongNote("");
      router.refresh();
    } catch (err) {
      setSongError(err instanceof Error ? err.message : "Could not share song");
    } finally {
      setPostingSong(false);
    }
  }

  async function handleDeleteSong(id: number) {
    await supabase.from("music_shares").delete().eq("id", id);
    router.refresh();
  }

  // Gather all circle photos for the Memory Archive Scrapbook
  const allSharedPhotos: {
    url: string;
    authorName: string;
    caption: string;
    createdAt: string;
  }[] = [];

  for (const moment of dailyMoments) {
    for (const p of moment.photo_paths) {
      if (signedUrls[p]) {
        allSharedPhotos.push({
          url: signedUrls[p],
          authorName: profilesById[moment.user_id]?.display_name || "Friend",
          caption: moment.caption || "Daily snapshot",
          createdAt: moment.created_at,
        });
      }
    }
  }
  for (const resp of responses) {
    for (const p of resp.photo_paths) {
      if (signedUrls[p]) {
        allSharedPhotos.push({
          url: signedUrls[p],
          authorName: profilesById[resp.user_id]?.display_name || "Friend",
          caption: resp.content || "Weekly reflection",
          createdAt: resp.created_at,
        });
      }
    }
  }

  const nextWeekNumber =
    archivedPrompts.length + (activePrompt ? 1 : 0) + 1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-7 py-6 sm:py-9">
      {/* Circle Header Hero Card */}
      <div className="rounded-3xl overflow-hidden bg-white border border-[#EAE1D5] shadow-xs">
        <div
          className={`bg-gradient-to-br ${theme.bannerBg} px-6 py-7 sm:px-8 sm:py-8 text-white relative overflow-hidden`}
        >
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center text-3xl shrink-0 shadow-xs">
                {circle.emoji}
              </div>
              <div>
                <h1 className="font-serif-editorial text-2xl sm:text-3xl font-normal tracking-tight">
                  {circle.name}
                </h1>
                {circle.description && (
                  <p className="text-sm text-white/85 mt-1.5 max-w-xl leading-relaxed">
                    {circle.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white text-[#241F1C] hover:bg-[#FAF6F0] text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#C85A32]" />
                <span>Invite Friends</span>
              </button>
              <button
                type="button"
                onClick={() => setNewPromptOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/35 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>New Week’s Question</span>
              </button>
            </div>
          </div>
        </div>

        {/* Circle Friends & Right-Now Status Strip */}
        <div className="px-6 py-4 bg-[#FDFBF7] border-b border-[#EFE7DC] flex items-center gap-3 overflow-x-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C7E72] shrink-0">
            In This Circle ({members.length})
          </span>
          <div className="flex items-center gap-2.5">
            {members.map((m) => {
              const p = profilesById[m.user_id];
              const name = p?.display_name || "Friend";
              const color =
                AVATAR_COLORS[p?.avatar_color || "terracotta"] ||
                AVATAR_COLORS.terracotta;
              const answered = answeredUserIds.has(m.user_id);

              return (
                <div
                  key={m.user_id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white border border-[#EAE1D5] shrink-0"
                >
                  <div
                    className={`w-6 h-6 rounded-full ${color} text-[10px] font-bold flex items-center justify-center relative`}
                  >
                    {getInitials(name)}
                    {answered && (
                      <span
                        title="Answered this week's question"
                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#3E8E63] ring-2 ring-white"
                      />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-[#241F1C]">
                    {name.split(" ")[0]}
                  </span>
                  {p?.current_status && (
                    <span className="text-[11px] text-[#7C7067] max-w-36 truncate hidden sm:inline">
                      · {p.current_status}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 bg-white flex items-center gap-1 sm:gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab("weekly")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "weekly"
                ? "border-[#C85A32] text-[#241F1C]"
                : "border-transparent text-[#7C7067] hover:text-[#241F1C]"
            }`}
          >
            <MessageSquareHeart className="w-4 h-4 text-[#C85A32]" />
            <span>This Week’s Question</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] text-[#6E635A] text-[11px]">
              {activeResponses.length}/{members.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("daily")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "daily"
                ? "border-[#C85A32] text-[#241F1C]"
                : "border-transparent text-[#7C7067] hover:text-[#241F1C]"
            }`}
          >
            <Camera className="w-4 h-4 text-[#4A7862]" />
            <span>Daily Life & Photos</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] text-[#6E635A] text-[11px]">
              {dailyMoments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("archive")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "archive"
                ? "border-[#C85A32] text-[#241F1C]"
                : "border-transparent text-[#7C7067] hover:text-[#241F1C]"
            }`}
          >
            <Archive className="w-4 h-4 text-[#7A496B]" />
            <span>Memories & Past Weeks</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] text-[#6E635A] text-[11px]">
              {archivedPrompts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("music")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "music"
                ? "border-[#C85A32] text-[#241F1C]"
                : "border-transparent text-[#7C7067] hover:text-[#241F1C]"
            }`}
          >
            <Music className="w-4 h-4 text-[#3D6B88]" />
            <span>Music Time</span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] text-[#6E635A] text-[11px]">
              {musicShares.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: THIS WEEK'S QUESTION */}
      {tab === "weekly" && (
        <div className="mt-6 space-y-6">
          {activePrompt ? (
            <>
              {/* Featured Editorial Question Card */}
              <div className="rounded-3xl bg-[#FFFDF9] border border-[#E7DDD0] p-6 sm:p-8 shadow-xs relative overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        (
                          PROMPT_CATEGORIES[activePrompt.category] ||
                          PROMPT_CATEGORIES.daily_life
                        ).pillClass
                      }`}
                    >
                      <span>
                        {
                          (
                            PROMPT_CATEGORIES[activePrompt.category] ||
                            PROMPT_CATEGORIES.daily_life
                          ).emoji
                        }
                      </span>
                      <span>{activePrompt.week_label}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#6E635A]">
                    <CheckCircle2 className="w-4 h-4 text-[#3E8E63]" />
                    <span>
                      <strong>{answeredUserIds.size}</strong> of{" "}
                      <strong>{members.length}</strong> friends shared
                    </span>
                  </div>
                </div>

                <h2 className="font-serif-editorial text-2xl sm:text-[1.95rem] leading-[1.25] text-[#241F1C] mt-4">
                  “{activePrompt.question}”
                </h2>

                {activePrompt.prompt_note && (
                  <p className="mt-3 text-sm text-[#6E635A] italic">
                    Note from{" "}
                    {activePrompt.created_by
                      ? profilesById[activePrompt.created_by]?.display_name?.split(
                          " "
                        )[0] || "host"
                      : "host"}
                    : {activePrompt.prompt_note}
                  </p>
                )}
              </div>

              {/* Answer Composer */}
              <form
                onSubmit={handlePostWeeklyAnswer}
                className="rounded-3xl bg-white border border-[#EAE1D5] p-5 sm:p-6 shadow-xs"
              >
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-[#241F1C]">
                    {hasCurrentUserAnswered
                      ? "Add another reflection or photo to this week’s thread"
                      : "Share your answer with the circle"}
                  </p>
                  <span className="text-xs text-[#8C7E72]">Open thread</span>
                </div>

                {answerError && (
                  <div className="mb-3 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
                    {answerError}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write freely — a story from your week, a memory it sparked, or what life feels like right now..."
                  className="w-full px-4 py-3 rounded-2xl border border-[#E3D9CC] bg-[#FCF9F5] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C85A32]/25 focus:border-[#C85A32]"
                />

                {/* Queued Photo Previews */}
                {answerPreviews.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {answerPreviews.map((src, idx) => (
                      <div
                        key={src}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#DFD5C8]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt="Upload preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeQueuedFile(idx, "answer")}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center flex-wrap gap-2">
                    <input
                      ref={answerFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleSelectFiles(e, "answer")}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => answerFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EAE0D3] text-xs font-semibold text-[#4A413B] transition cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[#C85A32]" />
                      <span>Add Photos</span>
                    </button>

                    <select
                      value={answerMood}
                      onChange={(e) => setAnswerMood(e.target.value)}
                      aria-label="Select mood"
                      className="px-3 py-1.5 rounded-xl bg-[#F5EFE6] text-xs font-semibold text-[#4A413B] border-none focus:outline-none cursor-pointer"
                    >
                      <option value="">No mood tag</option>
                      {MOOD_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      postingAnswer ||
                      (!answerText.trim() && answerFiles.length === 0)
                    }
                    className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 ${theme.buttonBg}`}
                  >
                    {postingAnswer ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sharing...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Post Answer</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Friends' Weekly Answers Thread */}
              <div className="space-y-4">
                {activeResponses.map((resp) => {
                  const author = profilesById[resp.user_id];
                  const authorName = author?.display_name || "Friend";
                  const avatarColor =
                    AVATAR_COLORS[author?.avatar_color || "terracotta"] ||
                    AVATAR_COLORS.terracotta;
                  const itemReactions = reactions.filter(
                    (r) => r.prompt_response_id === resp.id
                  );
                  const itemComments = comments.filter(
                    (c) => c.prompt_response_id === resp.id
                  );

                  return (
                    <article
                      key={resp.id}
                      className="rounded-3xl bg-white border border-[#EAE1D5] p-6 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full ${avatarColor} text-xs font-bold flex items-center justify-center shrink-0`}
                          >
                            {getInitials(authorName)}
                          </div>
                          <div>
                            <div className="flex items-center flex-wrap gap-2">
                              <h3 className="text-sm font-bold text-[#241F1C]">
                                {authorName}
                              </h3>
                              {resp.mood && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#F6EFE6] text-[11px] font-medium text-[#6E5D4F]">
                                  {resp.mood}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#8C7E72]">
                              {formatRelativeTime(resp.created_at)}
                            </p>
                          </div>
                        </div>

                        {resp.user_id === currentUserId && (
                          <button
                            type="button"
                            title="Delete your response"
                            onClick={() => handleDeleteResponse(resp.id)}
                            className="p-1.5 rounded-lg text-[#B0A396] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {resp.content && (
                        <p className="mt-4 text-[15px] text-[#2F2925] leading-relaxed whitespace-pre-line">
                          {resp.content}
                        </p>
                      )}

                      <PhotoGridWithLightbox
                        photoPaths={resp.photo_paths}
                        signedUrls={signedUrls}
                      />

                      <FeedItemInteractions
                        circleId={circle.id}
                        currentUserId={currentUserId}
                        targetType="prompt_response"
                        targetId={resp.id}
                        reactions={itemReactions}
                        comments={itemComments}
                        profilesById={profilesById}
                      />
                    </article>
                  );
                })}

                {activeResponses.length === 0 && (
                  <div className="rounded-3xl bg-[#F7F2EA] border border-dashed border-[#DDD1C2] p-10 text-center">
                    <p className="font-serif-editorial text-xl text-[#241F1C]">
                      You get to break the ice this week!
                    </p>
                    <p className="text-sm text-[#786D64] mt-1">
                      Share the first story or snapshot above so your friends
                      can chime in.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-3xl bg-white border border-[#EAE1D5] p-10 text-center">
              <p className="font-serif-editorial text-2xl text-[#241F1C]">
                Ready for a fresh weekly question?
              </p>
              <p className="text-sm text-[#6E635A] mt-2 max-w-md mx-auto">
                Pick one from Gather’s curated library of daily-life & memory
                prompts, or write your own for the group.
              </p>
              <button
                type="button"
                onClick={() => setNewPromptOpen(true)}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Choose This Week’s Question</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DAILY LIFE & PHOTOS */}
      {tab === "daily" && (
        <div className="mt-6 space-y-6">
          {/* Daily Moment & Photo Composer */}
          <form
            onSubmit={handlePostDailyMoment}
            className="rounded-3xl bg-white border border-[#EAE1D5] p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-serif-editorial text-xl text-[#241F1C]">
                  Share a slice of your day
                </h2>
                <p className="text-xs text-[#7C7067]">
                  Candid camera-roll photos, little life updates, old memories,
                  or hangout ideas.
                </p>
              </div>
            </div>

            {momentError && (
              <div className="mb-3 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
                {momentError}
              </div>
            )}

            {/* Tag Selector */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {Object.entries(MOMENT_TAGS).map(([key, tag]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMomentTag(key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    momentTag === key
                      ? "bg-[#241F1C] text-white"
                      : "bg-[#F5EFE6] text-[#5E534B] hover:bg-[#EAE0D3]"
                  }`}
                >
                  {tag.emoji} {tag.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={momentCaption}
              onChange={(e) => setMomentCaption(e.target.value)}
              placeholder="What are you up to today? Drop a photo or quick message for everyone..."
              className="w-full px-4 py-3 rounded-2xl border border-[#E3D9CC] bg-[#FCF9F5] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C85A32]/25 focus:border-[#C85A32]"
            />

            {momentPreviews.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2.5">
                {momentPreviews.map((src, idx) => (
                  <div
                    key={src}
                    className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#DFD5C8]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt="Moment preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeQueuedFile(idx, "moment")}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center flex-wrap gap-2">
                <input
                  ref={momentFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleSelectFiles(e, "moment")}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => momentFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EEF5F1] hover:bg-[#DCECE2] text-xs font-semibold text-[#2E5B43] transition cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Photos</span>
                </button>

                <div className="relative flex items-center">
                  <MapPin className="w-3.5 h-3.5 text-[#8C7E72] absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={80}
                    value={momentLocation}
                    onChange={(e) => setMomentLocation(e.target.value)}
                    placeholder="Add place (optional)"
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F5EFE6] text-xs text-[#3D352F] placeholder:text-[#8C7E72] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  postingMoment ||
                  (!momentCaption.trim() && momentFiles.length === 0)
                }
                className="px-5 py-2.5 rounded-xl bg-[#241F1C] hover:bg-[#3A322D] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {postingMoment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Posting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Share Moment</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Daily Moments Feed */}
          <div className="space-y-4">
            {dailyMoments.map((moment) => {
              const author = profilesById[moment.user_id];
              const authorName = author?.display_name || "Friend";
              const avatarColor =
                AVATAR_COLORS[author?.avatar_color || "sage"] ||
                AVATAR_COLORS.sage;
              const tagInfo =
                MOMENT_TAGS[moment.moment_tag] || MOMENT_TAGS.daily;
              const itemReactions = reactions.filter(
                (r) => r.daily_moment_id === moment.id
              );
              const itemComments = comments.filter(
                (c) => c.daily_moment_id === moment.id
              );

              return (
                <article
                  key={moment.id}
                  className="rounded-3xl bg-white border border-[#EAE1D5] p-6 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-full ${avatarColor} text-xs font-bold flex items-center justify-center shrink-0`}
                      >
                        {getInitials(authorName)}
                      </div>
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="text-sm font-bold text-[#241F1C]">
                            {authorName}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${tagInfo.badgeClass}`}
                          >
                            {tagInfo.emoji} {tagInfo.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#8C7E72] mt-0.5">
                          <span>{formatRelativeTime(moment.created_at)}</span>
                          {moment.location_label && (
                            <span className="inline-flex items-center gap-1 text-[#6E635A]">
                              · <MapPin className="w-3 h-3" />
                              {moment.location_label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {moment.user_id === currentUserId && (
                      <button
                        type="button"
                        title="Delete moment"
                        onClick={() => handleDeleteMoment(moment.id)}
                        className="p-1.5 rounded-lg text-[#B0A396] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {moment.caption && (
                    <p className="mt-3.5 text-[15px] text-[#2F2925] leading-relaxed whitespace-pre-line">
                      {moment.caption}
                    </p>
                  )}

                  <PhotoGridWithLightbox
                    photoPaths={moment.photo_paths}
                    signedUrls={signedUrls}
                  />

                  <FeedItemInteractions
                    circleId={circle.id}
                    currentUserId={currentUserId}
                    targetType="daily_moment"
                    targetId={moment.id}
                    reactions={itemReactions}
                    comments={itemComments}
                    profilesById={profilesById}
                  />
                </article>
              );
            })}

            {dailyMoments.length === 0 && (
              <div className="rounded-3xl bg-[#F7F2EA] border border-dashed border-[#DDD1C2] p-10 text-center">
                <p className="font-serif-editorial text-xl text-[#241F1C]">
                  Your circle’s daily scrapbook starts here
                </p>
                <p className="text-sm text-[#786D64] mt-1">
                  Post a photo from your walk, your desk coffee, or a memory you
                  stumbled across today.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MEMORY ARCHIVE & SHARED PHOTO WALL */}
      {tab === "archive" && (
        <div className="mt-6 space-y-8">
          {/* Shared Photo Scrapbook */}
          <section className="rounded-3xl bg-white border border-[#EAE1D5] p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#C85A32]">
                  Circle Scrapbook
                </p>
                <h2 className="font-serif-editorial text-2xl text-[#241F1C] mt-0.5">
                  Shared Photos ({allSharedPhotos.length})
                </h2>
              </div>
            </div>

            {allSharedPhotos.length > 0 ? (
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {allSharedPhotos.map((item, idx) => (
                  <div
                    key={`${item.url}-${idx}`}
                    className="group rounded-2xl overflow-hidden border border-[#EAE1D5] bg-[#FAF6F0]"
                  >
                    <div className="aspect-square overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.caption}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-semibold text-[#241F1C] truncate">
                        {item.authorName}
                      </p>
                      <p className="text-[11px] text-[#786D64] truncate">
                        {item.caption}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#786D64]">
                Every photo uploaded to weekly prompts or daily moments will
                collect here into a shared visual keepsake.
              </p>
            )}
          </section>

          {/* Archived Weekly Questions Timeline */}
          <section className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#7A496B]">
                Keepsake Timeline
              </p>
              <h2 className="font-serif-editorial text-2xl text-[#241F1C] mt-0.5">
                Past Weekly Questions
              </h2>
            </div>

            {archivedPrompts.map((prompt) => {
              const pastResponses = responses.filter(
                (r) => r.prompt_id === prompt.id
              );
              const cat =
                PROMPT_CATEGORIES[prompt.category] || PROMPT_CATEGORIES.memories;

              return (
                <div
                  key={prompt.id}
                  className="rounded-3xl bg-white border border-[#EAE1D5] p-6 sm:p-7 space-y-4"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${cat.pillClass}`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{prompt.week_label}</span>
                    </span>
                    <span className="text-xs text-[#8C7E72]">
                      {pastResponses.length}{" "}
                      {pastResponses.length === 1 ? "answer" : "answers"} saved
                    </span>
                  </div>

                  <h3 className="font-serif-editorial text-xl sm:text-2xl text-[#241F1C]">
                    “{prompt.question}”
                  </h3>

                  <div className="space-y-3 pt-2">
                    {pastResponses.map((resp) => {
                      const author = profilesById[resp.user_id];
                      const authorName = author?.display_name || "Friend";
                      const color =
                        AVATAR_COLORS[author?.avatar_color || "ocean"] ||
                        AVATAR_COLORS.ocean;

                      return (
                        <div
                          key={resp.id}
                          className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#EDE3D6]"
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-7 h-7 rounded-full ${color} text-[10px] font-bold flex items-center justify-center`}
                            >
                              {getInitials(authorName)}
                            </div>
                            <span className="text-xs font-bold text-[#241F1C]">
                              {authorName}
                            </span>
                            {resp.mood && (
                              <span className="text-[11px] text-[#786D64]">
                                · {resp.mood}
                              </span>
                            )}
                          </div>
                          {resp.content && (
                            <p className="mt-2 text-sm text-[#3A322D] leading-relaxed">
                              {resp.content}
                            </p>
                          )}
                          <PhotoGridWithLightbox
                            photoPaths={resp.photo_paths}
                            signedUrls={signedUrls}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {archivedPrompts.length === 0 && (
              <div className="rounded-3xl bg-[#F7F2EA] border border-dashed border-[#DDD1C2] p-8 text-center text-sm text-[#786D64]">
                When you rotate to a new week’s question, previous questions and
                everyone’s answers are preserved right here forever.
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: MUSIC TIME */}
      {tab === "music" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handlePostSong}
            className="rounded-3xl bg-white border border-[#EAE1D5] p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D6B88]">
                  <Disc3 className="w-3.5 h-3.5" />
                  <span>Circle Listening Room</span>
                </div>
                <h2 className="font-serif-editorial text-xl sm:text-2xl text-[#241F1C] mt-0.5">
                  Share a song with your friends
                </h2>
                <p className="text-xs text-[#7C7067] mt-0.5">
                  Paste a Spotify or YouTube link for an inline player, or any
                  Apple Music / SoundCloud link.
                </p>
              </div>
            </div>

            {songError && (
              <div className="mb-3 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
                {songError}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 mb-3.5">
              {Object.entries(MUSIC_VIBE_TAGS).map(([key, tag]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSongVibe(key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    songVibe === key
                      ? "bg-[#241F1C] text-white"
                      : "bg-[#F5EFE6] text-[#5E534B] hover:bg-[#EAE0D3]"
                  }`}
                >
                  {tag.emoji} {tag.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={140}
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder="Song title (e.g. Put Your Records On)"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E3D9CC] bg-[#FCF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
              />
              <input
                type="text"
                required
                maxLength={140}
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                placeholder="Artist (e.g. Corinne Bailey Rae)"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E3D9CC] bg-[#FCF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
              />
            </div>

            <div className="mt-3 relative flex items-center">
              <Link2 className="w-4 h-4 text-[#8C7E72] absolute left-3.5 pointer-events-none" />
              <input
                type="url"
                maxLength={500}
                value={songUrl}
                onChange={(e) => setSongUrl(e.target.value)}
                placeholder="Optional link: Spotify, YouTube, Apple Music..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3D9CC] bg-[#FCF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
              />
            </div>

            <textarea
              rows={2}
              maxLength={1000}
              value={songNote}
              onChange={(e) => setSongNote(e.target.value)}
              placeholder="Why are you sharing this song? When should everyone listen?"
              className="mt-3 w-full px-4 py-2.5 rounded-xl border border-[#E3D9CC] bg-[#FCF9F5] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
            />

            <div className="mt-3.5 flex justify-end">
              <button
                type="submit"
                disabled={postingSong || !songTitle.trim() || !songArtist.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#241F1C] hover:bg-[#3A322D] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {postingSong ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sharing...</span>
                  </>
                ) : (
                  <>
                    <Music className="w-3.5 h-3.5" />
                    <span>Share Song</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {musicShares.map((song) => {
              const author = profilesById[song.user_id];
              const authorName = author?.display_name || "Friend";
              const avatarColor =
                AVATAR_COLORS[author?.avatar_color || "ocean"] ||
                AVATAR_COLORS.ocean;
              const vibeInfo =
                MUSIC_VIBE_TAGS[song.vibe_tag] || MUSIC_VIBE_TAGS.chill;
              const safeUrl = getSafeSongUrl(song.song_url);
              const embedInfo = getMusicEmbedInfo(song.song_url);
              const itemReactions = reactions.filter(
                (r) => r.music_share_id === song.id
              );
              const itemComments = comments.filter(
                (c) => c.music_share_id === song.id
              );

              return (
                <article
                  key={song.id}
                  className="rounded-3xl bg-white border border-[#EAE1D5] p-6 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-full ${avatarColor} text-xs font-bold flex items-center justify-center shrink-0`}
                      >
                        {getInitials(authorName)}
                      </div>
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="text-sm font-bold text-[#241F1C]">
                            {authorName}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${vibeInfo.badgeClass}`}
                          >
                            {vibeInfo.emoji} {vibeInfo.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#8C7E72] mt-0.5">
                          shared a song · {formatRelativeTime(song.created_at)}
                        </p>
                      </div>
                    </div>

                    {song.user_id === currentUserId && (
                      <button
                        type="button"
                        title="Delete song"
                        aria-label="Delete shared song"
                        onClick={() => handleDeleteSong(song.id)}
                        className="p-1.5 rounded-lg text-[#B0A396] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Vinyl-inspired Track Header Card */}
                  <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-[#2B211D] via-[#352B27] to-[#283B47] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                        <Disc3 className="w-6 h-6 text-[#F3B391]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-serif-editorial text-lg leading-tight truncate">
                          {song.title}
                        </p>
                        <p className="text-xs text-white/75 truncate mt-0.5">
                          {song.artist}
                        </p>
                      </div>
                    </div>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-white text-[#241F1C] hover:bg-[#FAF6F0] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition"
                      >
                        <span>Listen</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {embedInfo?.provider === "spotify" && (
                    <div className="mt-3 rounded-2xl overflow-hidden border border-[#EAE1D5]">
                      <iframe
                        src={embedInfo.embedUrl}
                        width="100%"
                        height="152"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        title={`${song.title} by ${song.artist}`}
                        className="block"
                      />
                    </div>
                  )}

                  {embedInfo?.provider === "youtube" && (
                    <div className="mt-3 rounded-2xl overflow-hidden border border-[#EAE1D5] aspect-video max-w-xl bg-black">
                      <iframe
                        src={embedInfo.embedUrl}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                        title={`${song.title} by ${song.artist}`}
                        className="w-full h-full"
                      />
                    </div>
                  )}

                  {song.note && (
                    <p className="mt-3.5 text-[15px] text-[#2F2925] leading-relaxed whitespace-pre-line">
                      {song.note}
                    </p>
                  )}

                  <FeedItemInteractions
                    circleId={circle.id}
                    currentUserId={currentUserId}
                    targetType="music_share"
                    targetId={song.id}
                    reactions={itemReactions}
                    comments={itemComments}
                    profilesById={profilesById}
                  />
                </article>
              );
            })}

            {musicShares.length === 0 && (
              <div className="rounded-3xl bg-[#F7F2EA] border border-dashed border-[#DDD1C2] p-10 text-center">
                <p className="font-serif-editorial text-xl text-[#241F1C]">
                  Queue up the first track for your circle 🎵
                </p>
                <p className="text-sm text-[#786D64] mt-1">
                  Share a song stuck in your head, a throwback classic, or
                  something cozy for tonight.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Circle Modals */}
      <InviteFriendsModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        circle={circle}
      />
      <NewWeeklyPromptModal
        open={newPromptOpen}
        onClose={() => setNewPromptOpen(false)}
        circleId={circle.id}
        userId={currentUserId}
        nextWeekNumber={nextWeekNumber}
        promptLibrary={promptLibrary}
      />
    </div>
  );
}
