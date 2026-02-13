import { evaluateRules, RuleViolation, calculateAuditScore } from './rules-engine';
export const EDUCATIONAL_DISCLAIMER = `ClarifyBill is an educational tool, not a professional medical billing or legal service.
The analysis provided is based on public benchmark data and regex-based PII redaction.
It may not be 100% accurate. Do not use this tool as your sole source of truth for medical disputes.
Your data never leaves your browser; it is processed locally and wiped on refresh.`;
export const ACT_102_CONTEXT = `Pennsylvania Act 102 (Medical Billing Transparency) provides patients the right to request a detailed, itemized bill from health care providers. This tool helps identify common codes to facilitate those discussions.`;
export const PA_PID_ADVICE = `Charges exceeding 20% of the Pennsylvania Insurance Department (PID) marketplace average may warrant a formal inquiry or appeal with your provider.`;
export interface BenchmarkItem {
  code: string;
  description: string;
  avgCost: number;
  paMarketplaceAvg?: number;
  range?: [number, number]; // [Low, High]
}
export const MEDICARE_REFERENCE: BenchmarkItem[] = [
  // E/M Visits (2024-25 Pricing)
  { code: '99213', description: 'Office visit, established, 20-29 min', avgCost: 92.50, paMarketplaceAvg: 115.00, range: [85, 140] },
  { code: '99214', description: 'Office visit, established, 30-39 min', avgCost: 129.00, paMarketplaceAvg: 165.00, range: [120, 195] },
  { code: '99215', description: 'Office visit, established, 40-54 min', avgCost: 183.00, paMarketplaceAvg: 235.00, range: [170, 280] },
  { code: '99203', description: 'Office visit, new patient, 30-44 min', avgCost: 116.00, paMarketplaceAvg: 148.00, range: [100, 180] },
  { code: '99204', description: 'Office visit, new patient, 45-59 min', avgCost: 168.00, paMarketplaceAvg: 210.00, range: [150, 260] },
  // Emergency
  { code: '99283', description: 'ER visit, moderate severity', avgCost: 76.00, paMarketplaceAvg: 380.00, range: [250, 650] },
  { code: '99284', description: 'ER visit, high severity', avgCost: 126.00, paMarketplaceAvg: 620.00, range: [450, 950] },
  { code: '99285', description: 'ER visit, critically ill/high complexity', avgCost: 221.00, paMarketplaceAvg: 980.00, range: [750, 2200] },
  // Laboratory Panels
  { code: '80048', description: 'Basic Metabolic Panel', avgCost: 11.60, paMarketplaceAvg: 48.00, range: [35, 95] },
  { code: '80053', description: 'Comprehensive Metabolic Panel', avgCost: 14.65, paMarketplaceAvg: 65.00, range: [45, 140] },
  { code: '85025', description: 'Complete Blood Count (CBC)', avgCost: 10.80, paMarketplaceAvg: 42.00, range: [25, 85] },
  // Imaging
  { code: '71045', description: 'X-ray chest, 1 view', avgCost: 26.00, paMarketplaceAvg: 110.00, range: [80, 220] },
  { code: '70450', description: 'CT Head/Brain w/o contrast', avgCost: 168.00, paMarketplaceAvg: 495.00, range: [350, 850] },
  { code: '74177', description: 'CT Abdomen & Pelvis w/ contrast', avgCost: 288.00, paMarketplaceAvg: 920.00, range: [650, 1600] },
  { code: '72141', description: 'MRI Lumbar Spine w/o contrast', avgCost: 248.00, paMarketplaceAvg: 750.00, range: [550, 1400] },
  // Surgery/Procedures
  { code: '45378', description: 'Diagnostic Colonoscopy', avgCost: 385.00, paMarketplaceAvg: 1350.00, range: [950, 2800] },
  { code: '93000', description: 'Electrocardiogram (EKG)', avgCost: 18.50, paMarketplaceAvg: 62.00, range: [45, 120] },
  { code: '36415', description: 'Routine venipuncture', avgCost: 3.00, paMarketplaceAvg: 18.00, range: [10, 55] },
];
export const REDACTION_PATTERNS = {
  PHONE: /\b(?:\+?1[-. ]?)?\(?([2-9][0-8][0-9])\)?[-. ]?([2-9][0-9]{2})[-. ]?([0-9]{4})\b/g,
  EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  SSN: /\b\d{3}-\d{2}-\d{4}\b/g,
  MEMBER_ID: /\b(?:ID|MEMBER|CLAIM|MRN|ACCOUNT)[:\s]*([A-Z0-9-]{6,20})\b/gi,
  ADDRESS: /\b\d+\s[A-Z][a-zA-Z. ]+\s(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Circle|Cir)\b/gi,
  // Hardened Name Patterns (Common 'First Last', 'Last, First', and Initial variations)
  NAME_FIRST_LAST: /\b[A-Z][a-z]+ (?:[A-Z]\. )?[A-Z][a-z]+\b/g,
  NAME_LAST_FIRST: /\b[A-Z][A-Za-z]+, [A-Z][A-Za-z]+\b/g,
  NAME_ALL_CAPS: /\b[A-Z]{3,} [A-Z]{3,}\b/g,
};
export interface AnalysisFinding {
  code: string;
  foundDescription: string;
  benchmark: BenchmarkItem | null;
  originalLine: string;
  chargedAmount: number;
  diffPercent: number;
  isAnomaly: boolean;
  isOutOfRange: boolean;
  regulatoryAdvice?: string;
}
export interface AnalysisResult {
  redactedText: string;
  findings: AnalysisFinding[];
  totalCharged: number;
  totalBenchmark: number;
  jurisdiction: 'US' | 'PA';
  auditScore: number;
  violations: RuleViolation[];
  reportHash: string;
}
export function redactPII(text: string): string {
  let redacted = text;
  // Apply static redaction tags
  redacted = redacted.replace(REDACTION_PATTERNS.SSN, '[SSN REDACTED]');
  redacted = redacted.replace(REDACTION_PATTERNS.PHONE, '[PHONE REDACTED]');
  redacted = redacted.replace(REDACTION_PATTERNS.EMAIL, '[EMAIL REDACTED]');
  redacted = redacted.replace(REDACTION_PATTERNS.ADDRESS, '[ADDRESS REDACTED]');
  redacted = redacted.replace(REDACTION_PATTERNS.MEMBER_ID, (match) => {
    const parts = match.split(':');
    return (parts[0] || 'ID') + ': [ID REDACTED]';
  });
  // Names (Hardened Heuristics)
  redacted = redacted.replace(REDACTION_PATTERNS.NAME_LAST_FIRST, '[NAME REDACTED]');
  redacted = redacted.replace(REDACTION_PATTERNS.NAME_FIRST_LAST, '[NAME REDACTED]');
  redacted = redacted.replace(REDACTION_PATTERNS.NAME_ALL_CAPS, '[NAME REDACTED]');
  // NPI & Tax ID
  redacted = redacted.replace(/\b\d{10}\b/g, '[NPI/ID REDACTED]');
  redacted = redacted.replace(/\b\d{9}\b/g, '[TAX ID REDACTED]');
  return redacted;
}
async function generateReportHash(text: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
function extractAmount(line: string): number {
  // Look for currency patterns first: $ followed by digits, or digits with a dot followed by exactly two digits
  const currencyMatch = line.match(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2}))/);
  if (currencyMatch) return parseFloat(currencyMatch[1].replace(/,/g, ''));
  const generalAmountMatch = line.match(/\b(\d{1,3}(?:,\d{3})*(?:\.\d{2}))\b/);
  if (generalAmountMatch) return parseFloat(generalAmountMatch[1].replace(/,/g, ''));
  return 0;
}
export async function analyzeCharges(redactedText: string, jurisdiction: 'US' | 'PA' = 'US'): Promise<AnalysisResult> {
  const lines = redactedText.split('\n');
  const findings: AnalysisFinding[] = [];
  let totalCharged = 0;
  let totalBenchmark = 0;
  lines.forEach(line => {
    // Only look for potential CPT codes (5 digits)
    const codeMatch = line.match(/\b(\d{5})\b/);
    if (codeMatch) {
      const code = codeMatch[1];
      const benchmark = MEDICARE_REFERENCE.find(item => item.code === code) || null;
      const charged = extractAmount(line);
      if (charged > 0) {
        const refCost = (jurisdiction === 'PA' && benchmark?.paMarketplaceAvg)
          ? benchmark.paMarketplaceAvg
          : (benchmark?.avgCost || 0);
        const diff = refCost > 0 ? ((charged - refCost) / refCost) * 100 : 0;
        let isOutOfRange = false;
        if (benchmark?.range) {
          const highBound = jurisdiction === 'PA' ? benchmark.range[1] * 1.5 : benchmark.range[1];
          if (charged > highBound) isOutOfRange = true;
        }
        const isAnomaly = (jurisdiction === 'PA' && diff > 20) || isOutOfRange;
        findings.push({
          code,
          foundDescription: benchmark ? benchmark.description : 'Uncategorized Procedure',
          benchmark,
          originalLine: line.trim(),
          chargedAmount: charged,
          diffPercent: isFinite(diff) ? diff : 0,
          isAnomaly,
          isOutOfRange,
          regulatoryAdvice: isAnomaly ? (jurisdiction === 'PA' ? PA_PID_ADVICE : 'High variance detected.') : undefined
        });
        totalCharged += charged;
        totalBenchmark += refCost;
      }
    }
  });
  const violations = evaluateRules(findings, jurisdiction, redactedText);
  const auditScore = calculateAuditScore(findings, violations);
  const reportHash = await generateReportHash(redactedText + findings.length + jurisdiction);
  return {
    redactedText,
    findings,
    totalCharged,
    totalBenchmark,
    jurisdiction,
    auditScore,
    violations,
    reportHash
  };
}