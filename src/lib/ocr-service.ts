import { createWorker } from 'tesseract.js';
export async function extractTextFromImage(
  file: File, 
  onProgress?: (progress: number) => void
): Promise<string> {
  const worker = await createWorker('eng', 1, {
    logger: m => {
      if (m.status === 'recognizing text') {
        onProgress?.(m.progress);
      }
    }
  });
  try {
    const { data: { text } } = await worker.recognize(file);
    await worker.terminate();
    return text;
  } catch (error) {
    console.error('OCR Error:', error);
    await worker.terminate();
    throw new Error('Failed to extract text from the image. Please try a clearer scan or paste the text manually.');
  }
}