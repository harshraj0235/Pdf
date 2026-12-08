import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";

/**
 * Stamps every page with the buyer's identity. Discourages sharing and lets the
 * seller trace a leaked copy back to the order. Falls back to the original file
 * if the PDF is encrypted or malformed.
 */
export async function stampPdf(input: Uint8Array, line: string): Promise<Uint8Array> {
  try {
    const doc = await PDFDocument.load(input, { updateMetadata: false });
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const safe = line.replace(/[^\x20-\x7E]/g, "?");
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      page.drawText(safe, { x: 24, y: 14, size: 7, font, color: rgb(0.45, 0.45, 0.45), opacity: 0.8 });
      const size = Math.max(10, Math.min(width, height) / 28);
      const w = font.widthOfTextAtSize(safe, size);
      page.drawText(safe, {
        x: width / 2 - (w / 2) * Math.cos(Math.PI / 4),
        y: height / 2 - (w / 2) * Math.sin(Math.PI / 4),
        size,
        font,
        color: rgb(0.6, 0.6, 0.6),
        opacity: 0.12,
        rotate: degrees(45),
      });
    }
    doc.setSubject(safe);
    return await doc.save();
  } catch {
    return input;
  }
}
