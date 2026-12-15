"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText = "One moment…",
  className = "btn-ink",
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" {...rest} disabled={pending || disabled} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
