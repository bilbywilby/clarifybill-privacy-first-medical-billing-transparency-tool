import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Download, RotateCcw, ShieldCheck, AlertTriangle, Info, Filter, CheckCircle2 } from 'lucide-react';
import { AnalysisResult } from '@/lib/privacy-engine';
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
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const anomalies = useMemo(() => data.findings.filter(f => f.isAnomaly), [data.findings]);
  const categories = useMemo(() => {
    const cats = new Set<string>();
    data.findings.forEach(f => {
      if (f.code.startsWith('99')) cats.add('E/M Visits');
      else if (f.code.startsWith('8')) cats.add('Laboratory');
      else if (f.code.startsWith('7')) cats.add('Imaging');
      else cats.add('Specialized');
    });
    return Array.from(cats);
  }, [data.findings]);
  const filteredFindings = useMemo(() => {
    return data.findings.filter(f => {
      const passesVariance = f.diffPercent >= varianceFilter[0];
      if (!categoryFilter) return passesVariance;
      const cat = f.code.startsWith('99') ? 'E/M Visits' : 
                  f.code.startsWith('8') ? 'Laboratory' : 
                  f.code.startsWith('7') ? 'Imaging' : 'Specialized';
      return passesVariance && cat === categoryFilter;
    });
  }, [data.findings, varianceFilter, categoryFilter]);
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500 border-emerald-500";
    if (score >= 50) return "text-amber-500 border-amber-500";
    return "text-destructive border-destructive";
  };
  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.setTextColor(15, 118, 110);
      doc.text("ClarifyBill Enterprise Audit", 20, 25);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Verification Hash: ${data.reportHash}`, 20, 32);
      doc.text(`Jurisdiction: ${data.jurisdiction === 'PA' ? 'Pennsylvania (PID)' : 'US Federal (Medicare)'}`, 20, 37);
      doc.setDrawColor(15, 118, 110);
      doc.line(20, 42, 190, 42);
      let y = 55;
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Audit Findings Summary", 20, y);
      y += 10;
      data.findings.forEach((f, i) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(10);
        const status = f.diffPercent > 20 ? "!! HIGH VARIANCE" : "NORMAL";
        doc.text(`${i+1}. [${f.code}] ${f.foundDescription.substring(0, 40)}...`, 20, y);
        doc.text(`$${f.chargedAmount.toFixed(2)} (${f.diffPercent.toFixed(0)}% Var)`, 150, y);
        y += 7;
      });
      y += 15;
      doc.setFontSize(14);
      doc.text("Triggered Rules & Evidence", 20, y);
      y += 10;
      data.violations.forEach((v) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(9);
        doc.text(`- ${v.description}`, 20, y);
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text(`  Remediation: ${v.remediation}`, 20, y + 4);
        y += 10;
        doc.setTextColor(0);
      });
      doc.save(`ClarifyBill_Audit_${data.reportHash}.pdf`);
      toast.success('Audit Report Generated');
    } catch (err) {
      console.error("Export Error:", err);
      toast.error('Failed to generate PDF');
    }
  };
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-card p-6 rounded-2xl border shadow-sm">
        <div className="flex items-center gap-6">
          <div className={cn(
            "w-20 h-20 rounded-full border-4 flex items-center justify-center font-black text-2xl transition-colors",
            getScoreColor(data.auditScore)
          )}>
            {data.auditScore}
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              Audit Dashboard
              <Badge variant="outline" className="font-mono text-[10px] opacity-60">{data.reportHash}</Badge>
            </h2>
            <p className="text-sm text-muted-foreground">
              {data.findings.length} items analyzed against {data.jurisdiction} medical benchmarks.
            </p>
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button variant="outline" onClick={onReset} className="flex-1 md:flex-none">
            <RotateCcw className="w-4 h-4 mr-2" /> New Audit
          </Button>
          <Button onClick={exportPDF} className="flex-1 md:flex-none bg-primary hover:bg-primary/90">
            <Download className="w-4 h-4 mr-2" /> Export Audit
          </Button>
        </div>
      </div>
      <Tabs defaultValue="visuals" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 max-w-sm mx-auto">
          <TabsTrigger value="visuals">Visual Analytics</TabsTrigger>
          <TabsTrigger value="details">Audit Detail</TabsTrigger>
        </TabsList>
        <TabsContent value="visuals" className="space-y-8">
          <AnalysisCharts data={data} />
          {data.jurisdiction === 'PA' && <RegulatoryInsights anomalies={anomalies} />}
          {!data.jurisdiction && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex gap-3 text-blue-800">
              <Info className="w-5 h-5 shrink-0" />
              <p className="text-sm">Switch to <strong>PA Mode</strong> in the header for specialized Pennsylvania Insurance Department regulatory analysis.</p>
            </div>
          )}
        </TabsContent>
        <TabsContent value="details" className="space-y-6">
          <Card className="border-muted-foreground/10 bg-muted/5">
            <CardContent className="pt-6">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                <div className="w-full max-w-sm space-y-4">
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Variance Filter</span>
                    <span className="text-lg font-black text-primary">{varianceFilter[0]}%</span>
                  </div>
                  <Slider
                    value={varianceFilter}
                    onValueChange={setVarianceFilter}
                    max={100}
                    step={5}
                    className="py-2"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge 
                    variant={categoryFilter === null ? "default" : "outline"}
                    className="cursor-pointer px-3 py-1"
                    onClick={() => setCategoryFilter(null)}
                  >
                    All Categories
                  </Badge>
                  {categories.map(cat => (
                    <Badge 
                      key={cat}
                      variant={categoryFilter === cat ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1"
                      onClick={() => setCategoryFilter(cat)}
                    >
                      {cat}
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-8 border-l pl-8 h-10 items-center">
                  <div className="text-center">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Showing</p>
                    <p className="text-xl font-black">{filteredFindings.length}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">Critical</p>
                    <p className="text-xl font-black text-destructive">
                      {data.violations.filter(v => v.severity === 'high').length}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-4">
              {filteredFindings.length > 0 ? filteredFindings.map((item, idx) => (
                <Card key={idx} className={cn(
                  "transition-all duration-200 hover:shadow-md",
                  item.isAnomaly ? "border-amber-200 bg-amber-50/10" : ""
                )}>
                  <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="font-mono">CPT {item.code}</Badge>
                          {item.isAnomaly && <Badge className="bg-amber-500 text-white border-0">High Risk</Badge>}
                        </div>
                        <h4 className="font-bold text-lg leading-tight">{item.foundDescription}</h4>
                        <p className="text-xs text-muted-foreground font-mono bg-muted/50 p-2 rounded line-clamp-1 italic">
                          "{item.originalLine}"
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-2xl font-black tabular-nums">${item.chargedAmount.toFixed(2)}</p>
                        <p className={cn(
                          "text-xs font-bold flex items-center justify-end gap-1", 
                          item.diffPercent > 20 ? "text-destructive" : "text-emerald-600"
                        )}>
                          {item.diffPercent > 20 ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          {item.diffPercent.toFixed(0)}% Variance
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1">Benchmark: ${((item.benchmark?.avgCost) || 0).toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) : (
                <div className="text-center py-20 border-2 border-dashed rounded-xl opacity-40">
                  <Filter className="w-12 h-12 mx-auto mb-4" />
                  <p>No findings match your current filters.</p>
                </div>
              )}
            </div>
            <div className="space-y-6">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary" />
                    Audit Rules Applied
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {data.violations.length > 0 ? data.violations.map((v, i) => (
                    <div key={i} className="text-xs p-3 border rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between mb-1">
                        <p className={cn(
                          "font-bold",
                          v.severity === 'high' ? "text-destructive" : "text-amber-700"
                        )}>
                          {v.description}
                        </p>
                        <Badge variant="outline" className="text-[8px] px-1 uppercase">{v.severity}</Badge>
                      </div>
                      <p className="text-muted-foreground mt-1 leading-relaxed">{v.remediation}</p>
                    </div>
                  )) : (
                    <div className="text-center py-8">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground italic">Clean Audit. No critical rule violations detected.</p>
                    </div>
                  )}
                  <Separator />
                  <div className="pt-2">
                    <p className="text-[10px] text-muted-foreground text-center">
                      Rule definitions are derived from CMS NCCI and PA PID actuarial filings.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}