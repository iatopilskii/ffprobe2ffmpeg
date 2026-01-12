'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from './use-local-storage';

const API_KEY_STORAGE_KEY = 'ffprobe2ffmpeg-api-key';

interface ApiKeyState {
  apiKey: string;
  hasServerKey: boolean;
  isLoading: boolean;
  keySource: 'server' | 'client' | 'none';
}

export function useApiKey() {
  const [storedKey, setStoredKey, removeStoredKey] = useLocalStorage<string>(API_KEY_STORAGE_KEY, '');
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

  const getKeySource = useCallback((): ApiKeyState['keySource'] => {
    if (hasServerKey) return 'server';
    if (storedKey) return 'client';
    return 'none';
  }, [hasServerKey, storedKey]);

  const getEffectiveKey = useCallback((): string => {
    if (hasServerKey) return '';
    return storedKey;
  }, [hasServerKey, storedKey]);

  const setApiKey = useCallback((key: string) => {
    setStoredKey(key);
  }, [setStoredKey]);

  const clearApiKey = useCallback(() => {
    removeStoredKey();
  }, [removeStoredKey]);

  const testApiKey = useCallback(async (key: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
        },
        body: JSON.stringify({
          ffprobeData: {
            streams: [{ codec_type: 'video', codec_name: 'h264', width: 1920, height: 1080, index: 0 }],
            format: { format_name: 'mp4', duration: '10', size: '1000000', bit_rate: '1000000' }
          },
          contentType: 'auto',
          targetPlatform: 'web',
          options: {
            priority: 'balanced',
            keepOriginalAudio: false,
            removeAudio: false,
            twoPass: false,
            maxCompatibility: false,
            hardwareAccel: 'none',
            outputCodec: 'auto',
          }
        }),
      });

      if (response.status === 401) {
        return false;
      }

      return response.ok;
    } catch {
      return false;
    }
  }, []);

  const isReady = !isLoading && (hasServerKey || !!storedKey);

  return {
    apiKey: getEffectiveKey(),
    storedKey,
    hasServerKey,
    isLoading,
    isReady,
    keySource: getKeySource(),
    setApiKey,
    clearApiKey,
    testApiKey,
  };
}
