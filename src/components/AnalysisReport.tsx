import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Download, RotateCcw, ShieldCheck, TrendingUp, AlertTriangle, Info, PiggyBank } from 'lucide-react';
import { AnalysisResult, ACT_102_CONTEXT } from '@/lib/privacy-engine';
import { jsPDF } from 'jspdf';
import { cn } from '@/lib/utils';
interface AnalysisReportProps {
  data: AnalysisResult;
  onReset: () => void;
}
export function AnalysisReport({ data, onReset }: AnalysisReportProps) {
  const [showAct102, setShowAct102] = useState(false);
  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("ClarifyBill - Analysis Report", 20, 20);
      doc.setFontSize(10);
      doc.text("Strictly Confidential - Redacted Educational Copy", 20, 30);
      if (showAct102) {
        doc.setFontSize(9);
        doc.setTextColor(100);
        const splitText = doc.splitTextToSize(`Note: ${ACT_102_CONTEXT}`, 170);
        doc.text(splitText, 20, 40);
      }
      doc.setTextColor(0);
      doc.setFontSize(14);
      doc.text("Identified Charges & Benchmarks", 20, 60);
      let y = 70;
      data.findings.forEach((finding, i) => {
        if (y > 260) { doc.addPage(); y = 20; }
        doc.setFontSize(10);
        doc.text(`${i + 1}. Code: ${finding.code} - ${finding.foundDescription}`, 25, y);
        y += 7;
        doc.text(`   Charged: $${finding.chargedAmount.toFixed(2)} | Benchmark: $${(finding.benchmark?.avgCost ?? 0).toFixed(2)}`, 25, y);
        y += 12;
      });
      doc.save("ClarifyBill_Analysis.pdf");
    } catch (err) {
      console.error("PDF Export Error:", err);
    }
  };
  const savings = data.totalCharged - data.totalBenchmark;
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-3">
            Analysis Dashboard <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">Secure</Badge>
          </h2>
          <p className="text-muted-foreground">Local device-only analysis complete.</p>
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
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <PiggyBank className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Estimated Benchmark Variance</p>
              <h3 className={cn("text-2xl font-bold", savings > 0 ? "text-amber-600" : "text-emerald-600")}>
                {savings > 0 ? `+$${savings.toFixed(2)}` : `-$${Math.abs(savings).toFixed(2)}`}
              </h3>
            </div>
          </div>
          <div className="flex items-center space-x-2 bg-white p-3 rounded-lg border shadow-sm">
            <Switch id="act102" checked={showAct102} onCheckedChange={setShowAct102} />
            <Label htmlFor="act102" className="text-sm cursor-pointer">Show Act 102 Annotations (PA)</Label>
          </div>
        </CardContent>
      </Card>
      {showAct102 && (
        <div className="p-4 bg-secondary/30 rounded-lg border border-secondary flex gap-3 text-sm text-secondary-foreground animate-slide-up">
          <Info className="w-5 h-5 shrink-0" />
          <p>{ACT_102_CONTEXT}</p>
        </div>
      )}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-xl">Identified Procedures</CardTitle>
            <CardDescription>Found {data.findings.length} codes in document.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.findings.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground flex flex-col items-center gap-2">
                <AlertTriangle className="w-8 h-8 opacity-20" />
                No procedure codes identified.
              </div>
            ) : (
              data.findings.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl border bg-card hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant="outline" className="font-mono text-primary border-primary/30">
                      CPT {item.code}
                    </Badge>
                    <div className="text-right">
                      <div className="text-sm font-bold">${item.chargedAmount.toFixed(2)} <span className="text-[10px] text-muted-foreground font-normal">Charged</span></div>
                      {item.benchmark && (
                        <div className={cn(
                          "text-xs flex items-center justify-end gap-1 font-medium",
                          item.diffPercent > 30 ? "text-destructive" : "text-emerald-600"
                        )}>
                          <TrendingUp className="w-3 h-3" />
                          {item.diffPercent > 0 ? `+${item.diffPercent.toFixed(0)}%` : `${item.diffPercent.toFixed(0)}%`} vs Benchmark
                        </div>
                      )}
                    </div>
                  </div>
                  <h4 className="font-semibold">{item.foundDescription}</h4>
                  <p className="text-[10px] text-muted-foreground mt-2 italic line-clamp-1">Line: "{item.originalLine}"</p>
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
              <span>Regex PII scrub active</span>
            </div>
            <Separator />
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Redacted Preview</p>
              <div className="bg-muted p-3 rounded-lg text-[10px] font-mono leading-relaxed max-h-[150px] overflow-y-auto">
                {data.redactedText.substring(0, 300)}...
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground leading-tight">
              Medicare Physician Fee Schedule (MPFS) data is used for estimation. Charges vary by region.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}