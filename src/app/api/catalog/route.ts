import { getCatalog } from "@/lib/food/admin";

export async function GET() {
  const catalog = await getCatalog();
  return Response.json(catalog, {
    headers: {
      "cache-control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
