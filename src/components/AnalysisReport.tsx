import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Download, RotateCcw, ShieldCheck, CheckCircle2, FileText, Copy, Mail } from 'lucide-react';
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
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("ClarifyBill Husky Audit Report", 20, 20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const splitText = doc.splitTextToSize(content, 170);
      doc.text(splitText, 20, 40);
      doc.setDrawColor(200);
      doc.line(20, 280, 190, 280);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Husky Audit Verification: ${data.reportHash} | Client-Side Verification`, 20, 285);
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
              {data.findings.length} findings verified by the Husky Privacy Engine.
            </p>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button variant="outline" onClick={onReset} className="flex-1 md:flex-none">
            <RotateCcw className="w-4 h-4 mr-2" /> Start Over
          </Button>
          <Button onClick={() => exportPDF("Husky_Audit", data.redactedText)} className="flex-1 md:flex-none bg-primary text-primary-foreground">
            <Download className="w-4 h-4 mr-2" /> Export Audit
          </Button>
        </div>
      </div>
      <Tabs defaultValue="visuals" className="w-full">
        <div className="flex justify-center mb-8">
          <TabsList className="grid w-full grid-cols-3 max-w-md h-10">
            <TabsTrigger value="visuals">Analytics</TabsTrigger>
            <TabsTrigger value="details">Line Items</TabsTrigger>
            <TabsTrigger value="advocacy" className="gap-2">
               <ShieldCheck className="w-3 h-3 text-primary" /> Toolbox
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="visuals" className="space-y-8 focus-visible:outline-none">
          <AnalysisCharts data={data} />
          {data.jurisdiction === 'PA' && <RegulatoryInsights anomalies={anomalies} />}
        </TabsContent>
        <TabsContent value="details" className="space-y-6 focus-visible:outline-none">
          <Card className="border-muted-foreground/10 bg-muted/5">
            <CardContent className="pt-6">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="w-full max-w-sm space-y-4">
                  <div className="flex justify-between text-xs font-bold uppercase text-muted-foreground">
                    <span>Variance Sensitivity</span>
                    <span className="text-primary">{varianceFilter[0]}%</span>
                  </div>
                  <Slider value={varianceFilter} onValueChange={setVarianceFilter} max={100} step={5} />
                </div>
                <div className="flex gap-8 border-l pl-8 h-10 items-center">
                  <div className="text-center">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Violations</p>
                    <p className="text-xl font-black text-destructive">{data.violations.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-4">
              {data.findings.filter(f => f.diffPercent >= varianceFilter[0]).map((item, idx) => (
                <Card key={idx} className={item.isAnomaly ? "border-amber-200 bg-amber-50/10" : ""}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between gap-4">
                      <div className="space-y-1">
                        <Badge variant="secondary" className="font-mono">CPT {item.code}</Badge>
                        <h4 className="font-bold text-foreground">{item.foundDescription}</h4>
                        <p className="text-xs text-muted-foreground italic truncate max-w-xs">{item.originalLine}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-black text-foreground">${item.chargedAmount.toFixed(2)}</p>
                        <p className={cn("text-xs font-bold", item.diffPercent > 20 ? "text-destructive" : "text-emerald-600")}>
                          {item.diffPercent.toFixed(0)}% Var
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-sm">Husky Insights</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {data.violations.length > 0 ? (
                    data.violations.map((v, i) => (
                      <div key={i} className="text-xs p-3 border rounded-lg bg-muted/30">
                        <p className="font-bold text-primary">{v.description}</p>
                        <p className="text-muted-foreground mt-1">{v.remediation}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 flex flex-col items-center gap-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                      <p className="text-xs text-muted-foreground">Husky cleared this bill.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="advocacy" className="space-y-6 focus-visible:outline-none">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <FileText className="w-5 h-5 text-primary" /> Request Itemized Bill
                </CardTitle>
                <CardDescription>Official demand citing transparency laws.</CardDescription>
              </CardHeader>
              <CardContent>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">Preview Template</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>Itemized Request</DialogTitle></DialogHeader>
                    <pre className="bg-muted p-4 rounded text-xs whitespace-pre-wrap font-sans leading-relaxed text-foreground">
                      {LETTER_TEMPLATES.itemizedRequest(letterData)}
                    </pre>
                    <div className="flex gap-2 mt-4">
                      <Button variant="secondary" onClick={() => copyToClipboard(LETTER_TEMPLATES.itemizedRequest(letterData))} className="flex-1"><Copy className="w-4 h-4 mr-2"/> Copy</Button>
                      <Button variant="default" onClick={() => exportPDF("Request_Letter", LETTER_TEMPLATES.itemizedRequest(letterData))} className="flex-1 bg-primary text-white"><Download className="w-4 h-4 mr-2"/> PDF</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
            <Card className="border-amber-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <Mail className="w-5 h-5 text-amber-600" /> Appeal Fair Market Price
                </CardTitle>
                <CardDescription>Appeal high charges with Husky verified benchmarks.</CardDescription>
              </CardHeader>
              <CardContent>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">Preview Appeal</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>Cost Appeal</DialogTitle></DialogHeader>
                    <pre className="bg-muted p-4 rounded text-xs whitespace-pre-wrap font-sans leading-relaxed text-foreground">
                      {LETTER_TEMPLATES.fairPriceAppeal(letterData)}
                    </pre>
                    <div className="flex gap-2 mt-4">
                      <Button variant="secondary" onClick={() => copyToClipboard(LETTER_TEMPLATES.fairPriceAppeal(letterData))} className="flex-1"><Copy className="w-4 h-4 mr-2"/> Copy</Button>
                      <Button variant="default" onClick={() => exportPDF("Appeal_Letter", LETTER_TEMPLATES.fairPriceAppeal(letterData))} className="flex-1 bg-amber-600 text-white"><Download className="w-4 h-4 mr-2"/> PDF</Button>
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