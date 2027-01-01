"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { CommentRow, Profile, ReactionRow } from "@/lib/database.types";
import {
  AVATAR_COLORS,
  REACTION_EMOJIS,
  formatRelativeTime,
  getInitials,
} from "@/lib/themes";
import { MessageCircle, Pencil, Send, SmilePlus, Trash2, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import UserAvatar from "@/components/UserAvatar";

function wasEdited(createdAt: string, updatedAt?: string | null): boolean {
  if (!updatedAt) return false;
  return new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 1500;
}

export function PhotoGridWithLightbox({
  photoPaths,
  signedUrls,
}: {
  photoPaths: string[];
  signedUrls: Record<string, string>;
}) {
  const [activeUrl, setActiveUrl] = useState<string | null>(null);

  const validUrls = photoPaths
    .map((p) => signedUrls[p])
    .filter((u): u is string => Boolean(u));

  if (validUrls.length === 0) return null;

  return (
    <>
      <div
        className={`mt-3.5 grid gap-2.5 ${
          validUrls.length === 1
            ? "grid-cols-1 max-w-xl"
            : validUrls.length === 2
            ? "grid-cols-2"
            : "grid-cols-2 sm:grid-cols-3"
        }`}
      >
        {validUrls.map((url, idx) => (
          <button
            key={url}
            type="button"
            onClick={() => setActiveUrl(url)}
            className="group relative overflow-hidden rounded-2xl border border-[#dbeafe] bg-[#e0f2fe] aspect-[4/3] cursor-zoom-in"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`Shared memory ${idx + 1}`}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
            />
          </button>
        ))}
      </div>

      {activeUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveUrl(null)}
        >
          <button
            type="button"
            onClick={() => setActiveUrl(null)}
            className="absolute top-5 right-5 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeUrl}
            alt="Full size shared photo"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </>
  );
}

