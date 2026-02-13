import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert, Info } from 'lucide-react';
import { EDUCATIONAL_DISCLAIMER } from '@/lib/privacy-engine';
interface DisclaimerGateProps {
  onAccept: () => void;
}
export function DisclaimerGate({ onAccept }: DisclaimerGateProps) {
  const [accepted, setAccepted] = useState(false);
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
      <Card className="max-w-2xl w-full border-primary/20 shadow-soft">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <ShieldAlert className="text-primary w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-bold">Privacy & Usage Disclaimer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert variant="default" className="bg-secondary/50 border-secondary">
            <Info className="h-4 w-4" />
            <AlertTitle>Zero Persistence Architecture</AlertTitle>
            <AlertDescription>
              All processing happens exclusively in your browser. No data is ever uploaded to any server.
            </AlertDescription>
          </Alert>
          <div className="prose prose-sm dark:prose-invert text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {EDUCATIONAL_DISCLAIMER}
          </div>
          <div className="flex items-start space-x-3 pt-4">
            <Checkbox 
              id="terms" 
              checked={accepted} 
              onCheckedChange={(checked) => setAccepted(checked === true)}
              className="mt-1"
            />
            <label 
              htmlFor="terms" 
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              I understand that this is an educational tool and does not constitute professional medical or legal advice.
            </label>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end border-t pt-6">
          <Button 
            disabled={!accepted} 
            onClick={onAccept}
            className="w-full sm:w-auto px-10 h-11 text-lg font-semibold"
          >
            Enter Secure Workspace
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}