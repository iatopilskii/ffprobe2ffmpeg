'use client';

import { useState, useEffect } from 'react';

export function useApiKey() {
  const [hasServerKey, setHasServerKey] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function checkServerKey() {
      try {
        const response = await fetch('/api/analyze');
        const data = await response.json();
        setHasServerKey(data.hasServerKey);
      } catch (error) {
        console.error('Failed to check server API key:', error);
        setHasServerKey(false);
      } finally {
        setIsLoading(false);
      }
    }
    checkServerKey();
  }, []);

  return {
    hasServerKey,
    isLoading,
    isReady: !isLoading && hasServerKey,
  };
}
