import React, { useState, useCallback } from 'react';
import { History, Lock, Database, Sparkles } from 'lucide-react';
import { DisclaimerGate } from '@/components/DisclaimerGate';
import { UploadZone } from '@/components/UploadZone';
import { AnalysisReport } from '@/components/AnalysisReport';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toaster, toast } from '@/components/ui/sonner';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { redactPII, analyzeCharges, AnalysisResult } from '@/lib/privacy-engine';
import { extractTextFromImage } from '@/lib/ocr-service';
import { extractTextFromPDF } from '@/lib/pdf-service';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { HuskyLogo } from '@/components/HuskyLogo';
type AppStep = 'gate' | 'input' | 'processing' | 'results';
export function HomePage() {
  const [step, setStep] = useState<AppStep>('gate');
  const [progress, setProgress] = useState(0);
  const [subStatus, setSubStatus] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [sessionHistory, setSessionHistory] = useState<AnalysisResult[]>([]);
  const [jurisdiction, setJurisdiction] = useState<'US' | 'PA'>('US');
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;
    setStep('processing');
    setProgress(5);
    setSubStatus('Husky Engine Initializing...');
    try {
      let rawText = '';
      if (file.type === 'application/pdf') {
        const res = await extractTextFromPDF(file, (p) => {
          setProgress(5 + p * 35);
          setSubStatus(`Husky PDF Extraction (${Math.round(p * 100)}%)...`);
        });
        rawText = res.text;
      } else {
        rawText = await extractTextFromImage(file, (p) => {
          setProgress(5 + p * 35);
          setSubStatus('Scanning Document (OCR)...');
        });
      }
      setSubStatus('Redacting Private Information...');
      setProgress(50);
      const redacted = redactPII(rawText);
      setSubStatus('Analyzing Against Benchmarks...');
      setProgress(75);
      const results = await analyzeCharges(redacted, jurisdiction);
      setProgress(100);
      setAnalysis(results);
      setSessionHistory(prev => [results, ...prev].slice(0, 10));
      setStep('results');
      toast.success('Audit Complete', { description: 'Husky has found potential savings.' });
    } catch (error) {
      console.error('Processing Error:', error);
      toast.error('Audit Failed', { description: error instanceof Error ? error.message : 'Processing Error' });
      setStep('input');
    }
  }, [jurisdiction]);
  const clearSession = useCallback(() => {
    setAnalysis(null);
    setSessionHistory([]);
    setStep('input');
    toast.info('Session Wiped', { description: 'In-memory buffer cleared.' });
  }, []);
  const reset = useCallback(() => {
    setAnalysis(null);
    setStep('input');
    setProgress(0);
  }, []);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-screen flex flex-col">
      <TooltipProvider>
        <div className="py-8 md:py-10 lg:py-12 flex-1">
          <header className="flex items-center justify-between mb-12 border-b pb-8">
            <div className="flex items-center gap-3">
              <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
                <HuskyLogo size={32} className="text-white" />
              </div>
              <div>
                <h1 className="font-bold text-2xl tracking-tight leading-none text-foreground">ClarifyBill</h1>
                <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-widest font-bold">Privacy-First Husky Audit</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center space-x-2 bg-secondary/30 px-3 py-1.5 rounded-full border">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="juris" className="text-[10px] font-bold uppercase cursor-help">PA Mode</Label>
                      <Switch
                        id="juris"
                        checked={jurisdiction === 'PA'}
                        onCheckedChange={(c) => setJurisdiction(c ? 'PA' : 'US')}
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">PA Mode uses Act 102 compliance and PID data.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <History className="w-5 h-5 text-foreground/80 hover:text-foreground" />
                    {sessionHistory.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />}
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader><SheetTitle>Audit History</SheetTitle></SheetHeader>
                  <div className="mt-8 space-y-2">
                    {sessionHistory.length > 0 ? (
                      sessionHistory.map((h, i) => (
                        <button key={i} onClick={() => { setAnalysis(h); setStep('results'); }} className="w-full text-left p-3 border rounded-lg hover:bg-muted transition-colors">
                          <p className="text-xs font-bold truncate">Hash: {h.reportHash}</p>
                          <p className="text-[10px] text-muted-foreground">{h.findings.length} Items • {h.jurisdiction}</p>
                        </button>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">No recent audits in memory.</p>
                    )}
                    {sessionHistory.length > 0 && (
                      <Button variant="destructive" size="sm" className="w-full mt-4" onClick={clearSession}>Clear Memory</Button>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
              <ThemeToggle className="static" />
            </div>
          </header>
          <main>
            {step === 'gate' && <DisclaimerGate onAccept={() => setStep('input')} />}
            {step === 'input' && (
              <div className="space-y-12 animate-fade-in">
                <div className="text-center space-y-4 max-w-3xl mx-auto">
                  <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 px-4 py-1 rounded-full gap-2">
                    <HuskyLogo size={12} className="text-primary" /> Husky 2.0: Now with PA Act 102 Support
                  </Badge>
                  <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-foreground">
                    Audit Your Bill <span className="text-primary">In Private.</span>
                  </h2>
                  <p className="text-lg text-muted-foreground">The friendly Husky engine benchmarks your charges against 2024-25 Medicare & PID data locally.</p>
                </div>
                <UploadZone
                  onFileUpload={handleFileUpload}
                  onTextSubmit={(t) => handleFileUpload(new File([t], 'pasted_text.txt', { type: 'text/plain' }))}
                  isLoading={false}
                />
              </div>
            )}
            {step === 'processing' && (
              <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-6 max-w-md mx-auto">
                <div className="w-full text-center space-y-6">
                  <div className="relative inline-block">
                    <HuskyLogo size={64} className="text-primary/20" />
                    <div className="absolute inset-0 m-auto flex items-center justify-center">
                       <Lock className="w-6 h-6 text-primary animate-pulse" />
                    </div>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <div>
                    <p className="text-sm font-bold text-foreground">{subStatus}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Husky Privacy Protection Active</p>
                  </div>
                </div>
              </div>
            )}
            {step === 'results' && analysis && <AnalysisReport data={analysis} onReset={reset} />}
          </main>
        </div>
      </TooltipProvider>
      <footer className="border-t py-12 text-center bg-muted/5 mt-auto">
        <div className="flex justify-center mb-4">
          <HuskyLogo size={24} className="opacity-40" />
        </div>
        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
          Zero Persistence • Client-Side Husky Audit • 2024-25 Data
        </p>
        <p className="text-[10px] text-muted-foreground/40 mt-2">
          ClarifyBill uses browser-only memory. All data is purged on exit.
        </p>
      </footer>
      <Toaster richColors position="top-center" />
    </div>
  );
}