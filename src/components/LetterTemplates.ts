export interface LetterData {
  providerName: string;
  accountNumber: string;
  totalAmount: number;
  date: string;
  anomalies: string[];
  jurisdiction: string;
  reportHash: string;
}
export const LETTER_TEMPLATES = {
  itemizedRequest: (data: LetterData) => `
Date: ${data.date}
To: Billing Department, ${data.providerName || '[Provider Name]'}
Account Number: ${data.accountNumber || '[Account Number]'}
RE: REQUEST FOR ITEMIZED BILLING STATEMENT (PA ACT 102 COMPLIANCE)
To Whom It May Concern,
I am writing to formally request a complete, itemized billing statement for the medical services rendered on or about ${data.date}.
Pursuant to Pennsylvania Act 102 (Medical Billing Transparency), patients are entitled to receive a detailed breakdown of all charges. The summary statement currently in my possession for the amount of $${data.totalAmount.toFixed(2)} does not provide sufficient detail regarding specific procedure codes (CPT/HCPCS) and individual service costs.
Please provide a statement that includes:
1. Date of service for each line item.
2. Standard CPT/HCPCS codes for all procedures and supplies.
3. The individual price charged for each code.
I look forward to receiving this within 30 days.
Sincerely,
[Your Name]
(Verified via ClarifyBill Audit: ${data.reportHash})
  `.trim(),
  fairPriceAppeal: (data: LetterData) => `
Date: ${data.date}
To: Billing Department / Patient Advocate, ${data.providerName || '[Provider Name]'}
Account Number: ${data.accountNumber || '[Account Number]'}
RE: INFORMAL APPEAL OF CHARGES - PRICE VARIANCE NOTICE
Dear Billing Representative,
I have recently reviewed my billing statement (Total: $${data.totalAmount.toFixed(2)}) and have identified several charges that appear to significantly exceed local marketplace averages.
My internal audit (Ref: ${data.reportHash}) identified the following discrepancies:
${data.anomalies.map(a => `- ${a}`).join('\n')}
I am requesting a review of these specific line items. If these charges are not adjusted to align with ${data.jurisdiction === 'PA' ? 'Pennsylvania Insurance Department (PID)' : 'Medicare/CMS'} benchmarks, I would appreciate a written explanation of the cost-basis used for these determinations.
I value the care provided by your facility and wish to resolve this balance fairly. I am willing to pay a prompt-pay settlement based on fair marketplace rates.
Sincerely,
[Your Name]
  `.trim()
};