export function FeedItemInteractions({
  circleId,
  currentUserId,
  targetType,
  targetId,
  reactions,
  comments,
  profilesById,
}: {
  circleId: number;
  currentUserId: string;
  targetType: "prompt_response" | "daily_moment" | "music_share" | "poll";
  targetId: number;
  reactions: ReactionRow[];
  comments: CommentRow[];
  profilesById: Record<string, Profile>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(comments.length > 0);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [busyEmoji, setBusyEmoji] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);
  const [editCommentError, setEditCommentError] = useState<string | null>(null);
  const [editedCommentOverrides, setEditedCommentOverrides] = useState<
    Record<number, { content: string; updated_at: string }>
  >({});

  // Group reactions by emoji
  const groupedReactions = reactions.reduce<
    Record<string, { count: number; mineId: number | null; names: string[] }>
  >((acc, r) => {
    if (!acc[r.emoji]) {
      acc[r.emoji] = { count: 0, mineId: null, names: [] };
    }
    acc[r.emoji].count += 1;
    if (r.user_id === currentUserId) {
      acc[r.emoji].mineId = r.id;
    }
    const author = profilesById[r.user_id]?.display_name;
    if (author) acc[r.emoji].names.push(author);
    return acc;
  }, {});

  async function toggleReaction(emoji: string) {
    if (busyEmoji) return;
    setBusyEmoji(emoji);
    setPickerOpen(false);
    try {
      const existing = groupedReactions[emoji];
      if (existing?.mineId) {
        await supabase.from("reactions").delete().eq("id", existing.mineId);
      } else {
        await supabase.from("reactions").insert({
          circle_id: circleId,
          user_id: currentUserId,
          emoji,
          prompt_response_id:
            targetType === "prompt_response" ? targetId : null,
          daily_moment_id: targetType === "daily_moment" ? targetId : null,
          music_share_id: targetType === "music_share" ? targetId : null,
          poll_id: targetType === "poll" ? targetId : null,
        });
      }
      router.refresh();
    } finally {
      setBusyEmoji(null);
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const { error } = await supabase.from("comments").insert({
        circle_id: circleId,
        user_id: currentUserId,
        content: commentText.trim(),
        prompt_response_id: targetType === "prompt_response" ? targetId : null,
        daily_moment_id: targetType === "daily_moment" ? targetId : null,
        music_share_id: targetType === "music_share" ? targetId : null,
        poll_id: targetType === "poll" ? targetId : null,
      });
      if (!error) {
        setCommentText("");
        setCommentsOpen(true);
        router.refresh();
      }
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    await supabase
      .from("comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", currentUserId);
    router.refresh();
  }

  function startEditComment(comment: CommentRow) {
    if (comment.user_id !== currentUserId) return;
    const override = editedCommentOverrides[comment.id];
    setEditingCommentId(comment.id);
    setEditCommentText(override?.content ?? comment.content);
    setEditCommentError(null);
  }

  async function handleSaveCommentEdit(commentId: number) {
    const trimmed = editCommentText.trim();
    if (!trimmed || savingCommentEdit) return;
    setSavingCommentEdit(true);
    setEditCommentError(null);
    try {
      const { error } = await supabase
        .from("comments")
        .update({ content: trimmed })
        .eq("id", commentId)
        .eq("user_id", currentUserId);
      if (error) throw error;

      setEditedCommentOverrides((prev) => ({
        ...prev,
        [commentId]: { content: trimmed, updated_at: new Date().toISOString() },
      }));
      setEditingCommentId(null);
      setEditCommentText("");
      router.refresh();
    } catch (err) {
      setEditCommentError(
        err instanceof Error ? err.message : "Could not save reply edit"
      );
    } finally {
      setSavingCommentEdit(false);
    }
  }

  return (
    <div className="mt-4 pt-3.5 border-t border-[#dbeafe]">
      {/* Reaction Pills + Reply Trigger */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center flex-wrap gap-1.5 relative">
          {Object.entries(groupedReactions).map(([emoji, info]) => (
            <button
              key={emoji}
              type="button"
              title={info.names.join(", ")}
              onClick={() => toggleReaction(emoji)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                info.mineId
                  ? "bg-[#dbeafe] border border-[#E2B5A0] text-[#1e40af]"
                  : "bg-[#F5EFE7] hover:bg-[#ECE3D7] text-[#334155] border border-transparent"
              }`}
            >
              <span>{emoji}</span>
              <span>{info.count}</span>
            </button>
          ))}

          <div className="relative">
            <button
              type="button"
              onClick={() => setPickerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F7F2EB] hover:bg-[#EDE4D8] text-[#64748b] transition cursor-pointer"
            >
              <SmilePlus className="w-3.5 h-3.5" />
              <span>{t("interact.react")}</span>
            </button>

            {pickerOpen && (
              <div className="absolute left-0 bottom-9 z-20 flex items-center gap-1 p-1.5 rounded-2xl bg-white shadow-lg border border-[#dbeafe]">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => toggleReaction(emoji)}
                    className="w-8 h-8 rounded-xl hover:bg-[#f0f9ff] text-base flex items-center justify-center transition hover:scale-110 cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCommentsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748b] hover:text-[#0f172a] cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>
            {comments.length === 0
              ? t("interact.reply")
              : `${comments.length} ${
                  comments.length === 1
                    ? t("interact.singleReply")
                    : t("interact.replies")
                }`}
          </span>
        </button>
      </div>

      {/* Threaded Replies */}
      {commentsOpen && (
        <div className="mt-3.5 space-y-2.5 pl-3 border-l-2 border-[#dbeafe]">
          {comments.map((comment) => {
            const author = profilesById[comment.user_id];
            const authorName = author?.display_name || "Friend";
            const colorClass =
              AVATAR_COLORS[author?.avatar_color || "amber"] ||
              AVATAR_COLORS.amber;
            const override = editedCommentOverrides[comment.id];
            const displayContent = override?.content ?? comment.content;
            const displayUpdatedAt = override?.updated_at ?? comment.updated_at;
            const isEditing = editingCommentId === comment.id;
            const isOwn = comment.user_id === currentUserId;

            return (
              <div
                key={comment.id}
                className="flex items-start justify-between gap-2 bg-[#f0f9ff] rounded-2xl px-3.5 py-2.5"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <UserAvatar
                    name={authorName}
                    avatarColor={author?.avatar_color || "amber"}
                    avatarUrl={author?.avatar_url}
                    sizeClass="w-6 h-6 mt-0.5"
                    textClass="text-[10px]"
                  />
                  <div className="text-xs leading-relaxed min-w-0 flex-1">
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editCommentText}
                          onChange={(e) => setEditCommentText(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl border border-[#cbd5e1] bg-white text-xs text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                        />
                        {editCommentError && (
                          <p className="text-[11px] text-[#A6351E]">
                            {editCommentError}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!editCommentText.trim() || savingCommentEdit}
                            onClick={() => handleSaveCommentEdit(comment.id)}
                            className="px-3 py-1 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {savingCommentEdit ? t("common.saving") : t("common.save")}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommentId(null);
                              setEditCommentError(null);
                            }}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#64748b] hover:bg-[#dbeafe] cursor-pointer"
                          >
                            {t("common.cancel")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <span className="font-semibold text-[#0f172a] mr-1.5">
                          {authorName}
                        </span>
                        <span className="text-[#334155] whitespace-pre-line">
                          {displayContent}
                        </span>
                        <span className="text-[11px] text-[#94a3b8] ml-2">
                          {formatRelativeTime(comment.created_at)}
                          {wasEdited(comment.created_at, displayUpdatedAt) && (
                            <span className="italic ml-1">{t("common.edited")}</span>
                          )}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {isOwn && !isEditing && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      title="Edit reply"
                      aria-label="Edit reply"
                      onClick={() => startEditComment(comment)}
                      className="text-[#94a3b8] hover:text-[#2563eb] p-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Delete reply"
                      aria-label="Delete reply"
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-[#94a3b8] hover:text-[#B4341C] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          <form onSubmit={handleAddComment} className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t("interact.writeNote")}
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white text-xs focus:outline-none focus:border-[#2563eb]"
            />
            <button
              type="submit"
              disabled={!commentText.trim() || submittingComment}
              className="p-2 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] disabled:opacity-40 text-white transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
