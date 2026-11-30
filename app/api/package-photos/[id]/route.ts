import { NextRequest } from "next/server";
import { OWNER_COOKIE } from "@/lib/config";
import { readPhoto } from "@/lib/package-photos";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest,{params}:{params:Promise<{id:string}>}) {
  const bytes = await readPhoto((await params).id,req.cookies.get(OWNER_COOKIE)?.value || "");
  return new Response(bytes,{status:bytes?200:404,headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
