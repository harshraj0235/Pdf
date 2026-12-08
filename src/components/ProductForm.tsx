"use client";
import { useActionState, useState } from "react";
import { saveProduct } from "@/app/actions";

type P = {
  id: string; title: string; description: string; kind: string; currency: string; price: number;
  payWhatYouWant: boolean; minPrice: number; linkUrl: string | null; stampPdf: boolean; published: boolean;
  fileName: string | null; coverKey: string | null;
};

const major = (n: number) => (n / 100).toFixed(2).replace(/\.00$/, "");

export default function ProductForm({ product }: { product?: P }) {
  const [state, action, pending] = useActionState(saveProduct, undefined);
  const [kind, setKind] = useState(product?.kind ?? "FILE");
  const [pwyw, setPwyw] = useState(product?.payWhatYouWant ?? false);
  return (
    <form action={action} className="card">
      {state?.error && <div className="error">{state.error}</div>}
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
          <div className="hint">Up to 500 MB. Buyers get expiring, download-limited links.</div>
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
      <button className="btn brand" style={{ marginTop: 18 }} disabled={pending}>{pending ? "Saving… (large files take a moment)" : "Save product"}</button>
    </form>
  );
}
