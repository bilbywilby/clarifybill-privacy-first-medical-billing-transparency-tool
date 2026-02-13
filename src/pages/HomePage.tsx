import React, { useState, useCallback } from 'react';
import { Shield, Lock, FileSearch, FileText } from 'lucide-react';
import { DisclaimerGate } from '@/components/DisclaimerGate';
import { UploadZone } from '@/components/UploadZone';
import { AnalysisReport } from '@/components/AnalysisReport';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toaster, toast } from '@/components/ui/sonner';
import { Progress } from '@/components/ui/progress';
import { redactPII, analyzeCharges, AnalysisResult } from '@/lib/privacy-engine';
import { extractTextFromImage } from '@/lib/ocr-service';
import { extractTextFromPDF } from '@/lib/pdf-service';
type AppStep = 'gate' | 'input' | 'processing' | 'results';
export function HomePage() {
  const [step, setStep] = useState<AppStep>('gate');
  const [progress, setProgress] = useState(0);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const handleFileUpload = useCallback(async (file: File) => {
    setStep('processing');
    setProgress(0);
    // Memory Management: Object URL for processing
    const fileUrl = URL.createObjectURL(file);
    let rawText = '';
    try {
      if (file.type === 'application/pdf') {
        rawText = await extractTextFromPDF(file, (p) => setProgress(p * 100));
      } else {
        rawText = await extractTextFromImage(file, (p) => setProgress(p * 100));
      }
      const redacted = redactPII(rawText);
      const results = analyzeCharges(redacted);
      // Cleanup
      rawText = '';
      URL.revokeObjectURL(fileUrl);
      setAnalysis(results);
      setStep('results');
      toast.success('Analysis complete');
    } catch (error) {
      URL.revokeObjectURL(fileUrl);
      console.error(error);
      toast.error('Processing failed', {
        description: error instanceof Error ? error.message : 'Unknown error'
      });
      setStep('input');
    }
  }, []);
  const handleTextSubmit = useCallback((text: string) => {
    setStep('processing');
    setProgress(20);
    setTimeout(() => {
      const redacted = redactPII(text);
      setProgress(60);
      const results = analyzeCharges(redacted);
      setProgress(100);
      setAnalysis(results);
      setStep('results');
      toast.success('Analysis complete');
    }, 600);
  }, []);
  const reset = useCallback(() => {
    setAnalysis(null);
    setStep('input');
    setProgress(0);
    toast.info('Session Wiped', { description: 'All local analysis data has been cleared.' });
  }, []);
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded-lg">
              <Shield className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-foreground">Clarify<span className="text-primary">Bill</span></span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-secondary rounded-full text-xs font-medium text-secondary-foreground border border-primary/10">
              <Lock className="w-3 h-3" />
              Privacy-First
            </div>
            <ThemeToggle className="static" />
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 w-full">
        {step === 'gate' && (
          <DisclaimerGate onAccept={() => setStep('input')} />
        )}
        {step === 'input' && (
          <div className="space-y-12">
            <div className="text-center space-y-4 max-w-2xl mx-auto">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                Demystify Your <span className="text-primary">Medical Bill</span>
              </h1>
              <p className="text-lg text-muted-foreground">
                Understand codes, compare with Medicare benchmarks, and protect your privacy locally.
              </p>
            </div>
            <UploadZone
              onFileUpload={handleFileUpload}
              onTextSubmit={handleTextSubmit}
              isLoading={false}
            />
            <div className="grid sm:grid-cols-3 gap-8 pt-8 border-t border-muted">
               <FeatureCard
                  icon={<Lock className="text-primary" />}
                  title="Zero Data Retention"
                  desc="Nothing is saved. Everything is wiped once you close this tab."
               />
               <FeatureCard
                  icon={<FileSearch className="text-primary" />}
                  title="Cost Comparison"
                  desc="Uses Medicare Physician Fee Schedule (MPFS) data for educational reference."
               />
               <FeatureCard
                  icon={<FileText className="text-primary" />}
                  title="PDF & Image Support"
                  desc="Easily process scanned photos or digital Explanation of Benefits documents."
               />
            </div>
          </div>
        )}
        {step === 'processing' && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-6 max-w-md mx-auto">
            <div className="w-full space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span>Analyzing document...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-3" />
            </div>
            <p className="text-center text-muted-foreground animate-pulse text-sm">
              Running OCR and hardened PII sanitization locally in your browser memory.
            </p>
          </div>
        )}
        {step === 'results' && analysis && (
          <AnalysisReport data={analysis} onReset={reset} />
        )}
      </main>
      <footer className="border-t py-8 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} ClarifyBill. Educational purpose only.
          </p>
          <p className="text-[10px] text-muted-foreground/60 max-w-xl mx-auto uppercase tracking-wider">
            No server-side processing • Local Regex Sanitization • Zero Persistence
          </p>
        </div>
      </footer>
      <Toaster richColors position="top-center" />
    </div>
  );
}
function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="space-y-3">
      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
        {icon}
      </div>
      <h3 className="font-bold text-lg">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}