import { PDFDocument, StandardFonts, rgb, type PDFFont, type RGB } from "pdf-lib";

/**
 * Builds a MySocLabs invoice PDF from the official template.
 *
 * The original upload (public/templates/mysoclabs-invoice-template.pdf) is a
 * flattened PDF that still contains the sample invoice values. Covering those
 * values with rectangles leaves the sample text inside the file (a PDF editor
 * still shows/copies it), so the generator uses a cleaned copy of the same
 * template: public/templates/mysoclabs-invoice-template-blank.pdf. That file
 * was produced from the original by removing only the sample dynamic values
 * (invoice number, dates, sample client block, sample line item, sample
 * amounts and amount-in-words). The original PDF is untouched, and every
 * static element — logo, header, colours, borders, company/GSTIN details,
 * bank details, signature — is preserved.
 *
 * Coordinates below are measured from the original template (A4, 595.32 x
 * 841.92) and match the exact baselines/right edges the template used.
 */

export type InvoicePdfData = {
  invoice_number: string;
  client_name: string;
  amount: number | string;
  issue_date: string;
  due_date: string;
  notes?: string | null;
  status?: string | null;
};

const TEMPLATE_URL = "/templates/mysoclabs-invoice-template-blank.pdf";
const PAGE_HEIGHT = 841.92;
const INK = rgb(0.0667, 0.0667, 0.0667); // #111111 used by the template body text
const BLACK = rgb(0, 0, 0);

const GST_RATE = 0.18; // the template states "IGST @ 18% included in the total invoice value"

/** Keep only characters the standard PDF fonts can encode; keep line breaks. */
function pdfSafe(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/₹/g, "Rs.")
    .replace(/\t/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "");
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Accepts numbers or strings such as "96,000.00" / "Rs. 96000". */
function parseAmount(value: number | string | null | undefined): number {
  if (typeof value === "number") return value;
  const cleaned = String(value ?? "")
    .replace(/[,\s₹]/g, "")
    .replace(/^Rs\.?/i, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(round2(n));
}

/** yyyy-mm-dd → dd-mm-yyyy (the format used by the official template). */
function formatTemplateDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return pdfSafe(value);
  return `${match[3]}-${match[2]}-${match[1]}`;
}

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones ? `${TENS[tens]}-${ONES[ones]}` : TENS[tens];
}

function threeDigits(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundreds) parts.push(`${ONES[hundreds]} Hundred`);
  if (rest) parts.push(twoDigits(rest));
  return parts.join(" ");
}

/** Indian numbering system: crore / lakh / thousand. */
function indianWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${indianWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n) parts.push(threeDigits(n));
  return parts.join(" ");
}

function amountInWords(total: number): string {
  const rupees = Math.floor(total);
  const paise = Math.round((total - rupees) * 100);
  let words = `Indian Rupees ${indianWords(rupees)}`;
  if (paise > 0) words += ` and ${twoDigits(paise)} Paise`;
  return `${words} Only`;
}

function wrapAll(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) {
        lines.push(current);
        current = "";
      }
      // Hard-break a single word that is wider than the available space.
      let chunk = word;
      while (font.widthOfTextAtSize(chunk, size) > maxWidth && chunk.length > 1) {
        let cut = chunk.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(chunk.slice(0, cut), size) > maxWidth) cut -= 1;
        lines.push(chunk.slice(0, cut));
        chunk = chunk.slice(cut);
      }
      current = chunk;
    }
    if (current) lines.push(current);
  }
  return lines;
}

