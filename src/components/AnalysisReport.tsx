import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, RotateCcw, ShieldCheck, TrendingUp, AlertTriangle } from 'lucide-react';
import { AnalysisResult } from '@/lib/privacy-engine';
import { jsPDF } from 'jspdf';
interface AnalysisReportProps {
  data: AnalysisResult;
  onReset: () => void;
}
export function AnalysisReport({ data, onReset }: AnalysisReportProps) {
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("ClarifyBill - Analysis Report", 20, 20);
    doc.setFontSize(10);
    doc.text("Strictly Confidential - Redacted Educational Copy", 20, 30);
    doc.setFontSize(14);
    doc.text("Identified Charges & Benchmarks", 20, 50);
    let y = 60;
    data.findings.forEach((finding, i) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFontSize(10);
      doc.text(`${i + 1}. Code: ${finding.code} - ${finding.foundDescription}`, 25, y);
      y += 7;
      if (finding.benchmark) {
        doc.text(`   Estimated Medicare Benchmark: $${finding.benchmark.avgCost.toFixed(2)}`, 25, y);
        y += 7;
      }
      y += 5;
    });
    doc.save("ClarifyBill_Analysis.pdf");
  };
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-3">
            Analysis Dashboard <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">Secure</Badge>
          </h2>
          <p className="text-muted-foreground">Detailed breakdown of identified codes and benchmarks.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onReset} className="gap-2">
            <RotateCcw className="w-4 h-4" /> Reset
          </Button>
          <Button onClick={exportPDF} className="gap-2 bg-primary">
            <Download className="w-4 h-4" /> Export PDF
          </Button>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-xl">Identified Procedures</CardTitle>
            <CardDescription>We found {data.findings.length} codes in your document.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.findings.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground flex flex-col items-center gap-2">
                <AlertTriangle className="w-8 h-8 opacity-20" />
                No specific procedure codes were identified.
              </div>
            ) : (
              data.findings.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl border bg-card hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant="outline" className="font-mono text-primary border-primary/30">
                      CPT {item.code}
                    </Badge>
                    {item.benchmark && (
                      <span className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" /> Benchmark: ${item.benchmark.avgCost.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <h4 className="font-semibold text-lg">{item.foundDescription}</h4>
                  <p className="text-xs text-muted-foreground mt-2 italic">Matched from line: "{item.originalLine}"</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-lg">Privacy Check</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>Regex-based PII scrub complete</span>
            </div>
            <Separator />
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Redacted Preview</p>
              <div className="bg-muted p-3 rounded-lg text-[10px] font-mono leading-relaxed max-h-[200px] overflow-y-auto">
                {data.redactedText.substring(0, 500)}...
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground leading-tight mt-4">
              NOTE: Medicare Physician Fee Schedule (MPFS) data is used for estimation. Actual hospital charges vary by region and contract.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}