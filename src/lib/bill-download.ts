/** Export an already-authorized bill sheet. No queries, uploads or financial writes. */
export async function downloadBillPdf(sheet: HTMLElement, billNumber: string): Promise<void> {
  const number = billNumber.trim();
  if (!number) throw new Error("Bill number unavailable");
  const [{ toCanvas }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);
  const host = document.createElement("div");
  host.className = "bill-export-host";
  host.setAttribute("aria-hidden", "true");
  const clone = sheet.cloneNode(true);
  if (!(clone instanceof HTMLElement)) throw new Error("Bill unavailable");
  clone.classList.add("bill-sheet-export");
  host.appendChild(clone);
  document.body.appendChild(host);
  try {
    await document.fonts.ready;
    const canvas = await toCanvas(clone, { pixelRatio: 2, skipFonts: true });
    if (!canvas.width || !canvas.height) throw new Error("Bill unavailable");
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const margin = 14;
    const width = pdf.internal.pageSize.getWidth() - margin * 2;
    const height = pdf.internal.pageSize.getHeight() - margin * 2;
    const pixelsPerPage = Math.max(1, Math.floor(height * canvas.width / width));
    for (let top = 0; top < canvas.height; top += pixelsPerPage) {
      const part = document.createElement("canvas");
      part.width = canvas.width;
      part.height = Math.min(pixelsPerPage, canvas.height - top);
      const ctx = part.getContext("2d");
      if (!ctx) throw new Error("Bill unavailable");
      ctx.drawImage(canvas, 0, top, part.width, part.height, 0, 0, part.width, part.height);
      if (top > 0) pdf.addPage();
      pdf.addImage(part, "PNG", margin, margin, width, part.height * width / part.width);
    }
    pdf.save(`bill-${number.replace(/[^\p{L}\p{N}._-]/gu, "_")}.pdf`);
  } finally {
    host.remove();
  }
}