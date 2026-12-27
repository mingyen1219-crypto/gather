"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Loader2, Sparkles } from "lucide-react";

export default function JoinCircleButton({
  code,
  buttonClass,
}: {
  code: string;
  buttonClass: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoin() {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: circleId, error: rpcError } = await supabase.rpc(
        "join_circle_by_code",
        {
          p_code: code,
        }
      );
      if (rpcError) throw rpcError;
      router.push(`/circles/${circleId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join circle");
      setLoading(false);
    }
  }

  return (
    <div>
      {error && (
        <p className="mb-3 text-xs text-[#B4341C] bg-[#FDF0ED] p-2.5 rounded-xl">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={loading}
        onClick={handleJoin}
        className={`w-full py-3.5 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition shadow-xs cursor-pointer disabled:opacity-60 ${buttonClass}`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>Accept Invite & Join Circle</span>
          </>
        )}
      </button>
    </div>
  );
}
