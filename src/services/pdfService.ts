
// Cache for PDF.js worker to avoid repeated setup
let pdfjsLib: any = null;
let workerInitialized = false;

export const initializePDFjs = async () => {
  if (pdfjsLib && workerInitialized) return pdfjsLib;

  // Dynamic import is required to prevent pdfjs from being evaluated during SSR/prerender.
  // Use the legacy build for better Node/SSR compatibility.
  const pdfjsModule: any = await import("pdfjs-dist/legacy/build/pdf");
  pdfjsLib = pdfjsModule?.default ?? pdfjsModule;

  // 🔴 THIS MUST MATCH THE FILE NAME IN /public (served from root)
  // Use absolute URL to avoid Next.js rewriting the path to `/_next/public/...`.
  if (!workerInitialized && typeof window !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.min.mjs`;
    workerInitialized = true;
  }

  return pdfjsLib;
};
