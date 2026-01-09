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
import { JournalEntry } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

type JournalEntryInput = Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;
type JournalEntryUpdate = Partial<Omit<JournalEntry, 'id' | 'userId' | 'createdAt'>>;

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
            visitDate: data.visitDate?.toDate() || new Date(),
            rating: data.rating,
            notes: data.notes,
            photos: data.photos || [],
            menuItems: data.menuItems || [],
            totalSpent: data.totalSpent,
            tags: data.tags || [],
            isPrivate: data.isPrivate ?? true,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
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

      const now = Timestamp.now();
      const docRef = await addDoc(collection(db, 'entries'), {
        ...entry,
        userId: user.uid,
        visitDate: Timestamp.fromDate(entry.visitDate),
        createdAt: now,
        updatedAt: now,
      });

      return docRef.id;
    },
    [user]
  );

  const updateEntry = useCallback(
    async (id: string, updates: JournalEntryUpdate) => {
      if (!user) throw new Error('User must be logged in');
      if (!db) throw new Error('Database not configured');

      const docRef = doc(db, 'entries', id);
      const updateData: Record<string, unknown> = {
        ...updates,
        updatedAt: Timestamp.now(),
      };

      if (updates.visitDate) {
        updateData.visitDate = Timestamp.fromDate(updates.visitDate);
      }

      await updateDoc(docRef, updateData);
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
