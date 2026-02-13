import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Download, RotateCcw, ShieldCheck, CheckCircle2, FileText, Copy, Mail, 
  ShieldAlert, Trash2, Info 
} from 'lucide-react';
import { AnalysisResult } from '@/lib/privacy-engine';
import { RegulatoryInsights } from './RegulatoryInsights';
import { AnalysisCharts } from './AnalysisCharts';
import { LETTER_TEMPLATES } from './LetterTemplates';
import { jsPDF } from 'jspdf';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { HuskyLogo } from '@/components/HuskyLogo';
interface AnalysisReportProps {
  data: AnalysisResult;
  onReset: () => void;
}
export function AnalysisReport({ data, onReset }: AnalysisReportProps) {
  const [varianceFilter, setVarianceFilter] = useState([0]);
  const anomalies = useMemo(() => data.findings.filter(f => f.isAnomaly), [data.findings]);
  const letterData = useMemo(() => ({
    providerName: "Medical Provider",
    accountNumber: "HASH-" + data.reportHash.toUpperCase(),
    totalAmount: data.totalCharged,
    date: new Date().toLocaleDateString(),
    anomalies: anomalies.map(a => `CPT ${a.code}: Charged ${a.chargedAmount} vs Benchmark ${(a.benchmark?.avgCost || 0).toFixed(2)}`),
    jurisdiction: data.jurisdiction,
    reportHash: data.reportHash
  }), [data, anomalies]);
  const exportPDF = (title: string, content: string) => {
    try {
      const doc = new jsPDF();
      const margin = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let cursorY = 30;
      // Professional Branding
      doc.setFillColor(15, 118, 110); // Primary Teal
      doc.rect(0, 0, pageWidth, 25, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("CLARIFYBILL HUSKY AUDIT REPORT", margin, 15);
      doc.setFontSize(8);
      doc.text(`VERIFICATION HASH: ${data.reportHash}`, pageWidth - margin - 50, 15);
      // Body Content
      doc.setTextColor(40, 40, 40);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const splitText = doc.splitTextToSize(content, pageWidth - (margin * 2));
      splitText.forEach((line: string) => {
        if (cursorY > pageHeight - margin) {
          doc.addPage();
          cursorY = margin;
        }
        doc.text(line, margin, cursorY);
        cursorY += 6;
      });
      // Professional Footer
      const totalPages = doc.internal.pages.length - 1;
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setDrawColor(200);
        doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Husky Privacy Engine • Verified Audit ${data.reportHash} • Page ${i} of ${totalPages}`, margin, pageHeight - 10);
      }
      doc.save(`${title.replace(/\s+/g, '_')}_${data.reportHash}.pdf`);
      toast.success('Husky PDF Generated');
    } catch (e) {
      console.error('PDF Export Error:', e);
      toast.error('Failed to export PDF');
    }
  };
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-card p-6 rounded-2xl border shadow-sm">
        <div className="flex items-center gap-6">
          <div className={cn(
            "w-20 h-20 rounded-full border-4 flex items-center justify-center font-black text-2xl shrink-0",
            data.auditScore >= 80 ? "text-emerald-500 border-emerald-500" : data.auditScore >= 50 ? "text-amber-500 border-amber-500" : "text-destructive border-destructive"
          )}>
            {data.auditScore}
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
              <HuskyLogo size={24} className="text-primary" />
              Husky Audit Dashboard
              <Badge variant="outline" className="font-mono text-[10px] opacity-60">{data.reportHash}</Badge>
            </h2>
            <p className="text-sm text-muted-foreground">
              {data.findings.length} line items verified against 2024-25 benchmarks.
            </p>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button variant="outline" onClick={onReset} className="flex-1 md:flex-none">
            <RotateCcw className="w-4 h-4 mr-2" /> New Audit
          </Button>
          <Button onClick={() => exportPDF("Husky_Audit_Report", data.redactedText)} className="flex-1 md:flex-none bg-primary text-primary-foreground">
            <Download className="w-4 h-4 mr-2" /> Download Redacted
          </Button>
        </div>
      </div>
      <Tabs defaultValue="visuals" className="w-full">
        <div className="flex justify-center mb-8">
          <TabsList className="grid w-full grid-cols-3 max-w-md h-10">
            <TabsTrigger value="visuals">Analytics</TabsTrigger>
            <TabsTrigger value="details">Line Items</TabsTrigger>
            <TabsTrigger value="advocacy" className="gap-2">
               <ShieldCheck className="w-3 h-3 text-primary" /> Advocacy
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="visuals" className="space-y-8 focus-visible:outline-none">
          <AnalysisCharts data={data} />
          {data.jurisdiction === 'PA' && <RegulatoryInsights anomalies={anomalies} />}
        </TabsContent>
        <TabsContent value="details" className="space-y-6 focus-visible:outline-none">
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-dashed">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg"><Info className="w-4 h-4 text-primary" /></div>
              <p className="text-sm text-muted-foreground">Filter by variance to focus on overcharges.</p>
            </div>
            <div className="flex items-center gap-4 min-w-[200px]">
              <span className="text-xs font-bold text-primary">{varianceFilter[0]}%</span>
              <Slider value={varianceFilter} onValueChange={setVarianceFilter} max={100} step={5} />
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-4">
              {data.findings.filter(f => f.diffPercent >= varianceFilter[0]).length > 0 ? (
                data.findings.filter(f => f.diffPercent >= varianceFilter[0]).map((item, idx) => (
                  <Card key={idx} className={cn("transition-all", item.isAnomaly ? "border-amber-200 bg-amber-50/10 shadow-md" : "")}>
                    <CardContent className="pt-6">
                      <div className="flex justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="font-mono">CPT {item.code}</Badge>
                            {item.isAnomaly && <Badge className="bg-amber-500 text-white">Anomaly</Badge>}
                          </div>
                          <h4 className="font-bold text-foreground mt-1">{item.foundDescription}</h4>
                          <p className="text-xs text-muted-foreground italic truncate max-w-xs">{item.originalLine}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-black text-foreground">${item.chargedAmount.toFixed(2)}</p>
                          <p className={cn("text-xs font-bold", item.diffPercent > 20 ? "text-destructive" : "text-emerald-600")}>
                            {item.diffPercent.toFixed(0)}% Variance
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="py-20 text-center border rounded-2xl border-dashed">
                   <p className="text-muted-foreground">Adjust slider to see more items.</p>
                </div>
              )}
            </div>
            <div className="space-y-4">
              <Card className="border-primary/10">
                <CardHeader><CardTitle className="text-sm">Husky Score Breakdown</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {data.violations.length > 0 ? (
                    data.violations.map((v, i) => (
                      <div key={i} className="text-xs p-3 border rounded-lg bg-muted/30">
                        <p className="font-bold text-primary flex items-center gap-2">
                          <ShieldAlert className="w-3 h-3" /> {v.description}
                        </p>
                        <p className="text-muted-foreground mt-1">{v.remediation}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 flex flex-col items-center gap-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                      <p className="text-xs text-muted-foreground font-bold">Audit Passed Successfully</p>
                      <p className="text-[10px] text-muted-foreground">No significant billing rules violated.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card className="bg-destructive/5 border-destructive/20">
                <CardContent className="pt-6">
                  <Button variant="destructive" className="w-full gap-2" onClick={onReset}>
                    <Trash2 className="w-4 h-4" /> Wipe Session Data
                  </Button>
                  <p className="text-[10px] text-center text-destructive/70 mt-3 font-medium">
                    This will clear the current analysis and the redacted text buffer permanently.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="advocacy" className="space-y-6 focus-visible:outline-none">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <FileText className="w-5 h-5 text-primary" /> Transparency Request
                </CardTitle>
                <CardDescription>Cite Act 102 or CMS guidelines to request a detailed statement.</CardDescription>
              </CardHeader>
              <CardContent>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full bg-white dark:bg-slate-950">Review Template</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
                    <DialogHeader><DialogTitle>Itemized Statement Request</DialogTitle></DialogHeader>
                    <div className="flex-1 overflow-y-auto mt-4">
                      <pre className="bg-muted p-6 rounded-xl text-[13px] whitespace-pre-wrap font-sans leading-relaxed text-foreground border shadow-inner">
                        {LETTER_TEMPLATES.itemizedRequest(letterData)}
                      </pre>
                    </div>
                    <div className="flex gap-2 mt-6">
                      <Button variant="secondary" onClick={() => copyToClipboard(LETTER_TEMPLATES.itemizedRequest(letterData))} className="flex-1">
                        <Copy className="w-4 h-4 mr-2"/> Copy Text
                      </Button>
                      <Button variant="default" onClick={() => exportPDF("Request_Letter", LETTER_TEMPLATES.itemizedRequest(letterData))} className="flex-1 bg-primary text-white">
                        <Download className="w-4 h-4 mr-2"/> Save PDF
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
            <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <Mail className="w-5 h-5 text-amber-600" /> Fair Price Appeal
                </CardTitle>
                <CardDescription>Formally contest charges that exceed the Husky verified benchmarks.</CardDescription>
              </CardHeader>
              <CardContent>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full bg-white dark:bg-slate-950">Review Template</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
                    <DialogHeader><DialogTitle>Cost-Basis Appeal Letter</DialogTitle></DialogHeader>
                    <div className="flex-1 overflow-y-auto mt-4">
                      <pre className="bg-muted p-6 rounded-xl text-[13px] whitespace-pre-wrap font-sans leading-relaxed text-foreground border shadow-inner">
                        {LETTER_TEMPLATES.fairPriceAppeal(letterData)}
                      </pre>
                    </div>
                    <div className="flex gap-2 mt-6">
                      <Button variant="secondary" onClick={() => copyToClipboard(LETTER_TEMPLATES.fairPriceAppeal(letterData))} className="flex-1">
                        <Copy className="w-4 h-4 mr-2"/> Copy Text
                      </Button>
                      <Button variant="default" onClick={() => exportPDF("Appeal_Letter", LETTER_TEMPLATES.fairPriceAppeal(letterData))} className="flex-1 bg-amber-600 hover:bg-amber-700 text-white border-0">
                        <Download className="w-4 h-4 mr-2"/> Save PDF
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}