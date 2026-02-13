import * as pdfjsLib from 'pdfjs-dist';
import { toast } from 'sonner';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
export interface DocMetadata {
  dateOfService?: string;
  providerName?: string;
  taxID?: string;
  npi?: string;
  totalCharged?: number;
  confidence: number;
}
export async function extractTextFromPDF(
  file: File,
  onProgress?: (progress: number) => void
): Promise<{ text: string; metadata: DocMetadata }> {
  const arrayBuffer = await file.arrayBuffer();
  try {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const numPages = pdf.numPages;
    let fullText = '';
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const sortedItems = [...textContent.items].sort((a: any, b: any) => {
        // Sort items by Y descending (top to bottom) then X (left to right)
        if (Math.abs(a.transform[5] - b.transform[5]) < 5) {
          return a.transform[4] - b.transform[4];
        }
        return b.transform[5] - a.transform[5];
      });
      let lastY = -1;
      let pageText = '';
      sortedItems.forEach((item: any) => {
        // Normalize whitespaces and handle line breaks
        const str = item.str.replace(/\s+/g, ' ').trim();
        if (!str) return;
        if (lastY !== -1 && Math.abs(item.transform[5] - lastY) > 5) {
          pageText += '\n';
        } else if (lastY !== -1) {
          pageText += ' ';
        }
        pageText += str;
        lastY = item.transform[5];
      });
      fullText += `[Page ${i}]\n${pageText}\n\n`;
      onProgress?.(i / numPages);
    }
    // Hybrid check for scanned PDFs without text layer
    if (fullText.trim().length < 50) {
      toast.warning('Empty PDF Layer detected', {
        description: 'This PDF appears to be a scan. We recommend using the "Image Upload" mode for direct OCR analysis.',
        duration: 8000
      });
    }
    const metadata = extractMetadata(fullText);
    return { text: fullText, metadata };
  } catch (error) {
    console.error('PDF Extraction Error:', error);
    throw new Error('Failed to parse PDF structure. The file may be corrupted or protected.');
  }
}
function extractMetadata(text: string): DocMetadata {
  const datePattern = /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/;
  const totalPattern = /(?:Total|Amount Due|Balance|Due)[:\s]*\$?([\d,]+\.\d{2})/i;
  const providerPattern = /(?:Provider|Facility|Doctor|Hospital|Clinic)[:\s]*([A-Z\s,.-]{3,40})/i;
  const tinPattern = /\b(TIN|Tax\s*ID|Federal\s*ID)[:\s]*(\d{2}-\d{7})\b/i;
  const npiPattern = /\b(NPI)[:\s]*(\d{10})\b/i;
  const dateMatch = text.match(datePattern);
  const totalMatch = text.match(totalPattern);
  const providerMatch = text.match(providerPattern);
  const tinMatch = text.match(tinPattern);
  const npiMatch = text.match(npiPattern);
  // Advanced Confidence Scoring
  let score = 0;
  if (dateMatch) score += 0.2;
  if (totalMatch) score += 0.3;
  if (providerMatch) score += 0.15;
  if (tinMatch || npiMatch) score += 0.25;
  // Bonus: CPT Code density check
  const codeCount = (text.match(/\b([A-Z0-9]{5})\b/gi) || []).length;
  if (codeCount > 2) score += 0.1;
  return {
    dateOfService: dateMatch ? dateMatch[1] : undefined,
    totalCharged: totalMatch ? parseFloat(totalMatch[1].replace(/,/g, '')) : undefined,
    providerName: providerMatch ? providerMatch[1].trim() : undefined,
    taxID: tinMatch ? tinMatch[2] : undefined,
    npi: npiMatch ? npiMatch[2] : undefined,
    confidence: Math.min(1.0, score)
  };
}