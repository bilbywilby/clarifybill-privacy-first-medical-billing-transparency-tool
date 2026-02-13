import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
export interface DocMetadata {
  dateOfService?: string;
  providerName?: string;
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
    let allItems: any[] = [];
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      // Sort items by Y coordinate (top to bottom) then X (left to right)
      const sortedItems = [...textContent.items].sort((a: any, b: any) => {
        if (Math.abs(a.transform[5] - b.transform[5]) < 5) {
          return a.transform[4] - b.transform[4];
        }
        return b.transform[5] - a.transform[5];
      });
      let lastY = -1;
      let pageText = '';
      sortedItems.forEach((item: any) => {
        if (lastY !== -1 && Math.abs(item.transform[5] - lastY) > 5) {
          pageText += '\n';
        } else if (lastY !== -1) {
          pageText += ' ';
        }
        pageText += item.str;
        lastY = item.transform[5];
      });
      fullText += `--- Page ${i} ---\n${pageText}\n\n`;
      allItems = [...allItems, ...sortedItems];
      onProgress?.(i / numPages);
    }
    const metadata = extractMetadata(fullText);
    return { text: fullText, metadata };
  } catch (error) {
    console.error('PDF Extraction Error:', error);
    throw new Error('Failed to parse PDF. Ensure it is not password protected.');
  }
}
function extractMetadata(text: string): DocMetadata {
  const datePattern = /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/;
  const totalPattern = /(?:Total|Amount Due|Balance|Statement Total)[:\s]*\$?([\d,]+\.\d{2})/i;
  const providerPattern = /(?:Provider|Facility|Doctor|Hospital|Clinic)[:\s]*([A-Z\s,]{3,30})/i;
  const dateMatch = text.match(datePattern);
  const totalMatch = text.match(totalPattern);
  const providerMatch = text.match(providerPattern);
  let confidence = 0;
  if (dateMatch) confidence += 0.3;
  if (totalMatch) confidence += 0.4;
  if (providerMatch) confidence += 0.2;
  if (text.includes('CPT') || text.includes('Code')) confidence += 0.1;
  return {
    dateOfService: dateMatch ? dateMatch[1] : undefined,
    totalCharged: totalMatch ? parseFloat(totalMatch[1].replace(/,/g, '')) : undefined,
    providerName: providerMatch ? providerMatch[1].trim() : undefined,
    confidence
  };
}