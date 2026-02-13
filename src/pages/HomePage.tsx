import React, { useState, useCallback } from 'react';
import { Shield, Lock, FileSearch, FileText, Globe } from 'lucide-react';
import { DisclaimerGate } from '@/components/DisclaimerGate';
import { UploadZone } from '@/components/UploadZone';
import { AnalysisReport } from '@/components/AnalysisReport';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toaster, toast } from '@/components/ui/sonner';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { redactPII, analyzeCharges, AnalysisResult } from '@/lib/privacy-engine';
import { extractTextFromImage } from '@/lib/ocr-service';
import { extractTextFromPDF } from '@/lib/pdf-service';
type AppStep = 'gate' | 'input' | 'processing' | 'results';
export function HomePage() {
  const [step, setStep] = useState<AppStep>('gate');
  const [progress, setProgress] = useState(0);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [jurisdiction, setJurisdiction] = useState<'US' | 'PA'>('US');
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;
    setStep('processing');
    setProgress(0);
    let rawText = '';
    try {
      if (file.type === 'application/pdf') {
        rawText = await extractTextFromPDF(file, (p) => setProgress(p * 100));
      } else {
        rawText = await extractTextFromImage(file, (p) => setProgress(p * 100));
      }
      if (!rawText) throw new Error('No text content found in document.');
      const redacted = redactPII(rawText);
      const results = analyzeCharges(redacted, jurisdiction);
      setAnalysis(results);
      setStep('results');
      toast.success('Local analysis complete');
    } catch (error) {
      console.error(error);
      toast.error('Processing failed', {
        description: error instanceof Error ? error.message : 'The file could not be read locally.'
      });
      setStep('input');
    }
  }, [jurisdiction]);
  const handleTextSubmit = useCallback((text: string) => {
    if (!text.trim()) return;
    setStep('processing');
    setProgress(20);
    setTimeout(() => {
      const redacted = redactPII(text);
      setProgress(60);
      const results = analyzeCharges(redacted, jurisdiction);
      setProgress(100);
      setAnalysis(results);
      setStep('results');
      toast.success('Text analysis complete');
    }, 400);
  }, [jurisdiction]);
  const reset = useCallback(() => {
    setAnalysis(null);
    setStep('input');
    setProgress(0);
    toast.info('Session Wiped', { description: 'All in-memory data has been cleared.' });
  }, []);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-screen flex flex-col">
      <div className="py-8 md:py-10 lg:py-12 flex-1">
        <header className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12 border-b pb-8">
          <div className="flex items-center gap-3">
            <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-2xl tracking-tight leading-none">ClarifyBill</h1>
              <p className="text-xs text-muted-foreground mt-1 uppercase tracking-widest font-semibold">Zero Persistence Analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center space-x-2 bg-secondary/50 px-3 py-1.5 rounded-full border">
              <Globe className="w-4 h-4 text-primary" />
              <Label htmlFor="jurisdiction" className="text-xs font-bold cursor-pointer">PA Mode</Label>
              <Switch 
                id="jurisdiction" 
                checked={jurisdiction === 'PA'} 
                onCheckedChange={(checked) => setJurisdiction(checked ? 'PA' : 'US')} 
              />
            </div>
            <div className="flex items-center gap-4 border-l pl-6">
              <ThemeToggle className="static" />
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold border border-emerald-200 uppercase">
                <Lock className="w-3 h-3" /> Private
              </div>
            </div>
          </div>
        </header>
        <main className="w-full">
          {step === 'gate' && (
            <DisclaimerGate onAccept={() => setStep('input')} />
          )}
          {step === 'input' && (
            <div className="space-y-16">
              <div className="text-center space-y-4 max-w-3xl mx-auto">
                <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-slate-900 dark:text-slate-100">
                  Audit your bill <span className="text-primary underline decoration-teal-200">without the risk.</span>
                </h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  Upload your medical documents for a 100% private comparison against {jurisdiction === 'PA' ? 'PA Insurance Dept (PID)' : 'Medicare'} cost benchmarks.
                </p>
              </div>
              <UploadZone
                onFileUpload={handleFileUpload}
                onTextSubmit={handleTextSubmit}
                isLoading={false}
              />
              <div className="grid sm:grid-cols-3 gap-12 max-w-5xl mx-auto pt-8 border-t border-slate-100">
                <FeatureCard
                  icon={<Lock className="text-primary" />}
                  title="Actuarial Redaction"
                  desc="Hardened regex filters scrub PII and SERFF filing identifiers before any analysis occurs."
                />
                <FeatureCard
                  icon={<FileSearch className="text-primary" />}
                  title="Anomaly Detection"
                  desc="Instantly flags charges exceeding market averages by >20% for regulatory inquiry."
                />
                <FeatureCard
                  icon={<Globe className="text-primary" />}
                  title="PA Act 102 Ready"
                  desc="Built to support Pennsylvania patients seeking itemized billing transparency."
                />
              </div>
            </div>
          )}
          {step === 'processing' && (
            <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-8 max-w-md mx-auto">
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold">{Math.round(progress)}%</span>
                </div>
              </div>
              <div className="w-full space-y-3">
                <Progress value={progress} className="h-2" />
                <p className="text-center text-sm font-medium text-muted-foreground animate-pulse">
                  Initializing Browser-Side OCR & PII Sanitization...
                </p>
              </div>
            </div>
          )}
          {step === 'results' && analysis && (
            <AnalysisReport data={analysis} onReset={reset} />
          )}
        </main>
      </div>
      <footer className="border-t py-12 mt-auto">
        <div className="text-center space-y-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
            &copy; {new Date().getFullYear()} ClarifyBill • Secure Local Computing
          </p>
          <div className="flex justify-center gap-8 opacity-40 grayscale contrast-125">
             <Shield className="w-5 h-5" />
             <Lock className="w-5 h-5" />
             <FileSearch className="w-5 h-5" />
          </div>
        </div>
      </footer>
      <Toaster richColors position="bottom-right" />
    </div>
  );
}
function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="space-y-4 group">
      <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center group-hover:bg-primary/10 transition-colors">
        {icon}
      </div>
      <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}