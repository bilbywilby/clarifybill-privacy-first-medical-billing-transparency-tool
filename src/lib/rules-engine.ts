import { AnalysisFinding } from './privacy-engine';
export type RuleSeverity = 'low' | 'medium' | 'high';
export interface AuditRule {
  id: string;
  description: string;
  category: 'variance' | 'unbundling' | 'duplicate' | 'coding';
  severity: RuleSeverity;
  remediation: string;
  condition: (finding: AnalysisFinding, allFindings: AnalysisFinding[]) => boolean;
}
export interface RuleViolation {
  ruleId: string;
  description: string;
  severity: RuleSeverity;
  remediation: string;
  evidence: string;
  confidence: number;
}
export const CLARIFY_RULES_DB: AuditRule[] = [
  {
    id: 'RULE_001',
    description: 'High Variance (>30%) vs Benchmark',
    category: 'variance',
    severity: 'high',
    remediation: 'Request a cost breakdown and compare with CMS or PA PID marketplace averages.',
    condition: (f) => f.diffPercent > 30,
  },
  {
    id: 'RULE_002',
    description: 'Potential Unbundling (Basic Metabolic Panel + Individual Tests)',
    category: 'unbundling',
    severity: 'medium',
    remediation: 'Provider may be billing individual components of a panel separately. Verify with billing office.',
    condition: (f, all) => 
      f.code === '80048' && all.some(a => ['82310', '82374', '82435'].includes(a.code)),
  },
  {
    id: 'RULE_003',
    description: 'Duplicate Service Detection',
    category: 'duplicate',
    severity: 'high',
    remediation: 'Check if the same procedure was accidentally entered twice for the same date.',
    condition: (f, all) => all.filter(a => a.code === f.code).length > 1,
  },
  {
    id: 'RULE_004',
    description: 'Out-of-Range Evaluation/Management (Level 5)',
    category: 'coding',
    severity: 'medium',
    remediation: 'Level 5 visits (99215/99205) require high-complexity decision making. Verify clinical necessity.',
    condition: (f) => ['99215', '99205'].includes(f.code),
  },
  {
    id: 'RULE_005',
    description: 'Upcoded Emergency Visit',
    category: 'coding',
    severity: 'medium',
    remediation: 'ER visits often defaulted to high severity. Request chart notes to justify 99285 usage.',
    condition: (f) => f.code === '99285' && f.chargedAmount > 1500,
  },
  {
    id: 'RULE_006',
    description: 'Routine Venipuncture Overcharge',
    category: 'variance',
    severity: 'low',
    remediation: 'Blood draw fees should be nominal. Ask for waiver if part of a larger lab panel.',
    condition: (f) => f.code === '36415' && f.chargedAmount > 50,
  }
];
export function evaluateRules(findings: AnalysisFinding[]): RuleViolation[] {
  const violations: RuleViolation[] = [];
  findings.forEach(finding => {
    CLARIFY_RULES_DB.forEach(rule => {
      if (rule.condition(finding, findings)) {
        violations.push({
          ruleId: rule.id,
          description: rule.description,
          severity: rule.severity,
          remediation: rule.remediation,
          evidence: `Finding CPT ${finding.code} triggered ${rule.category} check.`,
          confidence: finding.benchmark ? 0.95 : 0.75,
        });
      }
    });
  });
  return violations;
}
export function calculateAuditScore(findings: AnalysisFinding[], violations: RuleViolation[]): number {
  if (findings.length === 0) return 100;
  const baseScore = 100;
  const highSeverityCount = violations.filter(v => v.severity === 'high').length;
  const medSeverityCount = violations.filter(v => v.severity === 'medium').length;
  // Deduct 15 for high, 5 for medium
  const score = baseScore - (highSeverityCount * 15) - (medSeverityCount * 5);
  return Math.max(0, Math.min(100, score));
}