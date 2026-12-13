import { prisma } from "@/lib/prisma";
import { getVinyls } from "@/lib/data/crates";
import { partnerAuthorized, partnerName, pushPartnerKind } from "@/lib/data/partner";

/** This site's gift wantlist + vinyl wantlist, read by the other deployment (People → Wantlist). */
export async function GET(request: Request): Promise<Response> {
  if (!partnerAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  const [wishes, vinyls] = await Promise.all([
    prisma.wishItem.findMany({ orderBy: { createdAt: "desc" }, select: { title: true, price: true, link: true, note: true } }),
    getVinyls(false),
  ]);
  return Response.json({
    wishes: wishes.map((w) => ({ ...w, price: w.price === null ? null : Number(w.price) })),
    vinyls: vinyls.map(({ artist, title, year, cover, price }) => ({ artist, title, year, cover, price })),
  });
}

/** The partner added something to their wantlist: push to every device here with "partner-wish" on. */
export async function POST(request: Request): Promise<Response> {
  if (!partnerAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  const name = partnerName();
  if (!name) return new Response("Partner not configured", { status: 404 });
  const body = (await request.json().catch(() => null)) as { id?: unknown; title?: unknown } | null;
  const { id, title } = body ?? {};
  if (typeof id !== "string" || !/^[\w-]{1,40}$/.test(id) || typeof title !== "string" || !title.trim() || title.length > 400) {
    return new Response("Bad request", { status: 400 });
  }
  const payload = { title: `${name} added to their wantlist`, body: title.trim(), url: "/people/wantlist", tag: "partner-wish" };
  return Response.json(await pushPartnerKind("partner-wish", id, payload));
}
