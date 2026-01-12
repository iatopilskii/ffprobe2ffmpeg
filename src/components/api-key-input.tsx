'use client';

import { useState } from 'react';
import { Key, Check, X, Loader2, Server, User, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useApiKey } from '@/hooks/use-api-key';

export function ApiKeyInput() {
  const {
    storedKey,
    hasServerKey,
    isLoading,
    keySource,
    setApiKey,
    clearApiKey,
    testApiKey
  } = useApiKey();

  const [inputValue, setInputValue] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);

  const handleSave = async () => {
    if (!inputValue.trim()) return;

    setIsTesting(true);
    setTestResult(null);

    const isValid = await testApiKey(inputValue.trim());

    if (isValid) {
      setApiKey(inputValue.trim());
      setInputValue('');
      setTestResult('success');
    } else {
      setTestResult('error');
    }

    setIsTesting(false);
  };

  const handleClear = () => {
    clearApiKey();
    setInputValue('');
    setTestResult(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Checking API key status...
      </div>
    );
  }

  if (hasServerKey) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="success" className="flex items-center gap-1">
          <Server className="h-3 w-3" />
          Using server API key
        </Badge>
      </div>
    );
  }

  if (storedKey) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="flex items-center gap-1">
          <User className="h-3 w-3" />
          Using your API key
        </Badge>
        <Button variant="ghost" size="sm" onClick={handleClear}>
          <X className="h-4 w-4 mr-1" />
          Clear
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          No API key configured
        </Badge>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <Label htmlFor="api-key" className="sr-only">Anthropic API Key</Label>
          <Input
            id="api-key"
            type="password"
            placeholder="sk-ant-..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="font-mono text-sm"
          />
        </div>
        <Button
          onClick={handleSave}
          disabled={!inputValue.trim() || isTesting}
        >
          {isTesting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Key className="h-4 w-4 mr-1" />
              Save
            </>
          )}
        </Button>
      </div>

      {testResult === 'success' && (
        <Alert className="bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800">
          <Check className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700 dark:text-green-400">
            API key verified and saved!
          </AlertDescription>
        </Alert>
      )}

      {testResult === 'error' && (
        <Alert variant="destructive">
          <X className="h-4 w-4" />
          <AlertDescription>
            Invalid API key. Please check and try again.
          </AlertDescription>
        </Alert>
      )}

      <p className="text-xs text-muted-foreground">
        Your API key is stored locally in your browser and never sent to our servers.
        Get your key from{' '}
        <a
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          console.anthropic.com
        </a>
      </p>
    </div>
  );
}
