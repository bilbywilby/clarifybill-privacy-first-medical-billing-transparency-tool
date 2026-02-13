import { AnalysisFinding } from './privacy-engine';
export type RuleSeverity = 'low' | 'medium' | 'high';
export interface AuditRule {
  id: string;
  description: string;
  category: 'variance' | 'unbundling' | 'duplicate' | 'coding' | 'regulatory';
  severity: RuleSeverity;
  remediation: string;
  condition: (finding: AnalysisFinding, allFindings: AnalysisFinding[], fullText: string) => boolean;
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
    description: 'High Variance vs Benchmark',
    category: 'variance',
    severity: 'high',
    remediation: 'Request a cost breakdown and compare with CMS or PA PID marketplace averages.',
    condition: (f) => f.diffPercent > 30 || f.isOutOfRange,
  },
  {
    id: 'RULE_002',
    description: 'Potential Unbundling',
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
    remediation: 'Check if the same procedure was accidentally entered twice.',
    condition: (f, all) => all.filter(a => a.code === f.code).length > 1,
  },
  {
    id: 'RULE_006',
    description: 'Routine Venipuncture Overcharge',
    category: 'variance',
    severity: 'low',
    remediation: 'Blood draw fees should be nominal ($10-25). Ask for waiver.',
    condition: (f) => f.code === '36415' && f.chargedAmount > 50,
  }
];
export const PA_RULES: AuditRule[] = [
  {
    id: 'PA_ACT_102_ER',
    description: 'Act 102 Emergency Itemization Warning',
    category: 'regulatory',
    severity: 'high',
    remediation: 'Cite PA Act 102 Section 3. You are entitled to a detailed itemized bill for all facility charges.',
    condition: (f, all, text) => (f.code.startsWith('9928') && !text.includes('ITEMIZED')),
  },
  {
    id: 'PA_UPCODING',
    description: 'Level 5 Upcoding Risk',
    category: 'coding',
    severity: 'medium',
    remediation: 'Request clinical documentation justifying "high complexity" decision making for 99215/99285.',
    condition: (f) => (f.code === '99215' || f.code === '99285') && f.chargedAmount > 1500,
  },
  {
    id: 'NO_SURPRISES_ACT',
    description: 'No Surprises Act / GFE Violation',
    category: 'regulatory',
    severity: 'high',
    remediation: 'If you are self-pay/uninsured, lack of a Good Faith Estimate (GFE) for bills >$400 is a federal violation.',
    condition: (_, all) => {
      const total = all.reduce((sum, f) => sum + f.chargedAmount, 0);
      return total > 400; // Simplified GFE trigger
    }
  }
];
export function evaluateRules(findings: AnalysisFinding[], jurisdiction: 'US' | 'PA', fullText: string): RuleViolation[] {
  const violations: RuleViolation[] = [];
  const activeRules = jurisdiction === 'PA' ? [...CLARIFY_RULES_DB, ...PA_RULES] : CLARIFY_RULES_DB;
  findings.forEach(finding => {
    activeRules.forEach(rule => {
      if (rule.condition(finding, findings, fullText)) {
        // Prevent duplicate violations for the same rule if it's a global check
        if (rule.category === 'regulatory' && violations.some(v => v.ruleId === rule.id)) return;
        violations.push({
          ruleId: rule.id,
          description: rule.description,
          severity: rule.severity,
          remediation: rule.remediation,
          evidence: `Triggered by ${finding.code} (${finding.foundDescription}).`,
          confidence: finding.benchmark ? 0.95 : 0.75,
        });
      }
    });
  });
  // Global rule: Missing itemization
  if (findings.length < 2 && fullText.length > 200) {
    violations.push({
      ruleId: 'ITEM_MISSING',
      description: 'Lack of Line-Item Detail',
      severity: 'medium',
      remediation: 'This document appears to be a summary. Request an itemized statement with CPT codes.',
      evidence: 'High text density but low medical code detection.',
      confidence: 0.85
    });
  }
  return violations;
}
export function calculateAuditScore(findings: AnalysisFinding[], violations: RuleViolation[]): number {
  if (findings.length === 0) return 100;
  const baseScore = 100;
  // Unique violations only for scoring
  const uniqueRuleIds = new Set(violations.map(v => v.ruleId));
  let deduction = 0;
  uniqueRuleIds.forEach(id => {
    const v = violations.find(x => x.ruleId === id);
    if (v?.severity === 'high') deduction += 15;
    if (v?.severity === 'medium') deduction += 5;
    if (v?.severity === 'low') deduction += 2;
  });
  return Math.max(0, Math.min(100, baseScore - deduction));
}