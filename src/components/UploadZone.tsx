import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Upload, FileText, Clipboard, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
interface UploadZoneProps {
  onFileUpload: (file: File) => void;
  onTextSubmit: (text: string) => void;
  isLoading: boolean;
}
export function UploadZone({ onFileUpload, onTextSubmit, isLoading }: UploadZoneProps) {
  const [pastedText, setPastedText] = useState('');
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileUpload(acceptedFiles[0]);
    }
  }, [onFileUpload]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: isLoading
  });
  return (
    <div className="max-w-3xl mx-auto w-full animate-slide-up">
      <Tabs defaultValue="upload" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="upload" className="gap-2">
            <Upload className="w-4 h-4" /> Upload Bill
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
                  <Upload className="w-8 h-8 text-primary" />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-xl font-semibold">
                  {isLoading ? "Processing Document..." : "Drop your medical bill here"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Support JPEG, PNG (Max 10MB)
                </p>
              </div>
              {!isLoading && (
                <Button variant="outline" className="mt-2">
                  Select File
                </Button>
              )}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="text">
          <Card className="border-muted-foreground/20">
            <CardContent className="pt-6 space-y-4">
              <Textarea
                placeholder="Paste the line items from your digital bill here (e.g., '99213 - Office Visit $150')..."
                className="min-h-[250px] resize-none focus-visible:ring-primary"
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                disabled={isLoading}
              />
              <div className="flex justify-end">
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
        OCR results are better with high-contrast, well-lit photos.
      </div>
    </div>
  );
}