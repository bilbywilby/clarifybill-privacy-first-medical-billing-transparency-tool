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
}
export const MEDICARE_REFERENCE: BenchmarkItem[] = [
  { code: '99213', description: 'Office outpatient visit, 20-29 min', avgCost: 92.00, paMarketplaceAvg: 115.00 },
  { code: '99214', description: 'Office outpatient visit, 30-39 min', avgCost: 128.00, paMarketplaceAvg: 160.00 },
  { code: '99215', description: 'Office outpatient visit, 40-54 min', avgCost: 182.00, paMarketplaceAvg: 225.00 },
  { code: '99203', description: 'Office new patient visit, 30-44 min', avgCost: 115.00, paMarketplaceAvg: 145.00 },
  { code: '99283', description: 'Emergency dept visit, moderate severity', avgCost: 75.50, paMarketplaceAvg: 340.00 },
  { code: '99284', description: 'Emergency dept visit, high severity', avgCost: 125.00, paMarketplaceAvg: 580.00 },
  { code: '99285', description: 'Emergency dept visit, critically ill', avgCost: 220.00, paMarketplaceAvg: 950.00 },
  { code: '80048', description: 'Basic metabolic panel', avgCost: 11.50, paMarketplaceAvg: 45.00 },
  { code: '80053', description: 'Comprehensive metabolic panel', avgCost: 14.50, paMarketplaceAvg: 62.00 },
  { code: '85025', description: 'Complete blood count (CBC)', avgCost: 10.75, paMarketplaceAvg: 38.00 },
  { code: '71045', description: 'X-ray exam chest, 1 view', avgCost: 25.00, paMarketplaceAvg: 95.00 },
  { code: '70450', description: 'CT Head/Brain without contrast', avgCost: 165.00, paMarketplaceAvg: 480.00 },
  { code: '74177', description: 'CT Abdomen & Pelvis with contrast', avgCost: 285.00, paMarketplaceAvg: 890.00 },
  { code: '72141', description: 'MRI Lumbar Spine without contrast', avgCost: 245.00, paMarketplaceAvg: 720.00 },
  { code: '45378', description: 'Diagnostic Colonoscopy', avgCost: 380.00, paMarketplaceAvg: 1250.00 },
  { code: '93000', description: 'Electrocardiogram (EKG)', avgCost: 18.00, paMarketplaceAvg: 55.00 },
  { code: '36415', description: 'Routine venipuncture (blood draw)', avgCost: 3.00, paMarketplaceAvg: 15.00 },
];
export interface AnalysisFinding {
  code: string;
  foundDescription: string;
  benchmark: BenchmarkItem | null;
  originalLine: string;
  chargedAmount: number;
  diffPercent: number;
  isAnomaly: boolean;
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
  redacted = redacted.replace(/\b[A-Z]{4}-\d{9}\b/g, '[SERFF ID REDACTED]');
  redacted = redacted.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN REDACTED]');
  redacted = redacted.replace(/\b(?:\d[ -]*?){13,16}\b/g, '[CARD REDACTED]');
  redacted = redacted.replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, '[DATE REDACTED]');
  redacted = redacted.replace(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g, '[NAME REDACTED]');
  redacted = redacted.replace(/\b\d+\s[A-Z][a-zA-Z]+\s(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr)\b/gi, '[ADDRESS REDACTED]');
  redacted = redacted.replace(/(Patient|Member|MRN|Claim)\s*ID:\s*[\w-]+/gi, '[ID REDACTED]');
  redacted = redacted.replace(/\b\d{10}\b/g, '[NPI REDACTED]');
  redacted = redacted.replace(/\b\d{9}\b/g, '[TAX ID REDACTED]'); // Add TIN
  redacted = redacted.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL REDACTED]');
  return redacted;
}
async function generateReportHash(text: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
function extractAmount(line: string): number {
  const amountMatch = line.match(/\$?\b(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\b/);
  return amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) || 0 : 0;
}
export async function analyzeCharges(redactedText: string, jurisdiction: 'US' | 'PA' = 'US'): Promise<AnalysisResult> {
  const lines = redactedText.split('\n');
  const findings: AnalysisFinding[] = [];
  let totalCharged = 0;
  let totalBenchmark = 0;
  lines.forEach(line => {
    const codeMatch = line.match(/\b([A-Z0-9]{5})\b/i);
    if (codeMatch) {
      const code = codeMatch[1].toUpperCase();
      const benchmark = MEDICARE_REFERENCE.find(item => item.code === code) || null;
      if (benchmark || /^\d{5}$/.test(code)) {
        const charged = extractAmount(line);
        const refCost = (jurisdiction === 'PA' && benchmark?.paMarketplaceAvg)
          ? benchmark.paMarketplaceAvg
          : (benchmark?.avgCost || 0);
        const diff = refCost > 0 ? ((charged - refCost) / refCost) * 100 : 0;
        const isAnomaly = jurisdiction === 'PA' && diff > 20;
        findings.push({
          code,
          foundDescription: benchmark ? benchmark.description : 'Uncategorized Procedure',
          benchmark,
          originalLine: line.trim(),
          chargedAmount: charged,
          diffPercent: isFinite(diff) ? diff : 0,
          isAnomaly,
          regulatoryAdvice: isAnomaly ? PA_PID_ADVICE : undefined
        });
        totalCharged += charged;
        totalBenchmark += refCost;
      }
    }
  });
  const violations = evaluateRules(findings);
  const auditScore = calculateAuditScore(findings, violations);
  const reportHash = await generateReportHash(redactedText + findings.length);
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