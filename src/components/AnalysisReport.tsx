import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, RotateCcw, ShieldCheck, TrendingUp, AlertTriangle, Info, PiggyBank, Gavel, FileText } from 'lucide-react';
import { AnalysisResult, ACT_102_CONTEXT } from '@/lib/privacy-engine';
import { RegulatoryInsights } from './RegulatoryInsights';
import { jsPDF } from 'jspdf';
import { cn } from '@/lib/utils';
interface AnalysisReportProps {
  data: AnalysisResult;
  onReset: () => void;
}
export function AnalysisReport({ data, onReset }: AnalysisReportProps) {
  const anomalies = useMemo(() => data.findings.filter(f => f.isAnomaly), [data.findings]);
  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("ClarifyBill - Analysis Report", 20, 20);
      doc.setFontSize(10);
      doc.text(`Strictly Confidential - ${data.jurisdiction === 'PA' ? 'PA Regulatory' : 'Educational'} Copy`, 20, 30);
      doc.setFontSize(9);
      doc.setTextColor(100);
      const disclaimer = `Note: ${ACT_102_CONTEXT}. Generated on ${new Date().toLocaleDateString()}.`;
      const splitText = doc.splitTextToSize(disclaimer, 170);
      doc.text(splitText, 20, 40);
      doc.setTextColor(0);
      doc.setFontSize(14);
      doc.text("Identified Charges & Benchmarks", 20, 60);
      let y = 70;
      data.findings.forEach((finding, i) => {
        if (y > 260) { doc.addPage(); y = 20; }
        doc.setFontSize(10);
        const refType = data.jurisdiction === 'PA' ? 'PA Pennie' : 'Medicare';
        doc.text(`${i + 1}. Code: ${finding.code} - ${finding.foundDescription}`, 25, y);
        y += 6;
        doc.text(`   Charged: $${finding.chargedAmount.toFixed(2)} | ${refType}: $${(data.jurisdiction === 'PA' ? finding.benchmark?.paMarketplaceAvg : finding.benchmark?.avgCost || 0)?.toFixed(2)}`, 25, y);
        if (finding.isAnomaly) {
          y += 5;
          doc.setTextColor(200, 0, 0);
          doc.text(`   [ANOMALY] Discuss with PID - Charge exceeds PA average by ${finding.diffPercent.toFixed(0)}%`, 25, y);
          doc.setTextColor(0);
        }
        y += 10;
      });
      doc.save(`ClarifyBill_${data.jurisdiction}_Analysis.pdf`);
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
            Analysis Dashboard 
            <Badge variant="secondary" className={cn(data.jurisdiction === 'PA' ? "bg-teal-100 text-teal-800" : "bg-blue-100 text-blue-800")}>
              {data.jurisdiction === 'PA' ? 'PA Regulatory Mode' : 'Standard Mode'}
            </Badge>
          </h2>
          <p className="text-muted-foreground">Localized cost transparency report.</p>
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
      {data.jurisdiction === 'PA' && <RegulatoryInsights anomalies={anomalies} />}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <PiggyBank className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Variance vs {data.jurisdiction === 'PA' ? 'PA Pennie' : 'Medicare'} Avg</p>
              <h3 className={cn("text-2xl font-bold", savings > 0 ? "text-amber-600" : "text-emerald-600")}>
                {savings > 0 ? `+${savings.toFixed(2)}` : `-${Math.abs(savings).toFixed(2)}`}
              </h3>
            </div>
          </div>
          <div className="p-3 bg-white dark:bg-slate-900 border rounded-lg flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Zero-persistence active. No data saved.
          </div>
        </CardContent>
      </Card>
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <FileText className="w-5 h-5" /> Detailed Line Items
            </CardTitle>
            <CardDescription>Mapped using localized billing ontologies.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.findings.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">No codes identified.</div>
            ) : (
              data.findings.map((item, idx) => (
                <div key={idx} className={cn(
                  "p-4 rounded-xl border transition-all",
                  item.isAnomaly ? "border-amber-200 bg-amber-50/20 shadow-sm" : "bg-card"
                )}>
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant="outline" className="font-mono text-primary border-primary/30">
                      CPT {item.code}
                    </Badge>
                    <div className="text-right">
                      <div className="text-sm font-bold">${item.chargedAmount.toFixed(2)}</div>
                      <div className={cn(
                        "text-[10px] font-medium flex items-center justify-end gap-1",
                        item.diffPercent > 20 ? "text-destructive" : "text-emerald-600"
                      )}>
                        <TrendingUp className="w-3 h-3" />
                        {item.diffPercent.toFixed(0)}% vs {data.jurisdiction === 'PA' ? 'PA Avg' : 'US Avg'}
                      </div>
                    </div>
                  </div>
                  <h4 className="font-semibold text-sm">{item.foundDescription}</h4>
                  {item.isAnomaly && (
                    <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-amber-700 bg-amber-100/50 w-fit px-2 py-0.5 rounded uppercase">
                      <Gavel className="w-3 h-3" /> Discuss with PID
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Sanitization Engine</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[10px] text-muted-foreground mb-3 font-mono">ENCRYPTED_PREVIEW_REDACTED</p>
              <div className="bg-muted p-2 rounded text-[10px] font-mono break-words line-clamp-6 opacity-60">
                [TEXT FULLY REDACTED - PRIVACY COMPLIANT]...
              </div>
            </CardContent>
          </Card>
          <Card className="bg-secondary/20">
            <CardContent className="pt-6 space-y-2">
              <p className="text-xs font-bold flex items-center gap-1">
                <Info className="w-3 h-3" /> Regulatory Notice
              </p>
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                PA marketplace data is refreshed quarterly from PID public data sets. Medicare data uses the most recent MPFS RVU files.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}