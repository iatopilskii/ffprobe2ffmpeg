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
        // Use the new 'ready' field from the updated API response
        setHasServerKey(data.ready === true);
      } catch (error) {
        console.error('Failed to check API status:', error);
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
