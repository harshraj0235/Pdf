import { storage } from "@/lib/storage";

export async function GET(_req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key } = await ctx.params;
  const k = key.join("/");
  if (!/^covers\/(?:[a-z0-9]+\/)?[a-f0-9]{32}\.(png|jpe?g|webp|gif)$/.test(k)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await storage().get(k);
    const ext = k.split(".").pop()!;
    const type = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : `image/${ext}`;
    return new Response(Buffer.from(bytes), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
