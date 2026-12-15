/**
 * Demo accounts for walkthroughs. All seeded members share one demo password, set by DEMO_PASSWORD
 * (see .env.example). The one-click demo sign-in on /signin only works when DEMO_MODE=true.
 */
export const DEMO_ACCOUNTS = [
  { email: "sam@example.com", name: "Sam Fletcher", flag: "🇳🇿", role: "Member: hosts and stays", story: "Emma wants his Clapham flat; he's staying at Ruby's" },
  { email: "emma@example.com", name: "Emma Clarke", flag: "🇳🇿", role: "New member: guest", story: "Just moved over, asked to stay at Sam's" },
  { email: "ruby@example.com", name: "Ruby Hart", flag: "🇦🇺", role: "Member: host", story: "Hosting Sam in Islington over Christmas" },
  { email: "team@example.com", name: "Kiki Team", flag: "💛", role: "Kiki staff", story: "Team desk: approve members, make intros" },
] as const;

export const isDemoMode = () => process.env.DEMO_MODE === "true";
export function demoPassword() {
  const pw = process.env.DEMO_PASSWORD;
  if (!pw) throw new Error("Set DEMO_PASSWORD in .env.local (the password every seeded demo account gets).");
  return pw;
}
