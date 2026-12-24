"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";

const comments = [
  "Wait, that makes sense!",
  "Can you share the notes?",
  "Replaying this part",
  "Clear explanation 👏",
];

export function LiveLessonComments() {
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div
        className={`hero-live-comments${paused ? " is-paused" : ""}`}
        aria-hidden="true"
      >
        {comments.map((comment, index) => (
          <span className={`hero-live-comment hero-live-comment-${index + 1}`} key={comment}>
            {comment}
          </span>
        ))}
      </div>
      <button
        className="hero-comments-toggle"
        type="button"
        aria-label={paused ? "Resume floating comments" : "Pause floating comments"}
        title={paused ? "Resume comments" : "Pause comments"}
        onClick={() => setPaused((current) => !current)}
      >
        {paused ? <Play aria-hidden="true" fill="currentColor" /> : <Pause aria-hidden="true" fill="currentColor" />}
      </button>
    </>
  );
}
