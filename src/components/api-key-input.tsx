'use client';

import { Loader2, Server, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useApiKey } from '@/hooks/use-api-key';

export function ApiKeyStatus() {
  const { hasServerKey, isLoading } = useApiKey();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Checking API configuration...
      </div>
    );
  }

  if (hasServerKey) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="success" className="flex items-center gap-1">
          <Server className="h-3 w-3" />
          API configured
        </Badge>
        <span className="text-xs text-muted-foreground">Ready to use</span>
      </div>
    );
  }

  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>
        <strong>API key not configured.</strong> The server administrator needs to set the{' '}
        <code className="bg-muted px-1 rounded">ANTHROPIC_API_KEY</code> environment variable.
      </AlertDescription>
    </Alert>
  );
}
