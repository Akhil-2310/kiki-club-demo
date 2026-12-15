"use client";

import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const value = text.startsWith("/") ? `${window.location.origin}${text}` : text;
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      className="btn-white"
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}
