"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type {
  Circle,
  CommentRow,
  DailyMoment,
  MusicShare,
  Poll,
  PollOption,
  PollVote,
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
  computeMemberWeeklyStreaks,
  computeWeeklyStreak,
  getPromptCategoryInfo,
  formatRelativeTime,
  getInitials,
  getMusicEmbedInfo,
  getSafeCoverUrl,
  getSafeSongUrl,
  uploadCirclePhotos,
} from "@/lib/themes";
import {
  CircleCoverModal,
  CircleEmojiModal,
  InviteFriendsModal,
  NewWeeklyPromptModal,
} from "@/components/CircleModals";
import {
  FeedItemInteractions,
  PhotoGridWithLightbox,
} from "@/components/FeedItemInteractions";
import { useLanguage } from "@/components/LanguageProvider";
import UserAvatar from "@/components/UserAvatar";
import {
  BarChart3,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Disc3,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Music,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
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
  polls,
  pollOptions,
  pollVotes,
  canManagePolls,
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
  polls: Poll[];
  pollOptions: PollOption[];
  pollVotes: PollVote[];
  canManagePolls: boolean;
  comments: CommentRow[];
  reactions: ReactionRow[];
  promptLibrary: PromptLibraryItem[];
  signedUrls: Record<string, string>;
  initialTab?: "weekly" | "daily" | "music" | "polls";
}) {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();
  const theme = CIRCLE_THEMES[circle.cover_theme] || CIRCLE_THEMES.terracotta;

  const [tab, setTab] = useState<"weekly" | "daily" | "music" | "polls">(initialTab);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [newPromptOpen, setNewPromptOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [emojiModalOpen, setEmojiModalOpen] = useState(false);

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

  // Quick Polls composer & voting state
  const [pollComposerOpen, setPollComposerOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollDescription, setPollDescription] = useState("");
  const [useCircleMembers, setUseCircleMembers] = useState(false);
  const [customPollOptions, setCustomPollOptions] = useState<string[]>(["", ""]);
  const [postingPoll, setPostingPoll] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [votingPollId, setVotingPollId] = useState<number | null>(null);

  const [localResponses, setLocalResponses] = useState<PromptResponse[]>([]);
  const [deletedResponseIds, setDeletedResponseIds] = useState<number[]>([]);

  // Past weeks collapsible timeline (most recent 2 expanded by default)
  const [expandedPastWeekIds, setExpandedPastWeekIds] = useState<number[]>(() =>
    archivedPrompts.slice(0, 2).map((p) => p.id)
  );
  const [lateAnswerTextByPrompt, setLateAnswerTextByPrompt] = useState<
    Record<number, string>
  >({});
  const [postingLatePromptId, setPostingLatePromptId] = useState<number | null>(
    null
  );

  function togglePastWeek(promptId: number) {
    setExpandedPastWeekIds((prev) =>
      prev.includes(promptId)
        ? prev.filter((id) => id !== promptId)
        : [...prev, promptId]
    );
  }

  async function handlePostLateAnswer(e: React.FormEvent, promptId: number) {
    e.preventDefault();
    const text = (lateAnswerTextByPrompt[promptId] || "").trim();
    if (!text || postingLatePromptId !== null) return;
    setPostingLatePromptId(promptId);
    try {
      const { data: inserted, error } = await supabase
        .from("prompt_responses")
        .insert({
          prompt_id: promptId,
          circle_id: circle.id,
          user_id: currentUserId,
          content: text,
          mood: null,
          photo_paths: [],
        })
        .select("*")
        .single();
      if (error) throw error;
      if (inserted) {
        setLocalResponses((prev) => [inserted, ...prev]);
      }
      setLateAnswerTextByPrompt((prev) => ({ ...prev, [promptId]: "" }));
      if (!expandedPastWeekIds.includes(promptId)) {
        setExpandedPastWeekIds((prev) => [...prev, promptId]);
      }
      router.refresh();
    } finally {
      setPostingLatePromptId(null);
    }
  }

  // Inline edit state (strictly own posts only)
  const [editingTarget, setEditingTarget] = useState<{
    type: "response" | "moment" | "song";
    id: number;
  } | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [responseOverrides, setResponseOverrides] = useState<
    Record<number, { content: string; updated_at: string }>
  >({});
  const [momentOverrides, setMomentOverrides] = useState<
    Record<number, { caption: string; updated_at: string }>
  >({});
  const [songOverrides, setSongOverrides] = useState<
    Record<number, { note: string; updated_at: string }>
  >({});

  function wasEdited(createdAt: string, updatedAt?: string | null): boolean {
    if (!updatedAt) return false;
    return new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 1500;
  }

  async function handleSavePostEdit() {
    if (!editingTarget || savingEdit) return;
    const trimmed = editText.trim();
    if (!trimmed && editingTarget.type === "response") return;
    setSavingEdit(true);
    setEditError(null);
    const nowIso = new Date().toISOString();
    try {
      if (editingTarget.type === "response") {
        const { error } = await supabase
          .from("prompt_responses")
          .update({ content: trimmed })
          .eq("id", editingTarget.id)
          .eq("user_id", currentUserId);
        if (error) throw error;
        setResponseOverrides((prev) => ({
          ...prev,
          [editingTarget.id]: { content: trimmed, updated_at: nowIso },
        }));
      } else if (editingTarget.type === "moment") {
        const { error } = await supabase
          .from("daily_moments")
          .update({ caption: trimmed })
          .eq("id", editingTarget.id)
          .eq("user_id", currentUserId);
        if (error) throw error;
        setMomentOverrides((prev) => ({
          ...prev,
          [editingTarget.id]: { caption: trimmed, updated_at: nowIso },
        }));
      } else {
        const { error } = await supabase
          .from("music_shares")
          .update({ note: trimmed })
          .eq("id", editingTarget.id)
          .eq("user_id", currentUserId);
        if (error) throw error;
        setSongOverrides((prev) => ({
          ...prev,
          [editingTarget.id]: { note: trimmed, updated_at: nowIso },
        }));
      }
      setEditingTarget(null);
      setEditText("");
      router.refresh();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Could not save your changes"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  const mergedResponses = (() => {
    const byId = new Map<number, PromptResponse>();
    for (const r of responses) {
      if (!deletedResponseIds.includes(r.id)) byId.set(r.id, r);
    }
    for (const r of localResponses) {
      if (!deletedResponseIds.includes(r.id)) byId.set(r.id, r);
    }
    return Array.from(byId.values()).sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  })();

  const activeResponses = activePrompt
    ? mergedResponses.filter((r) => r.prompt_id === activePrompt.id)
    : [];

  const sortedDailyMoments = [...dailyMoments].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const sortedMusicShares = [...musicShares].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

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

      const { data: inserted, error } = await supabase
        .from("prompt_responses")
        .insert({
          prompt_id: activePrompt.id,
          circle_id: circle.id,
          user_id: currentUserId,
          content: answerText.trim(),
          mood: answerMood || null,
          photo_paths: uploadedPaths,
        })
        .select("*")
        .single();

      if (error) throw error;

      if (inserted) {
        setLocalResponses((prev) => [inserted, ...prev]);
      }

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
    setDeletedResponseIds((prev) => [...prev, id]);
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

  function handleToggleCircleMembers() {
    if (!useCircleMembers) {
      const names = members
        .map((m) => profilesById[m.user_id]?.display_name || "Friend")
        .filter(Boolean);
      setCustomPollOptions(names.length >= 2 ? names : ["", ""]);
      setUseCircleMembers(true);
    } else {
      setCustomPollOptions(["", ""]);
      setUseCircleMembers(false);
    }
  }

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    if (!canManagePolls) return;
    const trimmedQuestion = pollQuestion.trim();
    const cleanedOptions = customPollOptions
      .map((o) => o.trim())
      .filter((o) => o.length > 0);

    if (trimmedQuestion.length < 2) {
      setPollError("Please enter a poll question.");
      return;
    }
    if (cleanedOptions.length < 2) {
      setPollError("Please provide at least 2 voting options.");
      return;
    }

    setPostingPoll(true);
    setPollError(null);
    try {
      const { data: createdPoll, error: pollErr } = await supabase
        .from("polls")
        .insert({
          circle_id: circle.id,
          created_by: currentUserId,
          question: trimmedQuestion,
          description: pollDescription.trim(),
        })
        .select("*")
        .single();

      if (pollErr || !createdPoll) throw pollErr || new Error("Could not create poll");

      const optionRows = cleanedOptions.map((label, idx) => ({
        poll_id: createdPoll.id,
        circle_id: circle.id,
        label,
        sort_order: idx,
      }));

      const { error: optErr } = await supabase
        .from("poll_options")
        .insert(optionRows);

      if (optErr) throw optErr;

      setPollQuestion("");
      setPollDescription("");
      setUseCircleMembers(false);
      setCustomPollOptions(["", ""]);
      setPollComposerOpen(false);
      router.refresh();
    } catch (err) {
      setPollError(err instanceof Error ? err.message : "Could not create poll");
    } finally {
      setPostingPoll(false);
    }
  }

  async function handleVote(pollId: number, optionId: number) {
    if (votingPollId !== null) return;
    setVotingPollId(pollId);
    try {
      const existingVote = pollVotes.find(
        (v) => v.poll_id === pollId && v.user_id === currentUserId
      );

      if (existingVote?.option_id === optionId) {
        return;
      }

      if (existingVote) {
        const { error } = await supabase
          .from("poll_votes")
          .update({ option_id: optionId })
          .eq("id", existingVote.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("poll_votes").insert({
          poll_id: pollId,
          option_id: optionId,
          circle_id: circle.id,
          user_id: currentUserId,
        });
        if (error) throw error;
      }
      router.refresh();
    } finally {
      setVotingPollId(null);
    }
  }

  async function handleClearVote(voteId: number) {
    if (votingPollId !== null) return;
    setVotingPollId(-1);
    try {
      await supabase.from("poll_votes").delete().eq("id", voteId);
      router.refresh();
    } finally {
      setVotingPollId(null);
    }
  }

  async function handleDeletePoll(pollId: number) {
    if (!canManagePolls) return;
    if (!window.confirm("Delete this poll and all its votes?")) return;
    await supabase.from("polls").delete().eq("id", pollId);
    router.refresh();
  }

  const myMembership = members.find((m) => m.user_id === currentUserId);
  const isCircleHost =
    circle.created_by === currentUserId ||
    canManagePolls ||
    myMembership?.role === "host" ||
    myMembership?.role === "owner";

  const usedPromptQuestions = [
    ...(activePrompt ? [activePrompt.question] : []),
    ...archivedPrompts.map((p) => p.question),
  ];

  const nextWeekNumber =
    archivedPrompts.length + (activePrompt ? 1 : 0) + 1;
  const coverUrl = getSafeCoverUrl(circle.cover_image_url);

  const allPromptsNewestFirst = [
    ...(activePrompt ? [activePrompt] : []),
    ...archivedPrompts,
  ].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const weeklyStreak = computeWeeklyStreak(
    allPromptsNewestFirst,
    new Set(mergedResponses.map((r) => r.prompt_id))
  );

  const memberStreaks = computeMemberWeeklyStreaks([
    ...mergedResponses.map((r) => ({
      user_id: r.user_id,
      created_at: r.created_at,
    })),
    ...dailyMoments.map((m) => ({
      user_id: m.user_id,
      created_at: m.created_at,
    })),
    ...musicShares.map((s) => ({
      user_id: s.user_id,
      created_at: s.created_at,
    })),
  ]);

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-7 py-5 sm:py-9 overflow-x-hidden">
      {/* Circle Header Hero Card */}
      <div className="w-full max-w-full rounded-3xl overflow-hidden bg-white/90 backdrop-blur-sm border border-white/80 shadow-xs">
        <div
          className={`bg-gradient-to-br ${theme.bannerBg} px-4 py-5 sm:px-8 sm:py-8 text-white relative overflow-hidden`}
        >
          {coverUrl ? (
            <>
              <img
                src={coverUrl}
                alt={`${circle.name} cover`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/30 pointer-events-none" />
            </>
          ) : (
            <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          )}

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <button
                type="button"
                onClick={() => setEmojiModalOpen(true)}
                title="Change circle icon"
                aria-label={`Change icon for ${circle.name}`}
                className="w-14 h-14 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/25 flex items-center justify-center text-3xl shrink-0 shadow-xs transition cursor-pointer hover:scale-105"
              >
                {circle.emoji}
              </button>
              <div>
                <h1 className="font-serif-editorial text-2xl sm:text-3xl font-normal tracking-tight drop-shadow-xs">
                  {circle.name}
                </h1>
                {circle.description && (
                  <p className="text-sm text-white/90 mt-1.5 max-w-xl leading-relaxed drop-shadow-xs">
                    {circle.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCoverModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/40 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {coverUrl ? t("circle.changeCover") : t("circle.coverPhoto")}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white text-[#0f172a] hover:bg-[#f0f9ff] text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#2563eb]" />
                <span>{t("circle.inviteFriends")}</span>
              </button>
              {isCircleHost && (
                <button
                  type="button"
                  onClick={() => setNewPromptOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/35 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t("circle.newWeekQuestion")}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Circle Friends & Right-Now Status Strip */}
        <div className="w-full max-w-full px-4 sm:px-6 py-3.5 sm:py-4 bg-[#f8fafc] border-b border-[#e0f2fe] flex items-center gap-2.5 sm:gap-3 overflow-x-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] shrink-0">
            In This Circle ({members.length})
          </span>
          {weeklyStreak >= 1 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fef3c7] border border-[#fde68a] text-[#92400e] text-[11px] font-bold shrink-0">
              <span>🔥</span>
              <span>
                {weeklyStreak === 1
                  ? t("streak.single")
                  : t("streak.plural").replace("{n}", String(weeklyStreak))}
              </span>
            </span>
          )}
          <div className="flex items-center gap-2.5">
            {members.map((m) => {
              const p = profilesById[m.user_id];
              const name = p?.display_name || "Friend";
              const color =
                AVATAR_COLORS[p?.avatar_color || "terracotta"] ||
                AVATAR_COLORS.terracotta;
              const answered = answeredUserIds.has(m.user_id);
              const memberStreak = memberStreaks[m.user_id] || 0;
              const memberStreakLabel =
                memberStreak === 1
                  ? t("streak.single")
                  : t("streak.plural").replace("{n}", String(memberStreak));

              return (
                <Link
                  key={m.user_id}
                  href={`/profile/${m.user_id}`}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white/90 hover:bg-[#eff6ff] hover:border-[#93c5fd] backdrop-blur-sm border border-white/80 shrink-0 transition"
                >
                  <UserAvatar
                    name={name}
                    avatarColor={p?.avatar_color || "terracotta"}
                    avatarUrl={p?.avatar_url}
                    sizeClass="w-6 h-6"
                    textClass="text-[10px]"
                  >
                    {answered && (
                      <span
                        title="Answered this week's question"
                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#3E8E63] ring-2 ring-white"
                      />
                    )}
                  </UserAvatar>
                  <span className="text-xs font-semibold text-[#0f172a]">
                    {name.split(" ")[0]}
                  </span>
                  {memberStreak >= 1 && (
                    <span
                      title={memberStreakLabel}
                      aria-label={memberStreakLabel}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#fef3c7] border border-[#fde68a] text-[#92400e] text-[10px] font-bold leading-none"
                    >
                      <span>🔥</span>
                      <span>{memberStreak}</span>
                    </span>
                  )}
                  {p?.current_status && (
                    <span className="text-[11px] text-[#64748b] max-w-36 truncate hidden sm:inline">
                      · {p.current_status}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="w-full max-w-full px-2 sm:px-6 bg-white flex items-center gap-1 sm:gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab("weekly")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "weekly"
                ? "border-[#2563eb] text-[#0f172a]"
                : "border-transparent text-[#64748b] hover:text-[#0f172a]"
            }`}
          >
            <MessageSquareHeart className="w-4 h-4 text-[#2563eb]" />
            <span>{t("circle.tabWeekly")}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#f0f9ff] text-[#64748b] text-[11px]">
              {activeResponses.length}/{members.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("daily")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "daily"
                ? "border-[#2563eb] text-[#0f172a]"
                : "border-transparent text-[#64748b] hover:text-[#0f172a]"
            }`}
          >
            <Camera className="w-4 h-4 text-[#4A7862]" />
            <span>{t("circle.tabDaily")}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#f0f9ff] text-[#64748b] text-[11px]">
              {dailyMoments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("music")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "music"
                ? "border-[#2563eb] text-[#0f172a]"
                : "border-transparent text-[#64748b] hover:text-[#0f172a]"
            }`}
          >
            <Music className="w-4 h-4 text-[#3D6B88]" />
            <span>{t("circle.tabMusic")}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#f0f9ff] text-[#64748b] text-[11px]">
              {musicShares.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("polls")}
            className={`py-3.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center gap-2 transition shrink-0 cursor-pointer ${
              tab === "polls"
                ? "border-[#2563eb] text-[#0f172a]"
                : "border-transparent text-[#64748b] hover:text-[#0f172a]"
            }`}
          >
            <BarChart3 className="w-4 h-4 text-[#7A496B]" />
            <span>{t("circle.tabPolls")}</span>
            <span className="px-2 py-0.5 rounded-full bg-[#f0f9ff] text-[#64748b] text-[11px]">
              {polls.length}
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
              <div className="rounded-3xl bg-[#ffffff] border border-[#cbd5e1] p-6 sm:p-8 shadow-xs relative overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        getPromptCategoryInfo(activePrompt.category).pillClass
                      }`}
                    >
                      <span>
                        {getPromptCategoryInfo(activePrompt.category).emoji}
                      </span>
                      <span>{activePrompt.week_label}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#64748b]">
                    <CheckCircle2 className="w-4 h-4 text-[#3E8E63]" />
                    <span>
                      <strong>{answeredUserIds.size}</strong> of{" "}
                      <strong>{members.length}</strong> friends shared
                    </span>
                  </div>
                </div>

                <h2 className="font-serif-editorial text-2xl sm:text-[1.95rem] leading-[1.25] text-[#0f172a] mt-4">
                  “{activePrompt.question}”
                </h2>

                {activePrompt.prompt_note && (
                  <p className="mt-3 text-sm text-[#64748b] italic">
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
                className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 sm:p-6 shadow-xs"
              >
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-[#0f172a]">
                    {hasCurrentUserAnswered
                      ? "Add another reflection or photo to this week’s thread"
                      : "Share your answer with the circle"}
                  </p>
                  <span className="text-xs text-[#64748b]">Open thread</span>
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
                  className="w-full px-4 py-3 rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563eb]/25 focus:border-[#2563eb]"
                />

                {/* Queued Photo Previews */}
                {answerPreviews.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {answerPreviews.map((src, idx) => (
                      <div
                        key={src}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#cbd5e1]"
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f0f9ff] hover:bg-[#dbeafe] text-xs font-semibold text-[#334155] transition cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[#2563eb]" />
                      <span>Add Photos</span>
                    </button>

                    <select
                      value={answerMood}
                      onChange={(e) => setAnswerMood(e.target.value)}
                      aria-label="Select mood"
                      className="px-3 py-1.5 rounded-xl bg-[#f0f9ff] text-xs font-semibold text-[#334155] border-none focus:outline-none cursor-pointer"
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
                        <span>{t("circle.postAnswer")}</span>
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
                      className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            name={authorName}
                            avatarColor={author?.avatar_color || "terracotta"}
                            avatarUrl={author?.avatar_url}
                            sizeClass="w-10 h-10"
                            textClass="text-xs"
                          />
                          <div>
                            <div className="flex items-center flex-wrap gap-2">
                              <h3 className="text-sm font-bold text-[#0f172a]">
                                {authorName}
                              </h3>
                              {resp.mood && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#F6EFE6] text-[11px] font-medium text-[#6E5D4F]">
                                  {resp.mood}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#64748b]">
                              {formatRelativeTime(resp.created_at)}
                              {wasEdited(
                                resp.created_at,
                                responseOverrides[resp.id]?.updated_at ??
                                  resp.updated_at
                              ) && (
                                <span className="italic ml-1.5">(edited)</span>
                              )}
                            </p>
                          </div>
                        </div>

                        {resp.user_id === currentUserId && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Edit your response"
                              aria-label="Edit your response"
                              onClick={() => {
                                setEditingTarget({
                                  type: "response",
                                  id: resp.id,
                                });
                                setEditText(
                                  responseOverrides[resp.id]?.content ??
                                    resp.content
                                );
                                setEditError(null);
                              }}
                              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#2563eb] hover:bg-[#eff6ff] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Delete your response"
                              aria-label="Delete your response"
                              onClick={() => handleDeleteResponse(resp.id)}
                              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {editingTarget?.type === "response" &&
                      editingTarget.id === resp.id ? (
                        <div className="mt-4 space-y-2.5">
                          <textarea
                            rows={3}
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                          />
                          {editError && (
                            <p className="text-xs text-[#A6351E]">{editError}</p>
                          )}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!editText.trim() || savingEdit}
                              onClick={handleSavePostEdit}
                              className="px-4 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              {savingEdit ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTarget(null);
                                setEditError(null);
                              }}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        (responseOverrides[resp.id]?.content ?? resp.content) && (
                          <p className="mt-4 text-[15px] text-[#1e293b] leading-relaxed whitespace-pre-line">
                            {responseOverrides[resp.id]?.content ?? resp.content}
                          </p>
                        )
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
                  <div className="rounded-3xl bg-[#f1f5f9] border border-dashed border-[#cbd5e1] p-10 text-center">
                    <p className="font-serif-editorial text-xl text-[#0f172a]">
                      You get to break the ice this week!
                    </p>
                    <p className="text-sm text-[#64748b] mt-1">
                      Share the first story or snapshot above so your friends
                      can chime in.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-10 text-center">
              <p className="font-serif-editorial text-2xl text-[#0f172a]">
                {isCircleHost
                  ? "Ready for a fresh weekly question?"
                  : "Waiting for the host’s next question"}
              </p>
              <p className="text-sm text-[#64748b] mt-2 max-w-md mx-auto">
                {isCircleHost
                  ? "Pick one from Gather’s curated library of daily-life & memory prompts, or write your own for the group."
                  : "The circle host hasn’t posted this week’s question yet. In the meantime, check out Daily Life & Photos or Music Time!"}
              </p>
              {isCircleHost && (
                <button
                  type="button"
                  onClick={() => setNewPromptOpen(true)}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t("circle.chooseQuestion")}</span>
                </button>
              )}
            </div>
          )}

          {/* Past Weeks Vertical Timeline */}
          {archivedPrompts.length > 0 && (
            <section className="pt-4 space-y-4">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#2563eb]" />
                  <h3 className="font-serif-editorial text-xl text-[#0f172a]">
                    {t("circle.pastWeeks")}
                  </h3>
                </div>
                <span className="text-xs font-medium text-[#64748b]">
                  {archivedPrompts.length}{" "}
                  {archivedPrompts.length === 1
                    ? "earlier question"
                    : "earlier questions"}
                </span>
              </div>

              <div className="space-y-4 border-l-2 border-[#bfdbfe] pl-4 sm:pl-5 ml-1.5">
                {archivedPrompts.map((pastPrompt) => {
                  const pastResponses = mergedResponses.filter(
                    (r) => r.prompt_id === pastPrompt.id
                  );
                  const isExpanded = expandedPastWeekIds.includes(pastPrompt.id);
                  const catInfo = getPromptCategoryInfo(pastPrompt.category);
                  const lateText = lateAnswerTextByPrompt[pastPrompt.id] || "";
                  const isPostingLate = postingLatePromptId === pastPrompt.id;

                  return (
                    <div
                      key={pastPrompt.id}
                      className="rounded-3xl bg-white/85 backdrop-blur-sm border border-white/80 overflow-hidden shadow-2xs"
                    >
                      {/* Past Week Header */}
                      <div className="p-5 sm:p-6">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center flex-wrap gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${catInfo.pillClass}`}
                            >
                              <span>{catInfo.emoji}</span>
                              <span>{pastPrompt.week_label}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f1f5f9] border border-[#e2e8f0] text-[11px] font-semibold text-[#475569]">
                              {t("circle.pastWeek")}
                            </span>
                          </div>
                          <span className="text-xs text-[#64748b]">
                            {new Date(pastPrompt.created_at).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric", year: "numeric" }
                            )}
                          </span>
                        </div>

                        <h4 className="font-serif-editorial text-xl sm:text-[1.4rem] leading-snug text-[#0f172a] mt-3">
                          {pastPrompt.question}
                        </h4>
                        {pastPrompt.prompt_note && (
                          <p className="text-xs sm:text-sm text-[#64748b] mt-1.5 italic">
                            Host note: {pastPrompt.prompt_note}
                          </p>
                        )}

                        <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => togglePastWeek(pastPrompt.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#bfdbfe] text-xs font-semibold text-[#1d4ed8] transition cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                <span>
                                  {t("circle.hideAnswers")} {pastResponses.length}{" "}
                                  {pastResponses.length === 1
                                    ? t("circle.answer")
                                    : t("circle.answers")}
                                </span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                <span>
                                  {t("circle.showAnswers")} {pastResponses.length}{" "}
                                  {pastResponses.length === 1
                                    ? t("circle.answer")
                                    : t("circle.answers")}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Past Week Answers & Late Answer Composer */}
                      {isExpanded && (
                        <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-3 border-t border-[#e0f2fe] bg-[#f8fafc]/70 space-y-3.5">
                          {pastResponses.map((resp) => {
                            const author = profilesById[resp.user_id];
                            const authorName = author?.display_name || "Friend";
                            const itemReactions = reactions.filter(
                              (r) => r.prompt_response_id === resp.id
                            );
                            const itemComments = comments.filter(
                              (c) => c.prompt_response_id === resp.id
                            );
                            const displayContent =
                              responseOverrides[resp.id]?.content ??
                              resp.content;
                            const displayUpdatedAt =
                              responseOverrides[resp.id]?.updated_at ??
                              resp.updated_at;

                            return (
                              <article
                                key={resp.id}
                                className="rounded-2xl bg-white border border-[#dbeafe] p-5 shadow-2xs"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3">
                                    <UserAvatar
                                      name={authorName}
                                      avatarColor={
                                        author?.avatar_color || "terracotta"
                                      }
                                      avatarUrl={author?.avatar_url}
                                      sizeClass="w-9 h-9"
                                      textClass="text-xs"
                                    />
                                    <div>
                                      <div className="flex items-center flex-wrap gap-2">
                                        <h5 className="text-sm font-bold text-[#0f172a]">
                                          {authorName}
                                        </h5>
                                        {resp.mood && (
                                          <span className="px-2 py-0.5 rounded-full bg-[#e0f2fe] text-[11px] font-medium text-[#334155]">
                                            {resp.mood}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-[#64748b]">
                                        {formatRelativeTime(resp.created_at)}
                                        {wasEdited(
                                          resp.created_at,
                                          displayUpdatedAt
                                        ) && (
                                          <span className="italic ml-1.5">
                                            (edited)
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  </div>

                                  {resp.user_id === currentUserId && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        title="Edit your response"
                                        aria-label="Edit your response"
                                        onClick={() => {
                                          setEditingTarget({
                                            type: "response",
                                            id: resp.id,
                                          });
                                          setEditText(displayContent);
                                          setEditError(null);
                                        }}
                                        className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#2563eb] hover:bg-[#eff6ff] cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        title="Delete your response"
                                        aria-label="Delete your response"
                                        onClick={() =>
                                          handleDeleteResponse(resp.id)
                                        }
                                        className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {editingTarget?.type === "response" &&
                                editingTarget.id === resp.id ? (
                                  <div className="mt-3 space-y-2">
                                    <textarea
                                      rows={3}
                                      value={editText}
                                      onChange={(e) =>
                                        setEditText(e.target.value)
                                      }
                                      className="w-full px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                                    />
                                    {editError && (
                                      <p className="text-xs text-[#A6351E]">
                                        {editError}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={
                                          !editText.trim() || savingEdit
                                        }
                                        onClick={handleSavePostEdit}
                                        className="px-3.5 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                                      >
                                        {savingEdit ? "Saving..." : "Save"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingTarget(null);
                                          setEditError(null);
                                        }}
                                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  displayContent && (
                                    <p className="mt-3 text-sm text-[#1e293b] leading-relaxed whitespace-pre-line">
                                      {displayContent}
                                    </p>
                                  )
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

                          {pastResponses.length === 0 && (
                            <p className="text-xs text-[#64748b] italic py-2">
                              No answers were shared for this week yet.
                            </p>
                          )}

                          {/* Optional late answer composer */}
                          <form
                            onSubmit={(e) =>
                              handlePostLateAnswer(e, pastPrompt.id)
                            }
                            className="pt-2 flex items-center gap-2"
                          >
                            <input
                              type="text"
                              value={lateText}
                              onChange={(e) =>
                                setLateAnswerTextByPrompt((prev) => ({
                                  ...prev,
                                  [pastPrompt.id]: e.target.value,
                                }))
                              }
                              placeholder={t("circle.lateAnswerPlaceholder")}
                              className="flex-1 px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/25 focus:border-[#2563eb]"
                            />
                            <button
                              type="submit"
                              disabled={!lateText.trim() || isPostingLate}
                              className="px-4 py-2 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                            >
                              {isPostingLate ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Send className="w-3 h-3" />
                                  <span>Post</span>
                                </>
                              )}
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: DAILY LIFE & PHOTOS */}
      {tab === "daily" && (
        <div className="mt-6 space-y-6">
          {/* Daily Moment & Photo Composer */}
          <form
            onSubmit={handlePostDailyMoment}
            className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-serif-editorial text-xl text-[#0f172a]">
                  Share a slice of your day
                </h2>
                <p className="text-xs text-[#64748b]">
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
                      ? "bg-[#0f172a] text-white"
                      : "bg-[#f0f9ff] text-[#475569] hover:bg-[#dbeafe]"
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
              className="w-full px-4 py-3 rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563eb]/25 focus:border-[#2563eb]"
            />

            {momentPreviews.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2.5">
                {momentPreviews.map((src, idx) => (
                  <div
                    key={src}
                    className="relative w-24 h-24 rounded-2xl overflow-hidden border border-[#cbd5e1]"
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
                  <MapPin className="w-3.5 h-3.5 text-[#64748b] absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={80}
                    value={momentLocation}
                    onChange={(e) => setMomentLocation(e.target.value)}
                    placeholder="Add place (optional)"
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-[#f0f9ff] text-xs text-[#334155] placeholder:text-[#64748b] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  postingMoment ||
                  (!momentCaption.trim() && momentFiles.length === 0)
                }
                className="px-5 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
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
            {sortedDailyMoments.map((moment) => {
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
                  className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={authorName}
                        avatarColor={author?.avatar_color || "ocean"}
                        avatarUrl={author?.avatar_url}
                        sizeClass="w-10 h-10"
                        textClass="text-xs"
                      />
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="text-sm font-bold text-[#0f172a]">
                            {authorName}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${tagInfo.badgeClass}`}
                          >
                            {tagInfo.emoji} {tagInfo.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#64748b] mt-0.5">
                          <span>
                            {formatRelativeTime(moment.created_at)}
                            {wasEdited(
                              moment.created_at,
                              momentOverrides[moment.id]?.updated_at ??
                                moment.updated_at
                            ) && (
                              <span className="italic ml-1.5">(edited)</span>
                            )}
                          </span>
                          {moment.location_label && (
                            <span className="inline-flex items-center gap-1 text-[#64748b]">
                              · <MapPin className="w-3 h-3" />
                              {moment.location_label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {moment.user_id === currentUserId && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Edit moment"
                          aria-label="Edit moment"
                          onClick={() => {
                            setEditingTarget({
                              type: "moment",
                              id: moment.id,
                            });
                            setEditText(
                              momentOverrides[moment.id]?.caption ??
                                moment.caption
                            );
                            setEditError(null);
                          }}
                          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#2563eb] hover:bg-[#eff6ff] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete moment"
                          aria-label="Delete moment"
                          onClick={() => handleDeleteMoment(moment.id)}
                          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {editingTarget?.type === "moment" &&
                  editingTarget.id === moment.id ? (
                    <div className="mt-3.5 space-y-2.5">
                      <textarea
                        rows={3}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                      />
                      {editError && (
                        <p className="text-xs text-[#A6351E]">{editError}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={handleSavePostEdit}
                          className="px-4 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                        >
                          {savingEdit ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTarget(null);
                            setEditError(null);
                          }}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    (momentOverrides[moment.id]?.caption ?? moment.caption) && (
                      <p className="mt-3.5 text-[15px] text-[#1e293b] leading-relaxed whitespace-pre-line">
                        {momentOverrides[moment.id]?.caption ?? moment.caption}
                      </p>
                    )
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
              <div className="rounded-3xl bg-[#f1f5f9] border border-dashed border-[#cbd5e1] p-10 text-center">
                <p className="font-serif-editorial text-xl text-[#0f172a]">
                  Your circle’s daily scrapbook starts here
                </p>
                <p className="text-sm text-[#64748b] mt-1">
                  Post a photo from your walk, your desk coffee, or a memory you
                  stumbled across today.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MUSIC TIME */}
      {tab === "music" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handlePostSong}
            className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D6B88]">
                  <Disc3 className="w-3.5 h-3.5" />
                  <span>Circle Listening Room</span>
                </div>
                <h2 className="font-serif-editorial text-xl sm:text-2xl text-[#0f172a] mt-0.5">
                  Share a song with your friends
                </h2>
                <p className="text-xs text-[#64748b] mt-0.5">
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
                      ? "bg-[#0f172a] text-white"
                      : "bg-[#f0f9ff] text-[#475569] hover:bg-[#dbeafe]"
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
                className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
              />
              <input
                type="text"
                required
                maxLength={140}
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                placeholder="Artist (e.g. Corinne Bailey Rae)"
                className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
              />
            </div>

            <div className="mt-3 relative flex items-center">
              <Link2 className="w-4 h-4 text-[#64748b] absolute left-3.5 pointer-events-none" />
              <input
                type="url"
                maxLength={500}
                value={songUrl}
                onChange={(e) => setSongUrl(e.target.value)}
                placeholder="Optional link: Spotify, YouTube, Apple Music..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
              />
            </div>

            <textarea
              rows={2}
              maxLength={1000}
              value={songNote}
              onChange={(e) => setSongNote(e.target.value)}
              placeholder="Why are you sharing this song? When should everyone listen?"
              className="mt-3 w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#3D6B88]/25 focus:border-[#3D6B88]"
            />

            <div className="mt-3.5 flex justify-end">
              <button
                type="submit"
                disabled={postingSong || !songTitle.trim() || !songArtist.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {postingSong ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sharing...</span>
                  </>
                ) : (
                  <>
                    <Music className="w-3.5 h-3.5" />
                    <span>{t("circle.shareSong")}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {sortedMusicShares.map((song) => {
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
                  className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={authorName}
                        avatarColor={author?.avatar_color || "ocean"}
                        avatarUrl={author?.avatar_url}
                        sizeClass="w-10 h-10"
                        textClass="text-xs"
                      />
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="text-sm font-bold text-[#0f172a]">
                            {authorName}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${vibeInfo.badgeClass}`}
                          >
                            {vibeInfo.emoji} {vibeInfo.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748b] mt-0.5">
                          shared a song · {formatRelativeTime(song.created_at)}
                          {wasEdited(
                            song.created_at,
                            songOverrides[song.id]?.updated_at ??
                              song.updated_at
                          ) && (
                            <span className="italic ml-1.5">(edited)</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {song.user_id === currentUserId && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Edit song note"
                          aria-label="Edit song note"
                          onClick={() => {
                            setEditingTarget({ type: "song", id: song.id });
                            setEditText(
                              songOverrides[song.id]?.note ?? song.note
                            );
                            setEditError(null);
                          }}
                          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#2563eb] hover:bg-[#eff6ff] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete song"
                          aria-label="Delete shared song"
                          onClick={() => handleDeleteSong(song.id)}
                          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Vinyl-inspired Track Header Card */}
                  <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#352B27] to-[#283B47] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                        <Disc3 className="w-6 h-6 text-[#93c5fd]" />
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
                        className="px-3.5 py-2 rounded-xl bg-white text-[#0f172a] hover:bg-[#f0f9ff] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition"
                      >
                        <span>Listen</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {embedInfo?.provider === "spotify" && (
                    <div className="mt-3 rounded-2xl overflow-hidden border border-[#dbeafe]">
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
                    <div className="mt-3 rounded-2xl overflow-hidden border border-[#dbeafe] aspect-video max-w-xl bg-black">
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

                  {editingTarget?.type === "song" &&
                  editingTarget.id === song.id ? (
                    <div className="mt-3.5 space-y-2.5">
                      <textarea
                        rows={2}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        placeholder="Add a note about why you love this song..."
                        className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                      />
                      {editError && (
                        <p className="text-xs text-[#A6351E]">{editError}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={handleSavePostEdit}
                          className="px-4 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                        >
                          {savingEdit ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTarget(null);
                            setEditError(null);
                          }}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    (songOverrides[song.id]?.note ?? song.note) && (
                      <p className="mt-3.5 text-[15px] text-[#1e293b] leading-relaxed whitespace-pre-line">
                        {songOverrides[song.id]?.note ?? song.note}
                      </p>
                    )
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
              <div className="rounded-3xl bg-[#f1f5f9] border border-dashed border-[#cbd5e1] p-10 text-center">
                <p className="font-serif-editorial text-xl text-[#0f172a]">
                  Queue up the first track for your circle 🎵
                </p>
                <p className="text-sm text-[#64748b] mt-1">
                  Share a song stuck in your head, a throwback classic, or
                  something cozy for tonight.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: QUICK POLLS */}
      {tab === "polls" && (
        <div className="mt-6 space-y-6">
          {/* Header & Admin-Only Create Poll Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A496B]">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Live Circle Voting</span>
              </div>
              <h2 className="font-serif-editorial text-2xl text-[#0f172a] mt-0.5">
                Quick Polls
              </h2>
              <p className="text-xs text-[#64748b]">
                Results and voters are always visible in real time. Tap any
                option to vote or change your pick.
              </p>
            </div>

            {canManagePolls && (
              <button
                type="button"
                onClick={() => setPollComposerOpen((prev) => !prev)}
                className="px-4 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
              >
                {pollComposerOpen ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Close Composer</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>{t("circle.createPoll")}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Admin-Only Create Poll Composer */}
          {canManagePolls && pollComposerOpen && (
            <form
              onSubmit={handleCreatePoll}
              className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div>
                <h3 className="font-serif-editorial text-xl text-[#0f172a]">
                  Start a new poll
                </h3>
                <p className="text-xs text-[#64748b] mt-0.5">
                  Ask a quick question for the group — use your circle members
                  as options or type custom choices.
                </p>
              </div>

              {pollError && (
                <div className="p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
                  {pollError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
                  Poll Question
                </label>
                <input
                  type="text"
                  required
                  maxLength={300}
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="e.g. Who gets the aux cord for our next road trip?"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:ring-2 focus:ring-[#7A496B]/25 focus:border-[#7A496B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
                  Description / Note (Optional)
                </label>
                <input
                  type="text"
                  maxLength={600}
                  value={pollDescription}
                  onChange={(e) => setPollDescription(e.target.value)}
                  placeholder="Add a little context or friendly rule..."
                  className="w-full px-4 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm focus:outline-none focus:border-[#7A496B]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-[#f0f9ff] border border-[#dbeafe] space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Voting Options
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleCircleMembers}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                      useCircleMembers
                        ? "bg-[#7A496B] text-white"
                        : "bg-white border border-[#cbd5e1] text-[#0f172a] hover:bg-[#e0f2fe]"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>
                      {useCircleMembers
                        ? "Using Circle Members ✓"
                        : "Use Circle Members"}
                    </span>
                  </button>
                </div>

                <div className="space-y-2">
                  {customPollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        value={opt}
                        onChange={(e) => {
                          const next = [...customPollOptions];
                          next[idx] = e.target.value;
                          setCustomPollOptions(next);
                        }}
                        placeholder={`Option ${idx + 1}`}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm focus:outline-none focus:border-[#7A496B]"
                      />
                      {customPollOptions.length > 2 && (
                        <button
                          type="button"
                          aria-label={`Remove option ${idx + 1}`}
                          onClick={() =>
                            setCustomPollOptions((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-2 rounded-xl text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {customPollOptions.length < 12 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCustomPollOptions((prev) => [...prev, ""])
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A496B] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Option</span>
                  </button>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPollComposerOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingPoll}
                  className="px-5 py-2.5 rounded-xl bg-[#7A496B] hover:bg-[#653A58] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
                >
                  {postingPoll ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Publish Poll</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Live Polls Feed */}
          <div className="space-y-4">
            {polls.map((poll) => {
              const creator = poll.created_by
                ? profilesById[poll.created_by]
                : undefined;
              const creatorName = creator?.display_name || "Host";
              const creatorColor =
                AVATAR_COLORS[creator?.avatar_color || "plum"] ||
                AVATAR_COLORS.plum;
              const optionsForPoll = pollOptions
                .filter((o) => o.poll_id === poll.id)
                .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
              const votesForPoll = pollVotes.filter(
                (v) => v.poll_id === poll.id
              );
              const totalVotes = votesForPoll.length;
              const myVote = votesForPoll.find(
                (v) => v.user_id === currentUserId
              );
              const itemReactions = reactions.filter(
                (r) => r.poll_id === poll.id
              );
              const itemComments = comments.filter(
                (c) => c.poll_id === poll.id
              );

              return (
                <article
                  key={poll.id}
                  className="rounded-3xl bg-white/90 backdrop-blur-sm border border-white/80 p-6 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        name={creatorName}
                        avatarColor={creator?.avatar_color || "plum"}
                        avatarUrl={creator?.avatar_url}
                        sizeClass="w-10 h-10"
                        textClass="text-xs"
                      />
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="text-sm font-bold text-[#0f172a]">
                            {creatorName}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3EBF0] text-[#693B5B] text-[11px] font-semibold">
                            📊 Live Poll
                          </span>
                        </div>
                        <p className="text-xs text-[#64748b] mt-0.5">
                          {formatRelativeTime(poll.created_at)} · {totalVotes}{" "}
                          {totalVotes === 1 ? "vote" : "votes"}
                        </p>
                      </div>
                    </div>

                    {canManagePolls && (
                      <button
                        type="button"
                        title="Delete poll"
                        aria-label="Delete poll"
                        onClick={() => handleDeletePoll(poll.id)}
                        className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#B4341C] hover:bg-[#FDF0ED] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <h4 className="font-serif-editorial text-xl sm:text-2xl text-[#0f172a] mt-4 leading-snug">
                    {poll.question}
                  </h4>
                  {poll.description && (
                    <p className="text-sm text-[#64748b] mt-1.5 leading-relaxed">
                      {poll.description}
                    </p>
                  )}

                  {/* Always-Visible Live Voting Options & Percentage Bars */}
                  <div className="mt-5 space-y-2.5">
                    {optionsForPoll.map((opt) => {
                      const optVotes = votesForPoll.filter(
                        (v) => v.option_id === opt.id
                      );
                      const count = optVotes.length;
                      const pct =
                        totalVotes > 0
                          ? Math.round((count / totalVotes) * 100)
                          : 0;
                      const isMine = myVote?.option_id === opt.id;
                      const isBusy = votingPollId === poll.id;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleVote(poll.id, opt.id)}
                          className={`relative w-full text-left rounded-2xl border p-3.5 overflow-hidden transition cursor-pointer disabled:opacity-70 ${
                            isMine
                              ? "border-[#7A496B] bg-[#FCF8FA] ring-1 ring-[#7A496B]/20"
                              : "border-[#cbd5e1] bg-[#f8fafc] hover:border-[#C8B8A6]"
                          }`}
                        >
                          {/* Always-visible progress bar fill */}
                          <div
                            className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                              isMine ? "bg-[#EAD7E4]/75" : "bg-[#e0f2fe]/75"
                            }`}
                            style={{ width: `${pct}%` }}
                          />

                          <div className="relative z-10">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                                    isMine
                                      ? "bg-[#7A496B] border-[#7A496B] text-white"
                                      : "bg-white border-[#CFC3B5]"
                                  }`}
                                >
                                  {isMine && <Check className="w-3 h-3" />}
                                </span>
                                <span className="text-sm font-semibold text-[#0f172a] truncate">
                                  {opt.label}
                                </span>
                              </div>
                              <span className="text-xs font-bold text-[#334155] shrink-0 tabular-nums">
                                {pct}% · {count}{" "}
                                {count === 1 ? "vote" : "votes"}
                              </span>
                            </div>

                            {/* Who voted for this option (always visible) */}
                            {optVotes.length > 0 && (
                              <div className="mt-2.5 flex items-center flex-wrap gap-1.5 pl-7">
                                {optVotes.map((v) => {
                                  const voter = profilesById[v.user_id];
                                  const voterName =
                                    voter?.display_name || "Friend";
                                  const voterColor =
                                    AVATAR_COLORS[
                                      voter?.avatar_color || "amber"
                                    ] || AVATAR_COLORS.amber;
                                  return (
                                    <span
                                      key={v.id}
                                      className="inline-flex items-center gap-1.5 pl-0.5 pr-2 py-0.5 rounded-full bg-white/90 border border-[#bfdbfe] text-[11px] font-medium text-[#334155]"
                                    >
                                      <UserAvatar
                                        name={voterName}
                                        avatarColor={voter?.avatar_color || "amber"}
                                        avatarUrl={voter?.avatar_url}
                                        sizeClass="w-4 h-4"
                                        textClass="text-[8px]"
                                      />
                                      <span>{voterName.split(" ")[0]}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {myVote && (
                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleClearVote(myVote.id)}
                        className="text-[11px] font-medium text-[#64748b] hover:text-[#0f172a] hover:underline cursor-pointer"
                      >
                        Clear my vote
                      </button>
                    </div>
                  )}

                  <FeedItemInteractions
                    circleId={circle.id}
                    currentUserId={currentUserId}
                    targetType="poll"
                    targetId={poll.id}
                    reactions={itemReactions}
                    comments={itemComments}
                    profilesById={profilesById}
                  />
                </article>
              );
            })}

            {polls.length === 0 && (
              <div className="rounded-3xl bg-[#f1f5f9] border border-dashed border-[#cbd5e1] p-10 text-center">
                <p className="font-serif-editorial text-xl text-[#0f172a]">
                  No polls yet in {circle.name}
                </p>
                <p className="text-sm text-[#64748b] mt-1">
                  {canManagePolls
                    ? "Click Create Poll above to start a fun vote with your friends."
                    : "The circle host will post quick polls here for everyone to vote on."}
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
      {isCircleHost && (
        <NewWeeklyPromptModal
          open={newPromptOpen}
          onClose={() => setNewPromptOpen(false)}
          circleId={circle.id}
          userId={currentUserId}
          nextWeekNumber={nextWeekNumber}
          promptLibrary={promptLibrary}
          usedQuestions={usedPromptQuestions}
        />
      )}
      <CircleCoverModal
        open={coverModalOpen}
        onClose={() => setCoverModalOpen(false)}
        circle={circle}
      />
      <CircleEmojiModal
        open={emojiModalOpen}
        onClose={() => setEmojiModalOpen(false)}
        circle={circle}
      />
    </div>
  );
}
