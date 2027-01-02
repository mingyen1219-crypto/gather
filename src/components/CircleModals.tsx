"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Circle, PromptLibraryItem, Profile } from "@/lib/database.types";
import {
  AVATAR_COLORS,
  CIRCLE_EMOJI_GROUPS,
  CIRCLE_THEMES,
  PROMPT_CATEGORIES,
  getPromptCategoryInfo,
  generateInviteCode,
  getInitials,
  getSafeCoverUrl,
  uploadCircleCoverPhoto,
  uploadUserAvatar,
} from "@/lib/themes";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import UserAvatar from "@/components/UserAvatar";
import {
  Camera,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Shuffle,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

export function CreateCircleModal({
  open,
  onClose,
  userId,
  promptLibrary,
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  promptLibrary: PromptLibraryItem[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState("🕯️");
  const [coverTheme, setCoverTheme] = useState("terracotta");
  const [firstQuestion, setFirstQuestion] = useState(
    promptLibrary[0]?.question ||
      "What was a small, ordinary moment from this week that you wish you could bottle up?"
  );
  const [firstCategory, setFirstCategory] = useState(
    promptLibrary[0]?.category || "daily_life"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleShufflePrompt() {
    if (promptLibrary.length === 0) return;
    const candidates = promptLibrary.filter((p) => p.question !== firstQuestion);
    const pool = candidates.length > 0 ? candidates : promptLibrary;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setFirstQuestion(picked.question);
    setFirstCategory(picked.category);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const inviteCode = generateInviteCode();

      const { data: circle, error: circleErr } = await supabase
        .from("circles")
        .insert({
          name: name.trim(),
          description: description.trim(),
          emoji,
          cover_theme: coverTheme,
          invite_code: inviteCode,
          created_by: userId,
        })
        .select("*")
        .single();

      if (circleErr || !circle) throw circleErr || new Error("Failed to create circle");

      const { error: memberErr } = await supabase.from("circle_members").insert({
        circle_id: circle.id,
        user_id: userId,
        role: "owner",
      });
      if (memberErr) throw memberErr;

      if (firstQuestion.trim()) {
        const { error: promptErr } = await supabase.from("weekly_prompts").insert({
          circle_id: circle.id,
          week_label: "Week 1 · Opening Question",
          category: firstCategory,
          question: firstQuestion.trim(),
          prompt_note: "Welcome to our new circle! Jump in whenever you have a quiet minute.",
          is_active: true,
          created_by: userId,
        });
        if (promptErr) throw promptErr;
      }

      onClose();
      router.push(`/circles/${circle.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create circle");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div role="dialog" aria-modal="true" className="bg-[#ffffff] rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-[#dbeafe] my-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
              New Friend Circle
            </p>
            <h2 className="font-serif-editorial text-2xl text-[#0f172a] mt-0.5">
              Gather your people
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
              Circle Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. College Roommates, Cozy Book Club, Cousins"
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
              About This Circle (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A tiny Sunday ritual so distance never makes us strangers."
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
            />
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                Circle Icon
              </label>
              <CircleEmojiPicker value={emoji} onChange={setEmoji} />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
                Color Vibe
              </label>
              <div className="flex flex-wrap gap-2 pt-1">
                {Object.entries(CIRCLE_THEMES).map(([key, theme]) => (
                  <button
                    key={key}
                    type="button"
                    title={theme.label}
                    onClick={() => setCoverTheme(key)}
                    style={{ backgroundColor: theme.swatch }}
                    className={`w-8 h-8 rounded-full transition cursor-pointer flex items-center justify-center ${
                      coverTheme === key
                        ? "ring-3 ring-offset-2 ring-[#0f172a] scale-105"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    {coverTheme === key && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F6EFE6] border border-[#E6DCD0]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#8C4623]">
                Week 1 Question
              </label>
              <button
                type="button"
                onClick={handleShufflePrompt}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:text-[#9E3F1D] cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle Idea</span>
              </button>
            </div>
            <textarea
              rows={2}
              required
              value={firstQuestion}
              onChange={(e) => {
                setFirstQuestion(e.target.value);
                setFirstCategory("custom");
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFD4C6] bg-white text-sm font-medium text-[#0f172a] focus:outline-none focus:border-[#2563eb]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Create Circle</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function JoinByCodeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: circleId, error: rpcErr } = await supabase.rpc(
        "join_circle_by_code",
        {
          p_code: cleaned,
        }
      );
      if (rpcErr) throw rpcErr;
      onClose();
      router.push(`/circles/${circleId}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No circle matched that invite code"
      );
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-[#dbeafe]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
              Have an Invite Code?
            </p>
            <h2 className="font-serif-editorial text-2xl text-[#0f172a] mt-0.5">
              Join a friend circle
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#64748b] mt-2">
          Enter the code a friend shared with you (try{" "}
          <button
            type="button"
            onClick={() => setCode("GATHER26")}
            className="font-mono font-semibold text-[#2563eb] underline cursor-pointer"
          >
            GATHER26
          </button>{" "}
          for the sample circle).
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
            {error}
          </div>
        )}

        <form onSubmit={handleJoin} className="mt-4 space-y-4">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. GATHER26"
            className="w-full px-4 py-3 rounded-xl border border-[#cbd5e1] bg-white text-center font-mono text-lg tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
          />

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="px-5 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Join Circle</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InviteFriendsModal({
  open,
  onClose,
  circle,
}: {
  open: boolean;
  onClose: () => void;
  circle: Circle;
}) {
  const [copiedType, setCopiedType] = useState<"link" | "code" | null>(null);

  if (!open) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const inviteUrl = `${origin}/join/${circle.invite_code}`;

  async function copyText(text: string, type: "link" | "code") {
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2200);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-[#dbeafe]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{circle.emoji}</span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
                Invite Friends
              </p>
              <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
                {circle.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#64748b] mt-3 leading-relaxed">
          Send this link or code into your group text. Anyone with it can join
          your private circle, answer weekly questions, and share daily photos.
        </p>

        <div className="mt-5 p-4 rounded-2xl bg-[#f0f9ff] border border-[#bfdbfe] text-center">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#7C6F64]">
            Circle Invite Code
          </p>
          <p className="font-mono text-2xl font-bold tracking-[0.22em] text-[#0f172a] mt-1">
            {circle.invite_code}
          </p>
          <button
            type="button"
            onClick={() => copyText(circle.invite_code, "code")}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
          >
            {copiedType === "code" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Code copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy code</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1.5">
            Direct Invite Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={inviteUrl}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-xs text-[#334155] font-mono"
            />
            <button
              type="button"
              onClick={() => copyText(inviteUrl, "link")}
              className="px-4 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition cursor-pointer"
            >
              {copiedType === "link" ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewWeeklyPromptModal({
  open,
  onClose,
  circleId,
  userId,
  nextWeekNumber,
  promptLibrary,
  usedQuestions = [],
}: {
  open: boolean;
  onClose: () => void;
  circleId: number;
  userId: string;
  nextWeekNumber: number;
  promptLibrary: PromptLibraryItem[];
  usedQuestions?: string[];
}) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("daily_life");
  const [promptNote, setPromptNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const usedSet = new Set(usedQuestions.map((q) => q.trim().toLowerCase()));

  const filteredPrompts =
    selectedCategory === "all"
      ? promptLibrary
      : promptLibrary.filter((p) => p.category === selectedCategory);

  function handleShuffle() {
    const basePool = filteredPrompts.length > 0 ? filteredPrompts : promptLibrary;
    if (basePool.length === 0) return;

    // Prefer prompts not yet used in this circle and different from the current pick
    const unusedPool = basePool.filter(
      (p) =>
        !usedSet.has(p.question.trim().toLowerCase()) &&
        p.question !== question
    );
    const differentPool = basePool.filter((p) => p.question !== question);
    const pool =
      unusedPool.length > 0
        ? unusedPool
        : differentPool.length > 0
          ? differentPool
          : basePool;

    const item = pool[Math.floor(Math.random() * pool.length)];
    setQuestion(item.question);
    setCategory(item.category);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      // Archive any currently active prompts in this circle
      const { error: archiveErr } = await supabase
        .from("weekly_prompts")
        .update({ is_active: false })
        .eq("circle_id", circleId)
        .eq("is_active", true);

      if (archiveErr) throw archiveErr;

      const catInfo = getPromptCategoryInfo(category);
      const { error: insertErr } = await supabase.from("weekly_prompts").insert({
        circle_id: circleId,
        week_label: `Week ${nextWeekNumber} · ${catInfo.label}`,
        category,
        question: question.trim(),
        prompt_note: promptNote.trim(),
        is_active: true,
        created_by: userId,
      });

      if (insertErr) throw insertErr;
      setQuestion("");
      setPromptNote("");
      onClose();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post new question");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div role="dialog" aria-modal="true" className="bg-[#ffffff] rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-[#dbeafe] my-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
              Start Week {nextWeekNumber}
            </p>
            <h2 className="font-serif-editorial text-2xl text-[#0f172a] mt-0.5">
              Choose this week’s question
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#64748b] mt-1.5">
          Starting a new weekly question automatically saves the current thread
          into your circle’s Memory Archive.
        </p>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
            {error}
          </div>
        )}

        {/* Curated Question Picker */}
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-[#0f172a] text-white"
                    : "bg-[#e0f2fe] text-[#475569] hover:bg-[#cbd5e1]"
                }`}
              >
                All Ideas
              </button>
              {Array.from(
                new Set([
                  "daily_life",
                  "memories",
                  "gratitude",
                  "dreams",
                  "fun",
                  ...promptLibrary.map((p) => p.category),
                ])
              )
                .filter((k) => k && k !== "custom")
                .map((key) => {
                  const info = getPromptCategoryInfo(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCategory(key)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                        selectedCategory === key
                          ? "bg-[#0f172a] text-white"
                          : "bg-[#e0f2fe] text-[#475569] hover:bg-[#cbd5e1]"
                      }`}
                    >
                      {info.emoji} {info.label}
                    </button>
                  );
                })}
            </div>
            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#bfdbfe] text-xs font-semibold text-[#1d4ed8] transition cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle Question</span>
            </button>
          </div>

          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {filteredPrompts.map((item) => {
              const isSelected = question === item.question;
              const cat = getPromptCategoryInfo(item.category);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setQuestion(item.question);
                    setCategory(item.category);
                  }}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition cursor-pointer ${
                    isSelected
                      ? "border-[#2563eb] bg-[#eff6ff]"
                      : "border-[#dbeafe] bg-white hover:bg-[#f0f9ff]"
                  }`}
                >
                  <span className="font-semibold text-[#1e40af] mr-1.5">
                    {cat.emoji} {cat.label}:
                  </span>
                  <span className="text-[#0f172a] font-medium">
                    {item.question}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handlePublish} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
              Or Write / Customize Your Question
            </label>
            <textarea
              rows={3}
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask anything about daily life, favorite memories together, or plans ahead..."
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
              Host Note (Optional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={promptNote}
              onChange={(e) => setPromptNote(e.target.value)}
              placeholder="e.g. Bonus points if you attach an old camera-roll photo!"
              className="w-full px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm focus:outline-none focus:border-[#2563eb]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Set as This Week’s Question</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditProfileModal({
  open,
  onClose,
  profile,
}: {
  open: boolean;
  onClose: () => void;
  profile: Profile;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [currentStatus, setCurrentStatus] = useState(profile.current_status);
  const [bio, setBio] = useState(profile.bio);
  const [avatarColor, setAvatarColor] = useState(profile.avatar_color);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    profile.avatar_url || null
  );
  const [hashtags, setHashtags] = useState<string[]>(
    Array.isArray(profile.hashtags) ? profile.hashtags : []
  );
  const [tagInput, setTagInput] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  function handleAddTag() {
    const cleaned = tagInput
      .trim()
      .replace(/^#+/, "")
      .replace(/\s+/g, "-")
      .toLowerCase();
    if (!cleaned || hashtags.length >= 5) return;
    if (!hashtags.includes(cleaned)) {
      setHashtags((prev) => [...prev, cleaned]);
    }
    setTagInput("");
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select an image file (JPG, PNG, WebP, or GIF).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAvatarError("Please pick an image smaller than 10 MB.");
      return;
    }

    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const publicUrl = await uploadUserAvatar(supabase, profile.id, file);
      setAvatarUrl(publicUrl);
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : "Could not upload profile photo."
      );
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) return;
    setLoading(true);
    setAvatarError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim(),
          current_status: currentStatus.trim(),
          bio: bio.trim(),
          avatar_color: avatarColor,
          avatar_url: avatarUrl,
          hashtags,
        })
        .eq("id", profile.id);
      if (error) {
        // Fallback if hashtags column migration hasn't been run yet
        const { error: fallbackErr } = await supabase
          .from("profiles")
          .update({
            display_name: displayName.trim(),
            current_status: currentStatus.trim(),
            bio: bio.trim(),
            avatar_color: avatarColor,
            avatar_url: avatarUrl,
          })
          .eq("id", profile.id);
        if (fallbackErr) throw fallbackErr;
      }
      onClose();
      router.refresh();
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : "Could not save profile."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-[#dbeafe]">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-editorial text-2xl text-[#0f172a]">
            {t("modal.profileTitle")}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <UserAvatar
                name={displayName || "Friend"}
                avatarColor={avatarColor}
                avatarUrl={avatarUrl}
                sizeClass="w-16 h-16"
                textClass="text-lg"
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-center flex-wrap gap-2">
                  <label className="px-3.5 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition">
                    {uploadingAvatar ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-3.5 h-3.5" />
                        <span>{avatarUrl ? "Change Photo" : "Upload Photo"}</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingAvatar || loading}
                      onChange={handleAvatarChange}
                      className="sr-only"
                    />
                  </label>

                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={uploadingAvatar || loading}
                      onClick={() => setAvatarUrl(null)}
                      className="px-3 py-1.5 rounded-xl bg-[#FDF0ED] hover:bg-[#fbe2dc] border border-[#F3C5BA] text-[#B4341C] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#64748b]">
                  Or choose a fallback color for your initials:
                </p>
              </div>
            </div>

            {avatarError && (
              <div className="p-2.5 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
                {avatarError}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {Object.keys(AVATAR_COLORS).map((colorKey) => (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => setAvatarColor(colorKey)}
                  className={`w-7 h-7 rounded-full ${AVATAR_COLORS[colorKey]} cursor-pointer ${
                    avatarColor === colorKey
                      ? "ring-2 ring-offset-2 ring-[#0f172a]"
                      : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
              Right Now Status (Shown to your circles)
            </label>
            <input
              type="text"
              maxLength={120}
              value={currentStatus}
              onChange={(e) => setCurrentStatus(e.target.value)}
              placeholder="e.g. Making cinnamon tea ☕ or Listening to rain"
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
              Short Bio
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A tiny note about you..."
              className="w-full px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569]">
                {t("profile.dailyTags")}
              </label>
              <span className="text-[11px] text-[#64748b]">
                {hashtags.length}/5 · {t("profile.tagLimit")}
              </span>
            </div>
            {hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#1e40af] text-xs font-semibold"
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() =>
                        setHashtags((prev) => prev.filter((t) => t !== tag))
                      }
                      className="hover:text-[#B4341C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={24}
                disabled={hashtags.length >= 5}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder={t("profile.addTagPlaceholder")}
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm disabled:opacity-50"
              />
              <button
                type="button"
                disabled={hashtags.length >= 5 || !tagInput.trim()}
                onClick={handleAddTag}
                className="px-3.5 py-2 rounded-xl bg-[#e0f2fe] hover:bg-[#dbeafe] disabled:opacity-45 text-[#1e40af] text-xs font-semibold cursor-pointer shrink-0"
              >
                {t("profile.addTag")}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#475569] mb-1">
              {t("common.language")}
            </label>
            <LanguageSwitcher userId={profile.id} variant="form" />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold cursor-pointer"
            >
              {loading ? t("common.saving") : t("modal.saveProfile")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =========================================================
 * Circle Cover Photo Modal (Upload / Change / Remove)
 * ======================================================= */
export function CircleCoverModal({
  open,
  onClose,
  circle,
}: {
  open: boolean;
  onClose: () => void;
  circle: Circle;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const theme = CIRCLE_THEMES[circle.cover_theme] || CIRCLE_THEMES.terracotta;
  const currentCover = getSafeCoverUrl(circle.cover_image_url);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, WebP, or GIF).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Please pick an image smaller than 10 MB.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const publicUrl = await uploadCircleCoverPhoto(supabase, circle.id, file);
      const { error: rpcErr } = await supabase.rpc("set_circle_cover_image", {
        p_circle_id: circle.id,
        p_cover_image_url: publicUrl,
      });
      if (rpcErr) throw rpcErr;
      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload cover photo."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleRemoveCover() {
    if (!currentCover) return;
    setError(null);
    setRemoving(true);
    try {
      const { error: rpcErr } = await supabase.rpc("set_circle_cover_image", {
        p_circle_id: circle.id,
        p_cover_image_url: null,
      });
      if (rpcErr) throw rpcErr;
      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove cover photo."
      );
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#dbeafe]"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
              Circle Cover
            </p>
            <h2 className="font-serif-editorial text-2xl text-[#0f172a] mt-0.5">
              Customize {circle.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#64748b] mt-1.5">
          Upload a custom cover photo for the circle card and header. Leave it
          empty to use the solid color theme.
        </p>

        {/* Live Preview */}
        <div className="mt-4 relative rounded-2xl overflow-hidden h-32 flex items-end p-4 text-white bg-gradient-to-br shadow-xs">
          {currentCover ? (
            <>
              <img
                src={currentCover}
                alt={`${circle.name} cover preview`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/25" />
            </>
          ) : (
            <div
              className={`absolute inset-0 bg-gradient-to-br ${theme.bannerBg}`}
            />
          )}
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center text-lg shrink-0">
              {circle.emoji}
            </span>
            <p className="font-serif-editorial text-lg truncate drop-shadow-xs">
              {circle.name}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
            {error}
          </div>
        )}

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <label className="flex-1 px-4 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition">
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                {currentCover ? (
                  <Camera className="w-4 h-4" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                <span>
                  {currentCover ? "Change Cover Photo" : "Upload Cover Photo"}
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              disabled={uploading || removing}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {currentCover && (
            <button
              type="button"
              disabled={uploading || removing}
              onClick={handleRemoveCover}
              className="px-4 py-2.5 rounded-xl bg-[#FDF0ED] hover:bg-[#fbe2dc] border border-[#F3C5BA] text-[#B4341C] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {removing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span>Remove</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 * Reusable Vibe-Grouped Emoji Picker + Custom Emoji Input
 * ======================================================= */
export function CircleEmojiPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextEmoji: string) => void;
}) {
  const [customEmoji, setCustomEmoji] = useState("");

  function handleCustomChange(raw: string) {
    setCustomEmoji(raw);
    const trimmed = raw.trim();
    if (!trimmed) return;
    // Take first grapheme cluster so compound emojis (like 🏕️ or ❤️) stay intact
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
      const first = Array.from(seg.segment(trimmed))[0]?.segment;
      if (first) onChange(first);
    } else {
      onChange(Array.from(trimmed)[0] || trimmed);
    }
  }

  return (
    <div className="space-y-3">
      <div className="max-h-52 overflow-y-auto pr-1 space-y-2.5 rounded-2xl bg-[#f8fafc] border border-[#dbeafe] p-3">
        {CIRCLE_EMOJI_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748b] mb-1.5">
              {group.label}
            </p>
            <div className="grid grid-cols-8 gap-1.5">
              {group.emojis.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    onChange(item);
                    setCustomEmoji("");
                  }}
                  className={`h-9 rounded-xl text-lg flex items-center justify-center transition cursor-pointer ${
                    value === item
                      ? "bg-[#0f172a] text-white shadow-xs scale-105"
                      : "bg-white hover:bg-[#e0f2fe] border border-[#e2e8f0]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-[#dbeafe] border border-[#93c5fd] flex items-center justify-center text-xl shrink-0">
          {value || "🕯️"}
        </div>
        <div className="flex-1">
          <input
            type="text"
            value={customEmoji}
            onChange={(e) => handleCustomChange(e.target.value)}
            placeholder="Custom emoji (paste or type from keyboard)..."
            aria-label="Custom emoji"
            className="w-full px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
          />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 * Circle Emoji Edit Modal (Click Circle Header Badge)
 * ======================================================= */
export function CircleEmojiModal({
  open,
  onClose,
  circle,
}: {
  open: boolean;
  onClose: () => void;
  circle: Circle;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [selectedEmoji, setSelectedEmoji] = useState(circle.emoji);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = selectedEmoji.trim();
    if (!cleaned) return;
    setSaving(true);
    setError(null);
    try {
      const { error: updateErr } = await supabase
        .from("circles")
        .update({ emoji: cleaned })
        .eq("id", circle.id);
      if (updateErr) throw updateErr;
      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Only the circle owner or admin can update the icon."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSave}
        role="dialog"
        aria-modal="true"
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#dbeafe]"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
              Circle Icon
            </p>
            <h2 className="font-serif-editorial text-2xl text-[#0f172a] mt-0.5">
              Pick an emoji for {circle.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#e0f2fe] text-[#64748b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-[#FDF0ED] border border-[#F3C5BA] text-xs text-[#A6351E]">
            {error}
          </div>
        )}

        <div className="mt-4">
          <CircleEmojiPicker
            value={selectedEmoji}
            onChange={setSelectedEmoji}
          />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#64748b] hover:bg-[#e0f2fe] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !selectedEmoji.trim()}
            className="px-5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Icon</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
