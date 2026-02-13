import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, AlertCircle, ExternalLink, Scale, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AnalysisFinding } from '@/lib/privacy-engine';
interface RegulatoryInsightsProps {
  anomalies: AnalysisFinding[];
}
export function RegulatoryInsights({ anomalies }: RegulatoryInsightsProps) {
  if (anomalies.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <Card className="border-teal-600 bg-teal-50/30 dark:bg-teal-950/10">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 bg-teal-600 rounded-md text-white">
              <Scale className="w-5 h-5" />
            </div>
            <CardTitle className="text-xl">Pennsylvania Regulatory Advisor</CardTitle>
          </div>
          <CardDescription className="text-teal-700 dark:text-teal-400 font-medium">
            We identified {anomalies.length} charges deviating significantly from PA Insurance Department (PID) benchmarks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            {anomalies.map((anomaly, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 bg-white dark:bg-slate-900 rounded-lg border border-teal-200 shadow-sm">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-sm">CPT {anomaly.code}</span>
                    <span className="text-xs font-semibold text-destructive">+{anomaly.diffPercent.toFixed(0)}% vs PA Avg</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    This charge is flagged under Act 102 transparency guidelines. The Pennie marketplace average for this procedure is significantly lower.
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <Button variant="default" className="bg-teal-700 hover:bg-teal-800 gap-2 flex-1" asChild>
              <a href="https://www.insurance.pa.gov/Consumers/File%20a%20Complaint/Pages/default.aspx" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" /> File PID Inquiry
              </a>
            </Button>
            <Button variant="outline" className="border-teal-600 text-teal-700 gap-2 flex-1" asChild>
              <a href="https://www.pennie.com" target="_blank" rel="noopener noreferrer">
                <FileText className="w-4 h-4" /> View Pennie Rates
              </a>
            </Button>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            <ShieldCheck className="w-3 h-3" /> Derived from PA PID URRT Actuarial Filings
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}