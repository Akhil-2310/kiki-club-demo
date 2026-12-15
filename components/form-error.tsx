export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl bg-wine/[0.06] px-4 py-3 text-sm font-medium text-wine">
      {message}
    </p>
  );
}
