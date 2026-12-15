import { COUNTRIES, LONDON_AREAS } from "@/lib/format";

const intents = [
  { value: "guest", title: "Stay", body: "I need a place for a few weeks" },
  { value: "host", title: "Host", body: "I'll sublet mine when I travel" },
  { value: "both", title: "Both", body: "A bit of each!" },
];

/** Shared "about you" fields for joining with a code and applying. */
export function ProfileFields() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" name="name" required autoComplete="name" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="password">Choose a password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" placeholder="At least 8 characters" />
        </div>
        <div>
          <label className="label" htmlFor="from">Where are you from?</label>
          <select id="from" name="from" className="field" defaultValue="AU">
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="area">Where in London?</label>
          <input id="area" name="area" required list="areas" className="field" placeholder="e.g. Clapham" />
          <datalist id="areas">{LONDON_AREAS.map((a) => <option key={a} value={a} />)}</datalist>
        </div>
        <div>
          <label className="label" htmlFor="occupation">What do you do?</label>
          <input id="occupation" name="occupation" required className="field" placeholder="e.g. Nurse" />
        </div>
        <div>
          <label className="label" htmlFor="instagram">Instagram</label>
          <input id="instagram" name="instagram" className="field" placeholder="@yourhandle" />
        </div>
      </div>
      <div>
        <p className="label">I want to…</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {intents.map((it) => (
            <label key={it.value} className="cursor-pointer">
              <input type="radio" name="intent" value={it.value} defaultChecked={it.value === "both"} className="peer sr-only" />
              <div className="h-full rounded-2xl border-2 border-transparent bg-paper px-4 py-3 transition peer-checked:border-wine peer-checked:bg-white peer-focus-visible:ring-4 peer-focus-visible:ring-wine/10">
                <p className="font-display text-lg font-extrabold text-wine">{it.title}</p>
                <p className="text-xs text-mute">{it.body}</p>
              </div>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
