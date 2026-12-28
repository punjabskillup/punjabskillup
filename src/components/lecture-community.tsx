"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Heart, MessageCircle, Send } from "lucide-react";

type LectureComment = {
  id: string;
  user_id: string;
  author_name: string;
  body: string;
  created_at: string;
};

type CommunityState = {
  likeCount: number;
  likedByMe: boolean;
  comments: LectureComment[];
};

export function LectureCommunity({
  lectureId,
  canInteract,
}: {
  lectureId: string;
  canInteract: boolean;
}) {
  const [state, setState] = useState<CommunityState>({ likeCount: 0, likedByMe: false, comments: [] });
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void fetch(`/api/lectures/${encodeURIComponent(lectureId)}/community`, { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string"
            ? result.message
            : "Lecture discussion could not be loaded.";
          throw new Error(message);
        }
        return result as CommunityState;
      })
      .then((result) => { if (active) setState(result); })
      .catch((error: unknown) => { if (active) setNotice(error instanceof Error ? error.message : "Lecture discussion could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [lectureId]);

  async function update(action: "like" | "unlike" | "comment", body?: string) {
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/lectures/${encodeURIComponent(lectureId)}/community`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "comment" ? { action, body } : { action }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string" ? result.message : "Your change could not be saved.";
        throw new Error(message);
      }
      if (action === "like" || action === "unlike") {
        setState((current) => ({
          ...current,
          likedByMe: action === "like",
          likeCount: Math.max(0, current.likeCount + (action === "like" ? (current.likedByMe ? 0 : 1) : (current.likedByMe ? -1 : 0))),
        }));
      } else {
        setDraft("");
        const refresh = await fetch(`/api/lectures/${encodeURIComponent(lectureId)}/community`, { cache: "no-store" });
        if (refresh.ok) setState(await refresh.json() as CommunityState);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Your change could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.trim()) void update("comment", draft.trim());
  }

  return (
    <section className="lecture-community" aria-labelledby="lecture-community-heading">
      <header className="lecture-community-heading">
        <div>
          <span className="eyebrow">LEARN TOGETHER</span>
          <h2 id="lecture-community-heading">Lecture discussion</h2>
        </div>
        <button
          type="button"
          className={`lecture-like-button${state.likedByMe ? " is-liked" : ""}`}
          aria-pressed={state.likedByMe}
          disabled={!canInteract || saving || loading}
          onClick={() => void update(state.likedByMe ? "unlike" : "like")}
        >
          <Heart aria-hidden="true" fill={state.likedByMe ? "currentColor" : "none"} />
          <span>{state.likeCount}</span>
          <span className="lecture-like-label">{state.likedByMe ? "Liked" : "Like"}</span>
        </button>
      </header>
      {!canInteract ? (
        <p className="lecture-community-gate">Enroll in this course to like the lesson and join the discussion.</p>
      ) : (
        <>
          <form className="lecture-comment-form" onSubmit={submitComment}>
            <label className="visually-hidden" htmlFor={`lecture-comment-${lectureId}`}>Add a comment</label>
            <textarea
              id={`lecture-comment-${lectureId}`}
              value={draft}
              onChange={(event) => setDraft(event.currentTarget.value)}
              placeholder="Share a question or takeaway…"
              maxLength={2000}
              rows={3}
              disabled={saving}
              required
            />
            <div className="lecture-comment-form-footer">
              <span>{draft.length}/2000</span>
              <button type="submit" disabled={!draft.trim() || saving}>
                <Send aria-hidden="true" />
                {saving ? "Posting…" : "Post comment"}
              </button>
            </div>
          </form>
          {notice && <p className="lecture-community-notice" role="status">{notice}</p>}
          <div className="lecture-comment-list" aria-live="polite">
            {loading ? (
              <p className="lecture-community-empty">Loading discussion…</p>
            ) : state.comments.length ? (
              state.comments.map((comment) => (
                <article className="lecture-comment" key={comment.id}>
                  <span className="lecture-comment-avatar" aria-hidden="true">{comment.author_name.trim().charAt(0).toUpperCase() || "L"}</span>
                  <div>
                    <header>
                      <strong>{comment.author_name}</strong>
                      <time dateTime={comment.created_at}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(comment.created_at))}</time>
                    </header>
                    <p>{comment.body}</p>
                  </div>
                </article>
              ))
            ) : (
              <p className="lecture-community-empty"><MessageCircle aria-hidden="true" /> Be the first to share a thought about this lecture.</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
