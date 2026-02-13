import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, Clipboard, Loader2, FileType, ShieldCheck, Zap, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
interface UploadZoneProps {
  onFileUpload: (file: File) => void;
  onTextSubmit: (text: string) => void;
  isLoading: boolean;
}
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB
const SAMPLE_BILL = `NORTHSIDE GENERAL HOSPITAL
Date of Service: 12/04/2023
Patient: [REDACTED]
Provider: Dr. Smith
Service Code    Description                         Charge
99214           OFFICE VISIT - LEVEL 4              $450.00
80053           COMPREHENSIVE METABOLIC PANEL       $185.00
85025           CBC WITH DIFFERENTIAL               $95.00
36415           ROUTINE VENIPUNCTURE                $65.00
TOTAL DUE: $795.00`;
export function UploadZone({ onFileUpload, onTextSubmit, isLoading }: UploadZoneProps) {
  const [pastedText, setPastedText] = useState('');
  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
    if (fileRejections.length > 0) {
      const rejection = fileRejections[0];
      if (rejection.file.size > MAX_FILE_SIZE) {
        toast.error('File too large', { description: 'Maximum file size is 15MB for browser processing.' });
      } else {
        toast.error('Unsupported format', { description: 'Please provide a PDF, JPEG, or PNG.' });
      }
      return;
    }
    if (acceptedFiles.length > 0) {
      onFileUpload(acceptedFiles[0]);
    }
  }, [onFileUpload]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png'],
      'application/pdf': ['.pdf']
    },
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE,
    disabled: isLoading
  });
  const loadSample = () => {
    setPastedText(SAMPLE_BILL);
    toast.info('Sample Data Loaded', { description: 'Click "Analyze Text" to see the audit in action.' });
  };
  return (
    <div className="max-w-3xl mx-auto w-full animate-slide-up space-y-6">
      <Tabs defaultValue="upload" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 h-12">
          <TabsTrigger value="upload" className="gap-2 text-sm font-bold">
            <Upload className="w-4 h-4" /> Document File
          </TabsTrigger>
          <TabsTrigger value="text" className="gap-2 text-sm font-bold">
            <Clipboard className="w-4 h-4" /> Raw Text Paste
          </TabsTrigger>
        </TabsList>
        <TabsContent value="upload">
          <div
            {...getRootProps()}
            className={cn(
              "group relative cursor-pointer rounded-3xl border-2 border-dashed p-16 transition-all duration-300",
              isDragActive ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/20 bg-card hover:bg-muted/30",
              isLoading && "pointer-events-none opacity-60"
            )}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center gap-6 text-center">
              <div className="p-5 bg-primary/10 rounded-2xl group-hover:scale-110 transition-transform shadow-inner">
                {isLoading ? (
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                ) : (
                  <FileType className="w-10 h-10 text-primary" />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-black tracking-tight">
                  {isLoading ? "Running Wasm Audit..." : "Upload Medical Bill"}
                </p>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                  Drag and drop your PDF or photos of your billing statement here.
                </p>
              </div>
              {!isLoading && (
                <div className="flex flex-col gap-4 items-center">
                  <Button variant="default" className="px-8 h-11 font-bold rounded-xl shadow-lg shadow-primary/20">
                    Choose File
                  </Button>
                  <div className="flex gap-4">
                    <Badge variant="secondary" className="bg-white/50 border text-[9px] font-bold uppercase py-1">PDF</Badge>
                    <Badge variant="secondary" className="bg-white/50 border text-[9px] font-bold uppercase py-1">JPEG</Badge>
                    <Badge variant="secondary" className="bg-white/50 border text-[9px] font-bold uppercase py-1">PNG</Badge>
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="text">
          <Card className="border-muted-foreground/20 overflow-hidden rounded-3xl">
            <CardContent className="pt-6 space-y-4">
              <div className="relative">
                <Textarea
                  placeholder="Paste billing line items, CPT codes, and amounts..."
                  className="min-h-[300px] resize-none focus-visible:ring-primary border-0 bg-transparent text-sm leading-relaxed"
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  disabled={isLoading}
                />
                <div className="absolute bottom-2 right-2 flex gap-2">
                   <Button
                    variant="ghost"
                    size="sm"
                    onClick={loadSample}
                    className="h-7 text-[10px] font-bold uppercase tracking-wider"
                    disabled={isLoading}
                   >
                    <Zap className="w-3 h-3 mr-1 text-amber-500" /> Load Sample
                   </Button>
                   <div className="text-[10px] px-2 py-1 rounded bg-muted/80 text-muted-foreground border">
                    {pastedText.length.toLocaleString()} chars
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => onTextSubmit(pastedText)}
                  disabled={!pastedText.trim() || isLoading}
                  className="gap-2 rounded-xl font-bold px-8 h-11 shadow-lg shadow-primary/10"
                >
                  <FileText className="w-4 h-4" /> Run Enterprise Audit
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-teal-50/50 dark:bg-teal-950/10 border border-teal-100 dark:border-teal-900 rounded-2xl flex gap-4">
          <ShieldCheck className="w-6 h-6 text-teal-600 shrink-0" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-teal-900 dark:text-teal-400">Browser-Local Analysis</p>
            <p className="text-[10px] leading-relaxed text-teal-700/80 dark:text-teal-500">
              All OCR and regex-redaction occurs within your device's memory. No document data is transmitted to our servers or stored in the cloud.
            </p>
          </div>
        </div>
        <div className="p-4 bg-muted/30 border rounded-2xl flex gap-4">
          <Lock className="w-6 h-6 text-muted-foreground shrink-0" />
          <div className="space-y-1">
            <p className="text-xs font-bold">Privacy-Preserving PII Removal</p>
            <p className="text-[10px] leading-relaxed text-muted-foreground">
              Automated heuristics detect and mask Names, SSNs, and IDs before the audit engine processes the medical line items.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}