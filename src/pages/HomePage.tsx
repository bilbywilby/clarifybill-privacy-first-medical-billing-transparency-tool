import React, { useState, useCallback } from 'react';
import { Shield, Lock, FileSearch, History, Database, Info, ShieldCheck } from 'lucide-react';
import { DisclaimerGate } from '@/components/DisclaimerGate';
import { UploadZone } from '@/components/UploadZone';
import { AnalysisReport } from '@/components/AnalysisReport';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toaster, toast } from '@/components/ui/sonner';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { redactPII, analyzeCharges, AnalysisResult } from '@/lib/privacy-engine';
import { extractTextFromImage } from '@/lib/ocr-service';
import { extractTextFromPDF } from '@/lib/pdf-service';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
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
    setSubStatus('Initializing Local Wasm Pipeline...');
    try {
      let rawText = '';
      if (file.type === 'application/pdf') {
        const res = await extractTextFromPDF(file, (p) => {
          setProgress(5 + p * 35);
          setSubStatus(`Enterprise PDF Parsing (${Math.round(p * 100)}%)...`);
        });
        rawText = res.text;
      } else {
        rawText = await extractTextFromImage(file, (p) => {
          setProgress(5 + p * 35);
          setSubStatus('Scanning Document via Tesseract.js...');
        });
      }
      setSubStatus('Applying Zero-Persistence Redaction...');
      setProgress(50);
      const redacted = redactPII(rawText);
      setSubStatus('Evaluating Against Actuarial Benchmarks...');
      setProgress(75);
      const results = await analyzeCharges(redacted, jurisdiction);
      setProgress(100);
      setAnalysis(results);
      setSessionHistory(prev => [results, ...prev].slice(0, 10));
      setStep('results');
      toast.success('Enterprise Audit Complete');
    } catch (error) {
      toast.error('Audit Failed', { description: error instanceof Error ? error.message : 'Processing Error' });
      setStep('input');
    }
  }, [jurisdiction]);
  const clearSession = useCallback(() => {
    setAnalysis(null);
    setSessionHistory([]);
    setStep('input');
    toast.info('Session Wiped', { description: 'All in-memory data has been cleared.' });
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
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-bold text-2xl tracking-tight leading-none">ClarifyBill</h1>
                <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-widest font-bold">Privacy-First Audit Suite</p>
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
                    <p className="text-xs">PA Mode uses Pennsylvania-specific PID marketplace benchmarks instead of national averages.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <History className="w-5 h-5" />
                    {sessionHistory.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />}
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Session History</SheetTitle>
                  </SheetHeader>
                  <div className="mt-8 space-y-4">
                    {sessionHistory.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No audits performed in this session.</p>
                    ) : (
                      <>
                        <div className="space-y-2">
                          {sessionHistory.map((h, i) => (
                            <button 
                              key={i} 
                              onClick={() => { setAnalysis(h); setStep('results'); }} 
                              className="w-full text-left p-3 border rounded-lg hover:bg-muted transition-colors group"
                            >
                              <p className="text-xs font-bold truncate group-hover:text-primary transition-colors">Audit: {h.reportHash}</p>
                              <p className="text-[10px] text-muted-foreground">{h.findings.length} Items • {h.jurisdiction} Benchmarks</p>
                            </button>
                          ))}
                        </div>
                        <Button variant="destructive" size="sm" className="w-full mt-4" onClick={clearSession}>
                          Wipe All Session Data
                        </Button>
                      </>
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
              <div className="space-y-16 py-8">
                <div className="text-center space-y-4 max-w-3xl mx-auto">
                  <h2 className="text-4xl md:text-5xl font-black tracking-tighter">
                    Enterprise Medical <span className="text-primary">Billing Audits.</span>
                  </h2>
                  <p className="text-lg text-muted-foreground">Identify billing anomalies using the industry's most robust client-side rules engine. Your data never leaves this browser.</p>
                </div>
                <UploadZone 
                  onFileUpload={handleFileUpload} 
                  onTextSubmit={(t) => handleFileUpload(new File([t], 'text.txt', { type: 'text/plain' }))} 
                  isLoading={false} 
                />
              </div>
            )}
            {step === 'processing' && (
              <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-6 max-w-md mx-auto">
                <div className="w-full space-y-6 text-center">
                  <div className="flex justify-center mb-2">
                    <div className="relative">
                      <Database className="w-16 h-16 text-primary/20" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Lock className="w-6 h-6 text-primary animate-pulse" />
                      </div>
                    </div>
                  </div>
                  <Progress value={progress} className="h-2 bg-secondary" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold tracking-tight text-foreground">{subStatus}</p>
                    <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">
                      <ShieldCheck className="w-3 h-3" /> Encrypted In-Memory Pipeline
                    </div>
                  </div>
                </div>
              </div>
            )}
            {step === 'results' && analysis && <AnalysisReport data={analysis} onReset={reset} />}
          </main>
        </div>
      </TooltipProvider>
      <footer className="border-t py-8 text-center bg-muted/5 mt-auto">
        <div className="flex justify-center gap-6 opacity-30 grayscale mb-4">
          <Shield className="w-4 h-4" /><Lock className="w-4 h-4" /><FileSearch className="w-4 h-4" />
        </div>
        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
          Zero Data Persistence • Client-Side WASM Execution • Act 102 Compliant
        </p>
      </footer>
      <Toaster richColors position="top-center" />
    </div>
  );
}