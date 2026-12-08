import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as blob from "@vercel/blob";

export interface Storage {
  driver: "local" | "s3" | "blob";
  put(key: string, data: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array>;
  delete(key: string): Promise<void>;
  stat(key: string): Promise<{ size: number; contentType: string } | null>;
  /** Short-lived URL the browser can download from directly (not available for local). */
  signedUrl?(key: string, ttlSeconds: number): Promise<string>;
}

function localStorage(): Storage {
  const root = path.resolve(process.env.LOCAL_UPLOAD_DIR || "./uploads");
  const resolve = (key: string) => {
    const p = path.resolve(root, key);
    if (!p.startsWith(root + path.sep)) throw new Error("Invalid storage key");
    return p;
  };
  return {
    driver: "local",
    async put(key, data) {
      const p = resolve(key);
      await fs.mkdir(path.dirname(p), { recursive: true });
      await fs.writeFile(p, data);
    },
    async get(key) {
      return new Uint8Array(await fs.readFile(resolve(key)));
    },
    async delete(key) {
      await fs.rm(resolve(key), { force: true });
    },
    async stat(key) {
      try {
        const s = await fs.stat(resolve(key));
        return { size: s.size, contentType: "application/octet-stream" };
      } catch {
        return null;
      }
    },
  };
}

function s3Storage(): Storage {
  const bucket = process.env.S3_BUCKET!;
  const client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
  });
  return {
    driver: "s3",
    async put(key, data, contentType) {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: data, ContentType: contentType }));
    },
    async get(key) {
      const r = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      return await r.Body!.transformToByteArray();
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
    async stat(key) {
      try {
        const r = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return { size: r.ContentLength ?? 0, contentType: r.ContentType ?? "application/octet-stream" };
      } catch {
        return null;
      }
    },
    async signedUrl(key, ttl) {
      const name = key.split("/").pop()!;
      return getSignedUrl(
        client,
        new GetObjectCommand({ Bucket: bucket, Key: key, ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(name)}` }),
        { expiresIn: ttl },
      );
    },
  };
}

// Vercel Blob, private store. Uploads come straight from the browser (see /api/upload),
// downloads use presigned URLs that expire.
function blobStorage(): Storage {
  return {
    driver: "blob",
    async put(key, data, contentType) {
      await blob.put(key, Buffer.from(data), { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
    },
    async get(key) {
      const r = await blob.get(key, { access: "private" });
      if (!r) throw new Error("Blob not found");
      return new Uint8Array(await new Response(r.stream as ReadableStream).arrayBuffer());
    },
    async delete(key) {
      await blob.del(key);
    },
    async stat(key) {
      try {
        const h = await blob.head(key);
        return { size: h.size, contentType: h.contentType };
      } catch {
        return null;
      }
    },
    async signedUrl(key, ttl) {
      const validUntil = Date.now() + ttl * 1000;
      const token = await blob.issueSignedToken({ pathname: key, operations: ["get"], validUntil });
      const { presignedUrl } = await blob.presignUrl(token, { operation: "get", pathname: key, validUntil, access: "private" });
      return presignedUrl;
    },
  };
}

export function storageDriver(): Storage["driver"] {
  const d = process.env.STORAGE_DRIVER;
  if (d === "s3" || d === "blob" || d === "local") return d;
  return process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "local";
}

let instance: Storage | null = null;
export function storage(): Storage {
  if (!instance) {
    const d = storageDriver();
    instance = d === "s3" ? s3Storage() : d === "blob" ? blobStorage() : localStorage();
  }
  return instance;
}

export function safeFileName(name: string) {
  const cleaned = name.normalize("NFKD").replace(/[^\w.\-]+/g, "_").replace(/^[._]+/, "").slice(-120);
  return cleaned || "file";
}

/** files/{userId}/{random}/{name} keeps the original name for downloads; covers are flat. */
export function newKey(prefix: "files" | "covers", userId: string, fileName: string) {
  const rand = randomBytes(16).toString("hex");
  if (prefix === "covers") {
    const ext = path.extname(fileName).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 6);
    return `covers/${userId}/${rand}${ext}`;
  }
  return `files/${userId}/${rand}/${safeFileName(fileName)}`;
}

export const FILE_KEY_RE = (userId: string) => new RegExp(`^files/${userId}/[a-f0-9]{32}/[\\w.\\-]{1,120}$`);
export const COVER_KEY_RE = (userId: string) => new RegExp(`^covers/${userId}/[a-f0-9]{32}\\.(png|jpe?g|webp|gif)$`);
