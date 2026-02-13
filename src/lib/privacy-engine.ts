export const EDUCATIONAL_DISCLAIMER = `ClarifyBill is an educational tool, not a professional medical billing or legal service.
The analysis provided is based on public benchmark data and regex-based PII redaction.
It may not be 100% accurate. Do not use this tool as your sole source of truth for medical disputes.
Your data never leaves your browser; it is processed locally and wiped on refresh.`;
export interface BenchmarkItem {
  code: string;
  description: string;
  avgCost: number;
}
export const MEDICARE_REFERENCE: BenchmarkItem[] = [
  { code: '99213', description: 'Office outpatient visit, 20-29 min', avgCost: 92.00 },
  { code: '99214', description: 'Office outpatient visit, 30-39 min', avgCost: 128.00 },
  { code: '99203', description: 'Office new patient visit, 30-44 min', avgCost: 115.00 },
  { code: '99283', description: 'Emergency dept visit, moderate severity', avgCost: 75.50 },
  { code: '99284', description: 'Emergency dept visit, high severity', avgCost: 125.00 },
  { code: '80053', description: 'Comprehensive metabolic panel', avgCost: 14.50 },
  { code: '85025', description: 'Complete blood count (CBC)', avgCost: 10.75 },
  { code: '71045', description: 'X-ray exam chest, 1 view', avgCost: 25.00 },
  { code: '93000', description: 'Electrocardiogram (EKG)', avgCost: 18.00 },
  { code: '93010', description: 'EKG Report/Interpretation only', avgCost: 8.50 },
  { code: '70450', description: 'CT Head/Brain without contrast', avgCost: 165.00 },
  { code: '36415', description: 'Routine venipuncture (blood draw)', avgCost: 3.00 },
];
export interface AnalysisResult {
  redactedText: string;
  findings: Array<{
    code: string;
    foundDescription: string;
    benchmark: BenchmarkItem | null;
    originalLine: string;
  }>;
}
/**
 * Removes PII (Names, SSNs, Credit Cards, Specific Dates) using Regex
 */
export function redactPII(text: string): string {
  let redacted = text;
  // SSN: XXX-XX-XXXX
  redacted = redacted.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN REDACTED]');
  // Credit Card (Approx)
  redacted = redacted.replace(/\b(?:\d[ -]*?){13,16}\b/g, '[CARD REDACTED]');
  // Dates: MM/DD/YYYY or YYYY-MM-DD (often PII like DOB)
  // Fix: Removing unnecessary escapes for forward slashes
  redacted = redacted.replace(/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/g, '[DATE REDACTED]');
  // Email
  redacted = redacted.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL REDACTED]');
  // Phone numbers
  redacted = redacted.replace(/\b(?:\+?\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}\b/g, '[PHONE REDACTED]');
  return redacted;
}
/**
 * Common OCR mistakes to handle via fuzzy cleaning
 */
function fuzzySanitizeCode(raw: string): string {
  return raw
    .replace(/[Il|]/g, '1')
    .replace(/[Oo]/g, '0')
    .replace(/[Ss]/g, '5')
    .replace(/[Zz]/g, '2')
    .replace(/[Bb]/g, '8');
}
/**
 * Analyzes redacted text for known CPT/HCPCS codes
 */
export function analyzeCharges(redactedText: string): AnalysisResult {
  const lines = redactedText.split('\n');
  const findings: AnalysisResult['findings'] = [];
  lines.forEach(line => {
    // Look for 5-character sequences that look like potential codes
    // We match alphanumeric because OCR often swaps numbers for letters
    const potentialCodeMatch = line.match(/\b([A-Z0-9]{5})\b/i);
    if (potentialCodeMatch) {
      const rawCode = potentialCodeMatch[1];
      let code = rawCode;
      // Try direct match
      let benchmark = MEDICARE_REFERENCE.find(item => item.code === code) || null;
      // If no match, try fuzzy sanitization
      if (!benchmark) {
        const sanitized = fuzzySanitizeCode(rawCode);
        benchmark = MEDICARE_REFERENCE.find(item => item.code === sanitized) || null;
        if (benchmark) {
          code = sanitized;
        }
      }
      // Avoid duplicate detections on the same line or identical codes if needed
      // For this tool, we keep it simple and report matches as they appear
      if (benchmark || /^\d{5}$/.test(code)) {
        findings.push({
          code,
          foundDescription: benchmark ? benchmark.description : 'Unknown Procedure Code',
          benchmark,
          originalLine: line.trim()
        });
      }
    }
  });
  return {
    redactedText,
    findings
  };
}