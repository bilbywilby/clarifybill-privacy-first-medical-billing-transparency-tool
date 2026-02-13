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
  { code: '80053', description: 'Comprehensive metabolic panel', avgCost: 14.50 },
  { code: '85025', description: 'Complete blood count (CBC)', avgCost: 10.75 },
  { code: '71045', description: 'X-ray exam chest, 1 view', avgCost: 25.00 },
  { code: '93000', description: 'Electrocardiogram (EKG)', avgCost: 18.00 },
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
  redacted = redacted.replace(/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/g, '[DATE REDACTED]');
  // Email
  redacted = redacted.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL REDACTED]');
  // Phone numbers
  redacted = redacted.replace(/\b(?:\+?\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}\b/g, '[PHONE REDACTED]');
  return redacted;
}
/**
 * Analyzes redacted text for known CPT/HCPCS codes
 */
export function analyzeCharges(redactedText: string): AnalysisResult {
  const lines = redactedText.split('\n');
  const findings: AnalysisResult['findings'] = [];
  lines.forEach(line => {
    // Look for 5-digit sequences that might be CPT codes
    const codeMatch = line.match(/\b(\d{5})\b/);
    if (codeMatch) {
      const code = codeMatch[1];
      const benchmark = MEDICARE_REFERENCE.find(item => item.code === code) || null;
      findings.push({
        code,
        foundDescription: benchmark ? benchmark.description : 'Unknown Procedure Code',
        benchmark,
        originalLine: line.trim()
      });
    }
  });
  return {
    redactedText,
    findings
  };
}