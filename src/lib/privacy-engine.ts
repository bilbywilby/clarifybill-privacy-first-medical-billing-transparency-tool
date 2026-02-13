export const EDUCATIONAL_DISCLAIMER = `ClarifyBill is an educational tool, not a professional medical billing or legal service.
The analysis provided is based on public benchmark data and regex-based PII redaction.
It may not be 100% accurate. Do not use this tool as your sole source of truth for medical disputes.
Your data never leaves your browser; it is processed locally and wiped on refresh.`;
export const ACT_102_CONTEXT = `Pennsylvania Act 102 (Medical Billing Transparency) provides patients the right to request a detailed, itemized bill from health care providers. This tool helps identify common codes to facilitate those discussions.`;
export interface BenchmarkItem {
  code: string;
  description: string;
  avgCost: number;
}
export const MEDICARE_REFERENCE: BenchmarkItem[] = [
  { code: '99213', description: 'Office outpatient visit, 20-29 min', avgCost: 92.00 },
  { code: '99214', description: 'Office outpatient visit, 30-39 min', avgCost: 128.00 },
  { code: '99215', description: 'Office outpatient visit, 40-54 min (Complex)', avgCost: 182.00 },
  { code: '99203', description: 'Office new patient visit, 30-44 min', avgCost: 115.00 },
  { code: '99283', description: 'Emergency dept visit, moderate severity', avgCost: 75.50 },
  { code: '99284', description: 'Emergency dept visit, high severity', avgCost: 125.00 },
  { code: '99285', description: 'Emergency dept visit, critically ill/injured', avgCost: 220.00 },
  { code: '80048', description: 'Basic metabolic panel', avgCost: 11.50 },
  { code: '80053', description: 'Comprehensive metabolic panel', avgCost: 14.50 },
  { code: '85025', description: 'Complete blood count (CBC)', avgCost: 10.75 },
  { code: '71045', description: 'X-ray exam chest, 1 view', avgCost: 25.00 },
  { code: '70450', description: 'CT Head/Brain without contrast', avgCost: 165.00 },
  { code: '70486', description: 'CT Maxillofacial without contrast', avgCost: 185.00 },
  { code: '74177', description: 'CT Abdomen & Pelvis with contrast', avgCost: 285.00 },
  { code: '72141', description: 'MRI Lumbar Spine without contrast', avgCost: 245.00 },
  { code: '45378', description: 'Diagnostic Colonoscopy', avgCost: 380.00 },
  { code: '90686', description: 'Flu Vaccine (Preservative Free)', avgCost: 19.50 },
  { code: '93000', description: 'Electrocardiogram (EKG)', avgCost: 18.00 },
  { code: '93010', description: 'EKG Report/Interpretation only', avgCost: 8.50 },
  { code: '36415', description: 'Routine venipuncture (blood draw)', avgCost: 3.00 },
];
export interface AnalysisFinding {
  code: string;
  foundDescription: string;
  benchmark: BenchmarkItem | null;
  originalLine: string;
  chargedAmount: number;
  diffPercent: number;
}
export interface AnalysisResult {
  redactedText: string;
  findings: AnalysisFinding[];
  totalCharged: number;
  totalBenchmark: number;
}
/**
 * Enhanced PII Redaction
 */
export function redactPII(text: string): string {
  let redacted = text;
  // SSN: XXX-XX-XXXX
  redacted = redacted.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN REDACTED]');
  // Credit Card
  redacted = redacted.replace(/\b(?:\d[ -]*?){13,16}\b/g, '[CARD REDACTED]');
  // Dates (MM/DD/YYYY or YYYY-MM-DD)
  redacted = redacted.replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, '[DATE REDACTED]');
  // Full Names (Approximation: Capitalized pairs)
  redacted = redacted.replace(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g, '[NAME REDACTED]');
  // Addresses (Simple pattern: Number + Name + St/Ave/Rd)
  redacted = redacted.replace(/\b\d+\s[A-Z][a-zA-Z]+\s(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr)\b/gi, '[ADDRESS REDACTED]');
  // Zip Codes (5 or 9 digit)
  redacted = redacted.replace(/\b\d{5}(-\d{4})?\b/g, '[ZIP REDACTED]');
  // MRN / Patient ID
  redacted = redacted.replace(/(Patient|Member|MRN)\s*ID:\s*[\w-]+/gi, '[ID REDACTED]');
  // NPI (10-digit numbers)
  redacted = redacted.replace(/\b\d{10}\b/g, '[NPI REDACTED]');
  // Email
  redacted = redacted.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL REDACTED]');
  // Phone numbers
  redacted = redacted.replace(/\b(?:\+?\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}\b/g, '[PHONE REDACTED]');
  return redacted;
}
function extractAmount(line: string): number {
  const amountMatch = line.match(/\$?\b(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\b/);
  if (amountMatch) {
    return parseFloat(amountMatch[1].replace(/,/g, '')) || 0;
  }
  return 0;
}
function fuzzySanitizeCode(raw: string): string {
  return raw
    .replace(/[Il|]/g, '1')
    .replace(/[Oo]/g, '0')
    .replace(/[Ss]/g, '5')
    .replace(/[Zz]/g, '2')
    .replace(/[Bb]/g, '8');
}
export function analyzeCharges(redactedText: string): AnalysisResult {
  const lines = redactedText.split('\n');
  const findings: AnalysisFinding[] = [];
  let totalCharged = 0;
  let totalBenchmark = 0;
  lines.forEach(line => {
    const potentialCodeMatch = line.match(/\b([A-Z0-9]{5})\b/i);
    if (potentialCodeMatch) {
      const rawCode = potentialCodeMatch[1];
      let code = rawCode;
      let benchmark = MEDICARE_REFERENCE.find(item => item.code === code) || null;
      if (!benchmark) {
        const sanitized = fuzzySanitizeCode(rawCode);
        benchmark = MEDICARE_REFERENCE.find(item => item.code === sanitized) || null;
        if (benchmark) code = sanitized;
      }
      if (benchmark || /^\d{5}$/.test(code)) {
        const charged = extractAmount(line);
        const benchmarkCost = benchmark?.avgCost || 0;
        const diff = benchmarkCost > 0 ? ((charged - benchmarkCost) / benchmarkCost) * 100 : 0;
        findings.push({
          code,
          foundDescription: benchmark ? benchmark.description : 'Unknown Procedure Code',
          benchmark,
          originalLine: line.trim(),
          chargedAmount: charged,
          diffPercent: isFinite(diff) ? diff : 0
        });
        totalCharged += charged;
        totalBenchmark += benchmarkCost;
      }
    }
  });
  return {
    redactedText,
    findings,
    totalCharged,
    totalBenchmark
  };
}