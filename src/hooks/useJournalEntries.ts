'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  Timestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import { uploadImages } from '@/lib/storage';
import { JournalEntry } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

type JournalEntryInput = Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;
type JournalEntryUpdate = Partial<Omit<JournalEntry, 'id' | 'userId' | 'createdAt'>>;

// Helper to safely convert various date formats to Date object
function toDate(value: unknown): Date {
  if (!value) return new Date();

  // Firestore Timestamp
  if (typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }

  // Already a Date
  if (value instanceof Date) {
    return value;
  }

  // Firestore Timestamp-like object (seconds + nanoseconds)
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const ts = value as { seconds: number; nanoseconds?: number };
    return new Date(ts.seconds * 1000 + (ts.nanoseconds || 0) / 1000000);
  }

  // ISO string or other parseable format
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return new Date();
}

// Firestore doesn't allow undefined values - recursively remove them
// Must preserve: Date objects, Firestore Timestamps (have toDate method)
// Must process: plain objects, arrays containing objects
function removeUndefined<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => removeUndefined(item)) as T;
  }

  if (typeof value === 'object') {
    // Preserve Date and Timestamp objects
    if (value instanceof Date) return value;
    if (typeof (value as { toDate?: unknown }).toDate === 'function') return value;

    // Process plain objects
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        result[k] = removeUndefined(v);
      }
    }
    return result as T;
  }

  return value;
}

export function useJournalEntries() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!user || !isFirebaseConfigured || !db) {
      setEntries([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'entries'),
      where('userId', '==', user.uid),
      orderBy('visitDate', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const entriesData: JournalEntry[] = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            userId: data.userId,
            place: data.place,
            visitDate: toDate(data.visitDate),
            rating: data.rating,
            notes: data.notes,
            photos: data.photos || [],
            menuItems: data.menuItems || [],
            totalSpent: data.totalSpent,
            tags: data.tags || [],
            isPrivate: data.isPrivate ?? true,
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
          };
        });
        setEntries(entriesData);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching entries:', err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const addEntry = useCallback(
    async (entry: JournalEntryInput) => {
      if (!user) throw new Error('User must be logged in');
      if (!db) throw new Error('Database not configured');

      // Upload any base64 images to Firebase Storage first
      let photoUrls = entry.photos || [];
      const base64Photos = photoUrls.filter((p) => p.startsWith('data:'));
      if (base64Photos.length > 0) {
        const uploadedUrls = await uploadImages(base64Photos, user.uid);
        // Replace base64 images with uploaded URLs, keep existing URLs
        photoUrls = [
          ...photoUrls.filter((p) => !p.startsWith('data:')),
          ...uploadedUrls,
        ];
      }

      const now = Timestamp.now();
      const docData = removeUndefined({
        ...entry,
        photos: photoUrls,
        userId: user.uid,
        visitDate: Timestamp.fromDate(entry.visitDate),
        createdAt: now,
        updatedAt: now,
      });
      const docRef = await addDoc(collection(db, 'entries'), docData);

      return docRef.id;
    },
    [user]
  );

  const updateEntry = useCallback(
    async (id: string, updates: JournalEntryUpdate) => {
      if (!user) throw new Error('User must be logged in');
      if (!db) throw new Error('Database not configured');

      // Upload any new base64 images to Firebase Storage first
      if (updates.photos) {
        const base64Photos = updates.photos.filter((p) => p.startsWith('data:'));
        if (base64Photos.length > 0) {
          const uploadedUrls = await uploadImages(base64Photos, user.uid);
          updates.photos = [
            ...updates.photos.filter((p) => !p.startsWith('data:')),
            ...uploadedUrls,
          ];
        }
      }

      const docRef = doc(db, 'entries', id);
      const updateData: Record<string, unknown> = {
        ...updates,
        updatedAt: Timestamp.now(),
      };

      if (updates.visitDate) {
        updateData.visitDate = Timestamp.fromDate(updates.visitDate);
      }

      await updateDoc(docRef, removeUndefined(updateData));
    },
    [user]
  );

  const deleteEntry = useCallback(
    async (id: string) => {
      if (!user) throw new Error('User must be logged in');
      if (!db) throw new Error('Database not configured');

      await deleteDoc(doc(db, 'entries', id));
    },
    [user]
  );

  return {
    entries,
    loading,
    error,
    addEntry,
    updateEntry,
    deleteEntry,
  };
}
