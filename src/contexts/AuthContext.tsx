'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User as FirebaseUser,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  OAuthCredential,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import { User } from '@/types';

const TOKEN_KEY = 'google_access_token';
const TOKEN_EXPIRY_KEY = 'google_token_expiry';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  isConfigured: boolean;
  googleAccessToken: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem(TOKEN_KEY);
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    if (token && expiry && Date.now() < parseInt(expiry)) {
      return token;
    }
    // Clear expired token
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    return null;
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
        });
      } else {
        setUser(null);
        setGoogleAccessToken(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    if (!auth) {
      console.error('Firebase auth is not configured');
      return;
    }
    try {
      // Add Google Photos Picker scope (the NEW API, not the deprecated Library API)
      googleProvider.addScope('https://www.googleapis.com/auth/photospicker.mediaitems.readonly');

      const result = await signInWithPopup(auth, googleProvider);

      // Get the Google Access Token for Photos Picker API
      const credential: OAuthCredential | null = GoogleAuthProvider.credentialFromResult(result);

      if (credential?.accessToken) {
        // Store token with 1 hour expiry (Google tokens typically last 1 hour)
        const expiry = Date.now() + 3600 * 1000;
        localStorage.setItem(TOKEN_KEY, credential.accessToken);
        localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString());
        setGoogleAccessToken(credential.accessToken);

        console.log('[Auth] Google sign-in successful, token stored');
      } else {
        console.error('[Auth] No access token received from Google sign-in');
      }
    } catch (error) {
      console.error('[Auth] Error signing in with Google:', error);
      throw error;
    }
  };

  const signOut = async () => {
    if (!auth) {
      console.error('Firebase auth is not configured');
      return;
    }
    try {
      await firebaseSignOut(auth);
      // Clear stored token
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_EXPIRY_KEY);
      setGoogleAccessToken(null);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signOut, isConfigured: isFirebaseConfigured, googleAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
