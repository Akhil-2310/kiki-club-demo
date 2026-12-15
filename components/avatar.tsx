import { initials } from "@/lib/format";

const tones = ["bg-sky text-wine", "bg-olive text-wine", "bg-butter text-wine", "bg-lilac text-wine", "bg-mint text-wine", "bg-wine text-white"];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const tone = tones[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length];
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-extrabold ${tone}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
