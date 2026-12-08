"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { saveProduct } from "@/app/actions";

const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const safeName = (n: string) => n.normalize("NFKD").replace(/[^\w.\-]+/g, "_").replace(/^[._]+/, "").slice(-120) || "file";

type P = {
  id: string; title: string; description: string; kind: string; currency: string; price: number;
  payWhatYouWant: boolean; minPrice: number; linkUrl: string | null; stampPdf: boolean; published: boolean;
  fileName: string | null; coverKey: string | null;
};

const major = (n: number) => (n / 100).toFixed(2).replace(/\.00$/, "");

// directUploadUserId is set when files go straight from the browser to blob storage.
export default function ProductForm({ product, directUploadUserId }: { product?: P; directUploadUserId?: string | null }) {
  const [state, action, pending] = useActionState(saveProduct, undefined);
  const [progress, setProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  useEffect(() => setProgress(null), [state]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (!directUploadUserId) return; // normal server-side upload
    e.preventDefault();
    setUploadError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const file = fd.get("file");
      if (file instanceof File && file.size > 0) {
        const key = `files/${directUploadUserId}/${hex()}/${safeName(file.name)}`;
        await upload(key, file, {
          access: "private",
          handleUploadUrl: "/api/upload",
          multipart: file.size > 50 * 1024 * 1024,
          onUploadProgress: (p) => setProgress(`Uploading file… ${Math.round(p.percentage)}%`),
        });
        fd.set("uploadedFileKey", key);
        fd.set("uploadedFileName", file.name);
      }
      fd.delete("file");
      const cover = fd.get("cover");
      if (cover instanceof File && cover.size > 0) {
        const ext = (cover.name.split(".").pop() || "png").toLowerCase().replace("jpeg", "jpg");
        const key = `covers/${directUploadUserId}/${hex()}.${ext}`;
        setProgress("Uploading cover…");
        await upload(key, cover, { access: "private", handleUploadUrl: "/api/upload", contentType: cover.type });
        fd.set("uploadedCoverKey", key);
      }
      fd.delete("cover");
    } catch (err) {
      setProgress(null);
      setUploadError(`Upload failed: ${(err as Error).message}`);
      return;
    }
    setProgress("Saving…");
    startTransition(() => action(fd));
  }
  const [kind, setKind] = useState(product?.kind ?? "FILE");
  const [pwyw, setPwyw] = useState(product?.payWhatYouWant ?? false);
  return (
    <form action={action} onSubmit={onSubmit} className="card">
      {(uploadError || state?.error) && <div className="error">{uploadError || state?.error}</div>}
      {product && <input type="hidden" name="id" value={product.id} />}
      <label htmlFor="title">Title</label>
      <input id="title" name="title" type="text" required maxLength={120} defaultValue={product?.title} />
      <label htmlFor="description">Description</label>
      <textarea id="description" name="description" defaultValue={product?.description} placeholder="What buyers get, who it's for, what's inside…" />

      <label htmlFor="kind">What are you selling?</label>
      <select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="FILE">A file (PDF, ebook, ZIP, presets, audio, video…)</option>
        <option value="LINK">Access to a link (Notion, Figma, Canva, course, community…)</option>
        <option value="LICENSE">Software with a license key (plus an optional file)</option>
      </select>

      {(kind === "FILE" || kind === "LICENSE") && (
        <>
          <label htmlFor="file">File {product?.fileName && <span className="muted">(current: {product.fileName})</span>}</label>
          <input id="file" name="file" type="file" />
          <div className="hint">{directUploadUserId ? "Up to 2 GB." : "Up to 500 MB."} Buyers get expiring, download-limited links.</div>
          <label className="check"><input type="checkbox" name="stampPdf" defaultChecked={product?.stampPdf ?? true} /> Stamp PDFs with the buyer&apos;s email (anti-piracy)</label>
        </>
      )}
      {kind === "LINK" && (
        <>
          <label htmlFor="linkUrl">Link buyers get after paying</label>
          <input id="linkUrl" name="linkUrl" type="url" required placeholder="https://…" defaultValue={product?.linkUrl ?? ""} />
          <div className="hint">Never shown on the public page; only revealed in the buyer&apos;s library.</div>
        </>
      )}

      <div className="row" style={{ alignItems: "flex-end" }}>
        <div style={{ flex: 1 }}>
          <label htmlFor="price">{pwyw ? "Suggested price" : "Price"}</label>
          <input id="price" name="price" type="text" inputMode="decimal" required defaultValue={product ? major(product.price) : "9"} />
        </div>
        <div style={{ width: 140 }}>
          <label htmlFor="currency">Currency</label>
          <select id="currency" name="currency" defaultValue={product?.currency ?? "usd"}>
            <option value="usd">USD $</option>
            <option value="inr">INR ₹ (UPI)</option>
            <option value="eur">EUR €</option>
            <option value="gbp">GBP £</option>
          </select>
        </div>
      </div>
      <div className="hint">Use 0 for a free product (lead magnet). INR products can be paid by UPI.</div>
      <label className="check"><input type="checkbox" name="payWhatYouWant" checked={pwyw} onChange={(e) => setPwyw(e.target.checked)} /> Let buyers pay what they want</label>
      {pwyw && (
        <>
          <label htmlFor="minPrice">Minimum price</label>
          <input id="minPrice" name="minPrice" type="text" inputMode="decimal" defaultValue={product ? major(product.minPrice) : "0"} />
        </>
      )}

      <label htmlFor="cover">Cover image</label>
      <input id="cover" name="cover" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />

      <label className="check" style={{ marginTop: 18 }}><input type="checkbox" name="published" defaultChecked={product?.published ?? false} /> Published (visible and buyable)</label>
      <button className="btn brand" style={{ marginTop: 18 }} disabled={pending || !!progress}>
        {progress ? progress : pending ? "Saving… (large files take a moment)" : "Save product"}
      </button>
    </form>
  );
}
