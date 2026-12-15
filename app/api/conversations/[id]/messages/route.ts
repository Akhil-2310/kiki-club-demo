import { getConversation, getMessages } from "@/lib/db";
import { getViewer } from "@/lib/session";

/** Polled by the chat view for new messages: GET ?after=<createdAt of the last message it has>. */
export async function GET(request: Request, ctx: RouteContext<"/api/conversations/[id]/messages">) {
  const viewer = await getViewer();
  if (!viewer || viewer.status !== "approved") return Response.json({ error: "Sign in first" }, { status: 401 });
  const { id } = await ctx.params;
  if (!(await getConversation(id, viewer.id))) return Response.json({ error: "Not found" }, { status: 404 });
  const after = new URL(request.url).searchParams.get("after") ?? undefined;
  const rows = await getMessages(id, after);
  return Response.json({ messages: rows.map((m) => ({ id: m.id, authorId: m.authorId, body: m.body, createdAt: m.createdAt })) });
}
