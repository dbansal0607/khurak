import { getDb } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await (await getDb()).execute("SELECT id FROM drafts LIMIT 1");
    return Response.json(
      { ready: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ ready: false }, { status: 503 });
  }
}
