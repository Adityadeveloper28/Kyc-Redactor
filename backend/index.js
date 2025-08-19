import express from "express";
import multer from "multer";
import { PDFDocument, rgb } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { fileURLToPath } from "url";
import path from "path";
import cors from "cors";

const app = express();
const upload = multer();

// Allow CORS only from http://localhost:5173
app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

const aadhaarRegex = /\b\d{4} \d{4} \d{4}\b/g;
// PAN format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)
const panRegex = /\b([A-Z]{5})(\d{4})([A-Z])\b/g;

// udyamRegex: Udyam registration number format
const udyamRegex = /\bUDYAM-[A-Z]\s?[A-Z]-\d{2}-\d{7,8}\b/g;
app.post("/api/redact", upload.single("pdf"), async (req, res) => {
  try {
    // Convert Buffer to Uint8Array for pdfjs-dist
    const uint8Array = new Uint8Array(req.file.buffer);

    // Convert Buffer to ArrayBuffer for pdf-lib
    const arrayBufferForPdfLib = req.file.buffer.buffer.slice(
      req.file.buffer.byteOffset,
      req.file.buffer.byteOffset + req.file.buffer.byteLength
    );
    const standardFontDataUrl =
      path.resolve("node_modules/pdfjs-dist/standard_fonts/") + "/";

    // Step 1: Extract text and positions using pdf.js
    const pdf = await pdfjsLib.getDocument({
      data: uint8Array,
      standardFontDataUrl,
    }).promise;
    const page = await pdf.getPage(1);
    const textContent = await page.getTextContent();

    // Step 2: Mask Aadhaar numbers by overlaying modified text
    const pdfDoc = await PDFDocument.load(arrayBufferForPdfLib);
    const pages = pdfDoc.getPages();
    if (pages.length > 0) {
      const pdfPage = pages[0];
      textContent.items.forEach((item) => {
        let masked = item.str;

        // Mask Aadhaar
        if (aadhaarRegex.test(masked)) {
          masked = masked.replace(
            /\b(\d{4}) (\d{4}) (\d{4})\b/g,
            (m, p1, p2, p3) => `XXXX XXXX ${p3}`
          );
        }

        // Mask PAN
        if (panRegex.test(masked)) {
          masked = masked.replace(
            /\b([A-Z]{5})(\d{4})([A-Z])\b/g,
            (m, p1, p2, p3) => `XXXXX${p2}${p3}`
          );
        }

        // Mask Udyam registration number
        if (udyamRegex.test(masked)) {
          masked = masked.replace(udyamRegex, (m) => {
            // Extract parts using regex groups
            const match = m.match(/UDYAM-([A-Z]\s?[A-Z])-(\d{2})-(\d{4,8})/);
            if (match) {
              const state = match[1];
              const district = match[2];
              const number = match[3];
              // Mask district and first 4 digits of number
              return `UDYAM-${state}-XX-XXXX${number.slice(-3)}`;
            }
            // Fallback mask
            return "UDYAM-XX-XX-XXXXXXX";
          });
        }
        // console which regex was used

        if (masked !== item.str) {
          pdfPage.drawRectangle({
            x: item.transform[4],
            y: item.transform[5],
            width: item.width,
            height: item.height,
            color: rgb(1, 1, 1),
          });
          pdfPage.drawText(masked, {
            x: item.transform[4],
            y: item.transform[5],
            size: item.height,
            color: rgb(0, 0, 0),
          });
        }
      });
    }

    const redactedBytes = await pdfDoc.save();
    res.setHeader("Content-Type", "application/pdf");
    res.send(Buffer.from(redactedBytes));
  } catch (err) {
    console.error("Redaction error:", err);
    res.status(500).send("Failed to redact PDF.");
  }
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});
