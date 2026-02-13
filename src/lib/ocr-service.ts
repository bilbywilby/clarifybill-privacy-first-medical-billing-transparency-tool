import { createWorker } from 'tesseract.js';
export async function extractTextFromImage(
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> {
  const worker = await createWorker('eng', 1, {
    logger: m => {
      if (m.status === 'recognizing text') {
        // Map recognizing progress to a 20-100% range
        onProgress?.(0.2 + (m.progress * 0.8));
      } else if (m.status === 'loading tesseract core') {
        onProgress?.(0.05);
      } else if (m.status === 'initializing api') {
        onProgress?.(0.1);
      }
    }
  });
  try {
    const { data: { text } } = await worker.recognize(file);
    return text;
  } catch (error) {
    console.error('OCR Error:', error);
    throw new Error('Failed to extract text from the image. Please try a clearer scan or paste the text manually.');
  } finally {
    // Ensure worker is terminated to free memory
    await worker.terminate();
  }
}