import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentUser } from "@/lib/auth";
import { COVER_KEY_RE, FILE_KEY_RE } from "@/lib/storage";

// Issues short-lived tokens so the seller's browser can upload straight to
// private Vercel Blob storage (bypasses the 4.5 MB function body limit).
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const user = await currentUser();
        if (!user) throw new Error("Not signed in");
        if (COVER_KEY_RE(user.id).test(pathname)) {
          return { allowedContentTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"], maximumSizeInBytes: 5 * 1024 * 1024, addRandomSuffix: false };
        }
        if (FILE_KEY_RE(user.id).test(pathname)) {
          return { maximumSizeInBytes: 2 * 1024 * 1024 * 1024, addRandomSuffix: false };
        }
        throw new Error("Invalid upload path");
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
