import { FileUp, FileWarning, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import logoImg from "../assets/download (2).jpg"; // Save the first image as logo.png in assets
import detectiveImg from "../assets/preview.png"; // Save the second image as preview.png in assets

// Point to local worker from pdfjs-dist
pdfjs.GlobalWorkerOptions.workerSrc = "./pdf.worker.min.js";

function PdfRedactor() {
  const fileInputRef = useRef(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [redactedPdfUrl, setRedactedPdfUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const redactPdf = async (file) => {
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("pdf", file);

      const response = await fetch("http://localhost:5000/api/redact", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Redaction failed");

      const blob = await response.blob();
      if (blob.type !== "application/pdf") {
        setError("Returned file is not a PDF.");
        return;
      }

      const url = URL.createObjectURL(blob);
      setRedactedPdfUrl(url);
    } catch (err) {
      setError("Failed to redact PDF.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === "application/pdf") {
      setPdfFile(file);
      setRedactedPdfUrl(null);
      setError("");
    } else {
      setError("Please upload a valid PDF file.");
      setPdfFile(null);
      setRedactedPdfUrl(null);
    }
  };

  const handleRedactClick = () => {
    if (pdfFile) {
      redactPdf(pdfFile);
    }
  };

  return (
    <div className="min-h-screen max-w-screen bg-[#3e2723] font-sans">
      <div className="max-w-screen h-screen w-full mx-auto p-8 bg-[#4e342e] rounded-2xl shadow-2xl flex flex-col md:flex-row gap-10">
        {/* Left: Input & Actions */}
        <div className="md:w-1/2 flex flex-col items-center justify-center p-8 bg-[#4e342e] rounded-xl shadow-lg border border-[#6d4c41] font-sans">
          <img
            src={logoImg}
            alt="Logo"
            className="w-20 h-20 mb-4 rounded-full object-cover shadow-lg"
          />
          <h2 className="text-4xl font-extrabold mb-4 text-[#ffe0b2] tracking-tight font-sans">
            KYC PDF Redactor
          </h2>
          <p className="mb-6 text-[#bcaaa4] text-lg font-medium text-center">
            Redact Aadhaar, PAN, and Udyam details from your PDF documents
            securely.
          </p>
          <div
            className="w-full mb-4 flex flex-col items-center justify-center border-2 border-dashed border-[#bcaaa4] rounded-xl bg-[#3e2723] hover:border-[#ffcc80] transition cursor-pointer py-10"
            onClick={() => fileInputRef.current.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const file = e.dataTransfer.files[0];
              if (file && file.type === "application/pdf") {
                setPdfFile(file);
                setRedactedPdfUrl(null);
                setError("");
              } else {
                setError("Please upload a valid PDF file.");
                setPdfFile(null);
                setRedactedPdfUrl(null);
              }
            }}
          >
            <Upload className="w-12 h-12 text-[#ffcc80] mb-2" />
            <span className="text-[#ffe0b2] font-semibold text-lg">
              Drag & drop PDF here, or{" "}
              <span className="underline text-[#ffcc80]">browse</span>
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
          {pdfFile && (
            <div className="mb-4 text-center">
              <span className="text-[#ffcc80] font-medium">Selected file:</span>{" "}
              <span className="text-[#ffe0b2]">{pdfFile.name}</span>
            </div>
          )}
          <button
            className="bg-[#6d4c41] text-[#ffe0b2] px-8 py-3 rounded-full font-bold text-lg hover:bg-[#8d6e63] transition disabled:opacity-50 shadow-lg mt-2"
            onClick={handleRedactClick}
            disabled={!pdfFile || loading}
          >
            {loading ? "Redacting..." : "Redact PDF"}
          </button>
          {error && (
            <div className="mt-4 text-[#ff8a65] font-semibold text-center">
              {error}
            </div>
          )}
        </div>

        {/* Right: PDF Preview */}
        <div
          className={`w-full md:w-1/2  rounded-xl shadow-lg flex items-center justify-center 
            p-6 bg-[#5d4037]
          `}
        >
          {redactedPdfUrl ? (
            <div className="w-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-[#ffe0b2]">
                  Redacted PDF Preview
                </h3>
                <a
                  href={redactedPdfUrl}
                  download="redacted.pdf"
                  className="text-[#ffcc80] text-sm hover:underline border px-2 py-1 rounded-full bg-amber-950 hover:bg-amber-600 font-semibold block mt-2 hover:text-[#ffe0b2] transition"
                >
                  Download Redacted PDF
                </a>
              </div>
              <div
                className="bg-[#3e2723] rounded-lg overflow-hidden border border-[#bcaaa4] mb-4 flex justify-center m-auto items-center max-h-[75vh] overflow-y-auto"
                style={{ minHeight: "400px", width: "400px" }}
              >
                <Document file={redactedPdfUrl}>
                  <Page
                    pageNumber={1}
                    width={400}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                  />
                </Document>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center w-full h-full">
              <FileWarning className="w-24 h-24 text-[#bcaaa4] mb-4 opacity-80" />
              <span className="text-[#ffe0b2] text-xl font-semibold">
                No PDF uploaded
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PdfRedactor;
