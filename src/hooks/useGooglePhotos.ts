'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export interface GooglePhoto {
  id: string;
  baseUrl: string;
  filename: string;
  mimeType: string;
  mediaMetadata?: {
    creationTime: string;
    width: string;
    height: string;
  };
}

interface PickerSession {
  id: string;
  pickerUri: string;
  pollingConfig?: {
    pollInterval: string;
    timeoutIn: string;
  };
  mediaItemsSet?: boolean;
}

export function useGooglePhotos() {
  const { googleAccessToken } = useAuth();
  const [photos, setPhotos] = useState<GooglePhoto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const pickerWindowRef = useRef<Window | null>(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  const isReady = !!googleAccessToken;

  // Create a picker session (via server API to avoid CORS)
  const createSession = useCallback(async (): Promise<PickerSession> => {
    if (!googleAccessToken) throw new Error('No access token');

    const response = await fetch('/api/photos/picker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: googleAccessToken }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create picker session');
    }

    return response.json();
  }, [googleAccessToken]);

  // Poll session for completion (via server API)
  const pollSession = useCallback(async (sessionId: string): Promise<PickerSession> => {
    if (!googleAccessToken) throw new Error('No access token');

    const response = await fetch(`/api/photos/picker?sessionId=${sessionId}&action=status`, {
      headers: { 'Authorization': `Bearer ${googleAccessToken}` },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to poll session');
    }

    return response.json();
  }, [googleAccessToken]);

  // Get selected media items (via server API)
  const getMediaItems = useCallback(async (sessionId: string): Promise<GooglePhoto[]> => {
    if (!googleAccessToken) throw new Error('No access token');

    const response = await fetch(`/api/photos/picker?sessionId=${sessionId}&action=mediaItems`, {
      headers: { 'Authorization': `Bearer ${googleAccessToken}` },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get media items');
    }

    const data = await response.json();
    // Map from Picker API response structure (mediaFile.baseUrl) to our GooglePhoto type
    return (data.mediaItems || []).map((item: {
      id: string;
      createTime?: string;
      type?: string;
      mediaFile?: {
        baseUrl?: string;
        mimeType?: string;
        filename?: string;
        mediaFileMetadata?: { width?: number; height?: number };
      };
    }) => ({
      id: item.id,
      baseUrl: item.mediaFile?.baseUrl || '',
      filename: item.mediaFile?.filename || 'photo.jpg',
      mimeType: item.mediaFile?.mimeType || 'image/jpeg',
      mediaMetadata: item.createTime ? {
        creationTime: item.createTime,
        width: String(item.mediaFile?.mediaFileMetadata?.width || ''),
        height: String(item.mediaFile?.mediaFileMetadata?.height || ''),
      } : undefined,
    }));
  }, [googleAccessToken]);

  // Start polling for session completion
  const startPolling = useCallback((session: PickerSession) => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }

    const pollIntervalMs = session.pollingConfig?.pollInterval
      ? parseInt(session.pollingConfig.pollInterval) * 1000
      : 2000;

    let windowClosedAt: number | null = null;
    let triedDirectFetch = false;

    console.log('[Picker] Polling started, interval:', pollIntervalMs);

    pollingRef.current = setInterval(async () => {
      try {
        // Detect when window closes
        if (pickerWindowRef.current?.closed && !windowClosedAt) {
          windowClosedAt = Date.now();
          console.log('[Picker] Window closed, will try to fetch items...');
        }

        // Try direct fetch when window closes
        if (windowClosedAt && !triedDirectFetch) {
          triedDirectFetch = true;
          try {
            const items = await getMediaItems(session.id);
            if (items.length > 0) {
              console.log('[Picker] Got', items.length, 'photos!');
              clearInterval(pollingRef.current!);
              setIsPickerOpen(false);
              setPhotos(items);
              setIsLoading(false);
              return;
            }
          } catch (e) {
            console.log('[Picker] Direct fetch failed, continuing to poll...', e);
          }
        }

        // Timeout after 30s of window being closed
        if (windowClosedAt && Date.now() - windowClosedAt > 30000) {
          console.log('[Picker] Timeout');
          clearInterval(pollingRef.current!);
          setIsPickerOpen(false);
          setIsLoading(false);
          setError('Picker timed out. Please try again.');
          return;
        }

        // Regular polling
        const updated = await pollSession(session.id);
        console.log('[Picker] mediaItemsSet =', updated.mediaItemsSet);

        if (updated.mediaItemsSet) {
          console.log('[Picker] Selection complete!');
          clearInterval(pollingRef.current!);
          pickerWindowRef.current?.close();
          setIsPickerOpen(false);

          const items = await getMediaItems(session.id);
          console.log('[Picker] Got', items.length, 'photos!');
          setPhotos(items);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('[Picker] Poll error:', err);
      }
    }, pollIntervalMs);
  }, [pollSession, getMediaItems]);

  // Open the picker
  const openPicker = useCallback(async () => {
    if (!googleAccessToken) {
      setError('Please sign in first to access Google Photos');
      return;
    }

    setError(null);
    setIsLoading(true);
    setPhotos([]);

    try {
      console.log('[Picker] Creating session...');
      const session = await createSession();
      console.log('[Picker] Session created:', session.id);

      setIsPickerOpen(true);

      // Open picker popup
      const width = 900;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      pickerWindowRef.current = window.open(
        session.pickerUri,
        'Google Photos Picker',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );

      startPolling(session);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('[Picker] Error:', message);
      setError(message);
      setIsLoading(false);
    }
  }, [googleAccessToken, createSession, startPolling]);

  const reset = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pickerWindowRef.current?.close();
    setPhotos([]);
    setIsPickerOpen(false);
    setError(null);
  }, []);

  return {
    isReady,
    isLoading,
    error,
    photos,
    isPickerOpen,
    openPicker,
    reset,
  };
}