function ellipsize(line: string, font: PDFFont, size: number, maxWidth: number): string {
  if (font.widthOfTextAtSize(line, size) <= maxWidth) return line;
  let out = line;
  while (out.length > 1 && font.widthOfTextAtSize(`${out}...`, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}...`;
}

/** Always marks truncation, even when the visible line itself would fit. */
function ellipsizeForced(line: string, font: PDFFont, size: number, maxWidth: number): string {
  let out = line;
  while (out.length > 1 && font.widthOfTextAtSize(`${out}...`, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}...`;
}

/**
 * Wraps text inside a fixed template box. Tries each font size in order and
 * truncates with an ellipsis only if the text still does not fit, so long
 * names/notes can never overflow into neighbouring template content.
 */
function layoutText(
  text: string,
  font: PDFFont,
  sizes: number[],
  maxWidth: number,
  maxLines: number,
): { lines: string[]; size: number } {
  const clean = pdfSafe(text).trim();
  if (!clean) return { lines: [], size: sizes[0] };
  for (const size of sizes) {
    const lines = wrapAll(clean, font, size, maxWidth);
    if (lines.length <= maxLines) return { lines, size };
  }
  const size = sizes[sizes.length - 1];
  const lines = wrapAll(clean, font, size, maxWidth);
  const visible = lines.slice(0, maxLines);
  visible[visible.length - 1] =
    lines.length > maxLines
      ? ellipsizeForced(visible[visible.length - 1], font, size, maxWidth)
      : ellipsize(visible[visible.length - 1], font, size, maxWidth);
  return { lines: visible, size };
}

/**
 * Like layoutText, but the number of lines a font size may use is derived from
 * the vertical space between the first baseline and the bottom of the box, so
 * smaller text can use more lines without ever crossing the template border.
 */
function layoutTextBox(
  text: string,
  font: PDFFont,
  sizes: number[],
  maxWidth: number,
  firstBaseline: number,
  bottomLimit: number,
  lineHeightRatio: number,
): { lines: string[]; size: number; leading: number } {
  const clean = pdfSafe(text).trim();
  const lastSize = sizes[sizes.length - 1];
  const allowedFor = (size: number) =>
    Math.max(1, Math.floor((bottomLimit - firstBaseline) / (size * lineHeightRatio)) + 1);

  if (!clean) {
    return { lines: [], size: sizes[0], leading: sizes[0] * lineHeightRatio };
  }
  for (const size of sizes) {
    const lines = wrapAll(clean, font, size, maxWidth);
    if (lines.length <= allowedFor(size)) {
      return { lines, size, leading: size * lineHeightRatio };
    }
  }
  const leading = lastSize * lineHeightRatio;
  const allowed = allowedFor(lastSize);
  const all = wrapAll(clean, font, lastSize, maxWidth);
  const lines = all.slice(0, allowed);
  lines[lines.length - 1] =
    all.length > allowed
      ? ellipsizeForced(lines[lines.length - 1], font, lastSize, maxWidth)
      : ellipsize(lines[lines.length - 1], font, lastSize, maxWidth);
  return { lines, size: lastSize, leading };
}

type Page = ReturnType<PDFDocument["getPages"]>[number];

function drawLine(
  page: Page,
  text: string,
  x: number,
  baselineTop: number,
  size: number,
  font: PDFFont,
  color: RGB = INK,
) {
  if (!text) return;
  page.drawText(text, {
    x,
    y: PAGE_HEIGHT - baselineTop,
    size,
    font,
    color,
  });
}

function drawRight(
  page: Page,
  text: string,
  rightEdge: number,
  baselineTop: number,
  size: number,
  font: PDFFont,
  color: RGB = BLACK,
) {
  if (!text) return;
  page.drawText(text, {
    x: rightEdge - font.widthOfTextAtSize(text, size),
    y: PAGE_HEIGHT - baselineTop,
    size,
    font,
    color,
  });
}

/** Shrinks the font until the text fits, then ellipsizes as a last resort. */
function fitText(
  text: string,
  font: PDFFont,
  size: number,
  minSize: number,
  maxWidth: number,
): { text: string; size: number } {
  let fitted = size;
  while (fitted > minSize && font.widthOfTextAtSize(text, fitted) > maxWidth) {
    fitted = Math.round((fitted - 0.1) * 100) / 100;
  }
  const fittedText =
    font.widthOfTextAtSize(text, fitted) > maxWidth
      ? ellipsize(text, font, fitted, maxWidth)
      : text;
  return { text: fittedText, size: fitted };
}

function drawLineFit(
  page: Page,
  text: string,
  x: number,
  baselineTop: number,
  size: number,
  minSize: number,
  font: PDFFont,
  color: RGB,
  maxWidth: number,
) {
  if (!text) return;
  const fitted = fitText(text, font, size, minSize, maxWidth);
  drawLine(page, fitted.text, x, baselineTop, fitted.size, font, color);
}

function drawRightFit(
  page: Page,
  text: string,
  rightEdge: number,
  baselineTop: number,
  size: number,
  minSize: number,
  font: PDFFont,
  color: RGB,
  maxWidth: number,
) {
  if (!text) return;
  const fitted = fitText(text, font, size, minSize, maxWidth);
  drawRight(page, fitted.text, rightEdge, baselineTop, fitted.size, font, color);
}

export async function buildInvoicePdf(
  invoice: InvoicePdfData,
  templateBytes?: ArrayBuffer,
): Promise<Uint8Array> {
  // A zero amount is valid (e.g. a saved invoice that has not been priced yet).
  // Missing or unparseable amounts are shown as 0.00 instead of blocking the PDF.
  const parsedAmount = parseAmount(invoice.amount);
  const total = Number.isFinite(parsedAmount) && parsedAmount > 0 ? round2(parsedAmount) : 0;

  const bytes =
    templateBytes ??
    (await (async () => {
      const response = await fetch(TEMPLATE_URL);
      if (!response.ok) {
        throw new Error(`Could not load the invoice template (${response.status}).`);
      }
      return response.arrayBuffer();
    })());

  const pdf = await PDFDocument.load(bytes);
  const page = pdf.getPages()[0];
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const taxable = round2(total / (1 + GST_RATE));
  const igst = round2(total - taxable);
  const balanceDue = String(invoice.status ?? "").toLowerCase() === "paid" ? 0 : total;

  // ---- header: invoice number and dates (template baselines) ----
  drawLineFit(page, pdfSafe(invoice.invoice_number).trim(), 406.4, 135.26, 8.04, 6.0, regular, INK, 152);
  drawLineFit(page, formatTemplateDate(invoice.issue_date), 411.0, 145.1, 8.04, 6.0, regular, INK, 148);
  drawLineFit(page, formatTemplateDate(invoice.due_date), 398.6, 155.06, 8.04, 6.0, regular, INK, 150);

  // ---- bill to: client name (wraps inside the template box) ----
  const billTo = layoutTextBox(invoice.client_name, bold, [8.04, 7.2, 6.4, 6.0], 505, 241.7, 278, 1.22);
  billTo.lines.forEach((line, index) => {
    drawLine(page, line, 57.12, 241.7 + index * billTo.leading, billTo.size, bold);
  });

  // ---- item & description: notes become the service description ----
  const notes = layoutTextBox(invoice.notes ?? "", regular, [8.04, 7.2, 6.4, 6.0], 292, 343.85, 374.8, 1.18);
  notes.lines.forEach((line, index) => {
    drawLine(page, line, 92.06, 343.85 + index * notes.leading, notes.size, regular);
  });

  // ---- line item amounts (single line item, quantity 1) ----
  const taxableText = formatMoney(taxable);
  drawRightFit(page, taxableText, 489.68, 333.05, 9.96, 6.2, regular, BLACK, 43.8); // Taxable Val
  drawRightFit(page, taxableText, 556.52, 333.05, 9.96, 6.2, regular, BLACK, 43.8); // Amount

  // ---- totals block ----
  drawRightFit(page, formatMoney(taxable), 540.92, 392.93, 9.96, 6.2, regular, BLACK, 43.8);
  drawRightFit(page, formatMoney(igst), 540.92, 441.19, 9.96, 6.2, regular, BLACK, 43.8);
  drawRightFit(page, formatMoney(total), 540.92, 470.95, 9.96, 6.2, bold, BLACK, 43.8);
  drawRightFit(page, formatMoney(balanceDue), 540.92, 500.83, 9.96, 6.2, bold, BLACK, 43.8);

  // ---- amount in words (bottom-aligned inside its box) ----
  const words = layoutText(amountInWords(total), regular, [8.04, 7.2, 6.4], 275, 3);
  const wordsLeading = words.size * 1.24;
  words.lines.forEach((line, index) => {
    const baseline = 451.27 - (words.lines.length - 1 - index) * wordsLeading;
    drawLine(page, line, 58.08, baseline, words.size, regular);
  });

  return pdf.save();
}

function invoiceFileName(invoiceNumber: string): string {
  const cleaned = pdfSafe(invoiceNumber)
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `Invoice-${cleaned || Date.now()}.pdf`;
}

/** Generates the invoice PDF and triggers a browser download. */
export async function downloadInvoicePdf(invoice: InvoicePdfData): Promise<void> {
  const bytes = await buildInvoicePdf(invoice);
  const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = invoiceFileName(invoice.invoice_number);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
