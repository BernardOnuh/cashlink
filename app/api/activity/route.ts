import * as store from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await store.list(200));
}
