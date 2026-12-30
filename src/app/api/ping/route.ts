import { isAuthed } from "@/lib/auth";

/** Is the server reachable right now (`ResumeReload`)? */
export async function GET() {
  if (!(await isAuthed())) return new Response(null, { status: 401 });
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
