import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, Clipboard, AlertCircle, Loader2, FileType, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
interface UploadZoneProps {
  onFileUpload: (file: File) => void;
  onTextSubmit: (text: string) => void;
  isLoading: boolean;
}
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const CHAR_WARN_LIMIT = 10000;
export function UploadZone({ onFileUpload, onTextSubmit, isLoading }: UploadZoneProps) {
  const [pastedText, setPastedText] = useState('');
  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
    if (fileRejections.length > 0) {
      const rejection = fileRejections[0];
      if (rejection.file.size > MAX_FILE_SIZE) {
        toast.error('File too large', { description: 'Maximum file size is 10MB.' });
      } else {
        toast.error('Invalid file type', { description: 'Please upload a PDF or an Image (JPEG/PNG).' });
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
  return (
    <div className="max-w-3xl mx-auto w-full animate-slide-up">
      <Tabs defaultValue="upload" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="upload" className="gap-2">
            <Upload className="w-4 h-4" /> Upload Document
          </TabsTrigger>
          <TabsTrigger value="text" className="gap-2">
            <Clipboard className="w-4 h-4" /> Paste Text
          </TabsTrigger>
        </TabsList>
        <TabsContent value="upload">
          <div
            {...getRootProps()}
            className={cn(
              "group relative cursor-pointer rounded-2xl border-2 border-dashed p-12 transition-all hover:bg-muted/50",
              isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/20",
              isLoading && "pointer-events-none opacity-60"
            )}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center gap-4 text-center">
              <div className="p-4 bg-primary/10 rounded-full group-hover:scale-110 transition-transform">
                {isLoading ? (
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                ) : (
                  <FileType className="w-8 h-8 text-primary" />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-xl font-semibold">
                  {isLoading ? "Analyzing Document..." : "Drop your Bill or EOB here"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Support PDF, JPEG, PNG (Max 10MB)
                </p>
              </div>
              {!isLoading && (
                <div className="flex flex-col gap-4 items-center">
                  <Button variant="outline" className="mt-2">Select File</Button>
                  <Badge variant="secondary" className="gap-1 font-normal text-[10px]">
                    <ShieldCheck className="w-3 h-3" /> In-Memory Analysis Only
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="text">
          <Card className="border-muted-foreground/20">
            <CardContent className="pt-6 space-y-4">
              <div className="relative">
                <Textarea
                  placeholder="Paste the line items from your digital bill or portal here..."
                  className="min-h-[250px] resize-none focus-visible:ring-primary"
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  disabled={isLoading}
                />
                <div className={cn(
                  "absolute bottom-2 right-2 text-[10px] px-2 py-1 rounded bg-muted/80",
                  pastedText.length > CHAR_WARN_LIMIT ? "text-amber-600" : "text-muted-foreground"
                )}>
                  {pastedText.length.toLocaleString()} characters
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div className="text-xs text-muted-foreground italic">
                  {pastedText.length > CHAR_WARN_LIMIT && "Large input may take a few seconds."}
                </div>
                <Button
                  onClick={() => onTextSubmit(pastedText)}
                  disabled={!pastedText.trim() || isLoading}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" /> Analyze Text
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <AlertCircle className="w-3 h-3" />
        Processing happens 100% on your device. Zero data is sent to our servers.
      </div>
    </div>
  );
}