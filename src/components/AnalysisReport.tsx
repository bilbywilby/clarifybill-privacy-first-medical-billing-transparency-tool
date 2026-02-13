import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Download, RotateCcw, ShieldCheck, TrendingUp, FileText, PiggyBank, Search, ClipboardCheck } from 'lucide-react';
import { AnalysisResult, ACT_102_CONTEXT } from '@/lib/privacy-engine';
import { RegulatoryInsights } from './RegulatoryInsights';
import { AnalysisCharts } from './AnalysisCharts';
import { jsPDF } from 'jspdf';
import { cn } from '@/lib/utils';
interface AnalysisReportProps {
  data: AnalysisResult;
  onReset: () => void;
}
export function AnalysisReport({ data, onReset }: AnalysisReportProps) {
  const [varianceFilter, setVarianceFilter] = useState([0]);
  const anomalies = useMemo(() => data.findings.filter(f => f.isAnomaly), [data.findings]);
  const filteredFindings = useMemo(() => {
    return data.findings.filter(f => f.diffPercent >= varianceFilter[0]);
  }, [data.findings, varianceFilter]);
  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text("ClarifyBill Enterprise Audit", 20, 20);
      doc.setFontSize(10);
      doc.text(`Fingerprint: ${data.reportHash} | Score: ${data.auditScore}/100`, 20, 30);
      let y = 50;
      doc.setFontSize(14);
      doc.text("Summary of Findings", 20, y);
      y += 10;
      data.findings.forEach((f, i) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(10);
        doc.text(`${i+1}. ${f.code} - ${f.foundDescription}: $${f.chargedAmount.toFixed(2)}`, 25, y);
        y += 7;
      });
      y += 10;
      doc.text("Provider Response Section", 20, y);
      doc.setFontSize(8);
      doc.text("The above charges have been identified for review under Act 102 guidelines.", 20, y+5);
      doc.save(`ClarifyBill_Audit_${data.reportHash}.pdf`);
    } catch (err) {
      console.error("Export Error:", err);
    }
  };
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            Audit Overview
            <Badge variant="outline" className="font-mono text-xs opacity-50">{data.reportHash}</Badge>
          </h2>
          <div className="flex gap-2">
            <Badge className={cn(data.auditScore > 80 ? "bg-emerald-500" : "bg-amber-500")}>
              Audit Score: {data.auditScore}/100
            </Badge>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button variant="outline" onClick={onReset} className="flex-1 md:flex-none">
            <RotateCcw className="w-4 h-4 mr-2" /> Reset Session
          </Button>
          <Button onClick={exportPDF} className="flex-1 md:flex-none bg-primary">
            <Download className="w-4 h-4 mr-2" /> Export Audit
          </Button>
        </div>
      </div>
      <Tabs defaultValue="visuals" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 max-w-md mx-auto">
          <TabsTrigger value="visuals">Analytics</TabsTrigger>
          <TabsTrigger value="details">Line Items</TabsTrigger>
        </TabsList>
        <TabsContent value="visuals" className="space-y-6">
          <AnalysisCharts data={data} />
          {data.jurisdiction === 'PA' && <RegulatoryInsights anomalies={anomalies} />}
        </TabsContent>
        <TabsContent value="details" className="space-y-6">
          <Card className="border-muted-foreground/10 bg-muted/5">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="w-full max-w-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs font-medium">Variance Threshold</span>
                    <span className="text-xs font-bold text-primary">{varianceFilter[0]}%</span>
                  </div>
                  <Slider
                    value={varianceFilter}
                    onValueChange={setVarianceFilter}
                    max={100}
                    step={5}
                  />
                </div>
                <div className="flex gap-4">
                  <div className="text-center">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Findings</p>
                    <p className="text-lg font-black">{filteredFindings.length}</p>
                  </div>
                  <Separator orientation="vertical" className="h-8" />
                  <div className="text-center">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Violations</p>
                    <p className="text-lg font-black text-amber-600">{data.violations.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              {filteredFindings.map((item, idx) => (
                <Card key={idx} className={cn(item.isAnomaly ? "border-amber-200" : "")}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start mb-2">
                      <div className="space-y-1">
                        <Badge variant="secondary">CPT {item.code}</Badge>
                        <h4 className="font-bold text-sm">{item.foundDescription}</h4>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-black">${item.chargedAmount.toFixed(2)}</p>
                        <p className={cn("text-xs font-bold", item.diffPercent > 20 ? "text-destructive" : "text-emerald-600")}>
                          +{item.diffPercent.toFixed(0)}% Variance
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Audit Rules Applied</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.violations.length > 0 ? data.violations.map((v, i) => (
                    <div key={i} className="text-xs p-2 border rounded bg-muted/50">
                      <p className="font-bold text-amber-700">{v.description}</p>
                      <p className="text-muted-foreground mt-1">{v.remediation}</p>
                    </div>
                  )) : (
                    <p className="text-xs text-muted-foreground text-center py-4 italic">No critical rule violations detected.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}