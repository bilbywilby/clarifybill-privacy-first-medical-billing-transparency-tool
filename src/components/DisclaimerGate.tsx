import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import { EDUCATIONAL_DISCLAIMER } from '@/lib/privacy-engine';
import { HuskyLogo } from '@/components/HuskyLogo';
interface DisclaimerGateProps {
  onAccept: () => void;
}
export function DisclaimerGate({ onAccept }: DisclaimerGateProps) {
  const [accepted, setAccepted] = useState(false);
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
      <Card className="max-w-2xl w-full border-primary/20 shadow-soft overflow-hidden">
        <CardHeader className="text-center pt-10">
          <div className="mx-auto w-16 h-16 bg-secondary/50 rounded-full flex items-center justify-center mb-4 border border-primary/10">
            <HuskyLogo size={40} className="text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">Privacy & Usage Disclaimer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 px-8">
          <Alert variant="default" className="bg-primary/5 border-primary/20">
            <Info className="h-4 w-4 text-primary" />
            <AlertTitle className="text-primary font-bold">Husky Security Standard</AlertTitle>
            <AlertDescription className="text-xs">
              This tool follows zero-persistence rules. Your bill never touches a server or cloud storage.
            </AlertDescription>
          </Alert>
          <div className="prose prose-sm dark:prose-invert text-muted-foreground whitespace-pre-wrap leading-relaxed italic text-[13px]">
            {EDUCATIONAL_DISCLAIMER}
          </div>
          <div className="flex items-start space-x-3 pt-4 p-4 bg-muted/30 rounded-xl">
            <Checkbox
              id="terms"
              checked={accepted}
              onCheckedChange={(checked) => setAccepted(checked === true)}
              className="mt-1"
            />
            <label
              htmlFor="terms"
              className="text-sm font-medium leading-tight peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer text-foreground/80"
            >
              I understand this is an educational tool. I agree to the privacy terms and acknowledge this is not medical or legal advice.
            </label>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end border-t pt-6 px-8 pb-10">
          <Button
            disabled={!accepted}
            onClick={onAccept}
            className="w-full sm:w-auto px-12 h-12 text-lg font-bold rounded-xl shadow-lg shadow-primary/20 transition-all hover:scale-[1.02]"
          >
            Open Husky Workspace
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}