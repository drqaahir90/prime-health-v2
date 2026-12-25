import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, firestore } from '../lib/firebase';

interface AuthUser {
  uid: string;
  email: string;
  role: string;
  name: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  resetPassword: (email: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => false,
  logout: () => {},
  resetPassword: async () => false,
});

export const useAuth = () => useContext(AuthContext);

async function getAuthorizedAdmin(firebaseUser: FirebaseUser): Promise<AuthUser | null> {
  const email = firebaseUser.email;
  if (!email) return null;

  // Firestore Rules permit an authenticated user to read only their own
  // admins/{email} document. No password is stored or compared in Firestore.
  const adminSnapshot = await getDoc(doc(firestore, 'admins', email));
  if (!adminSnapshot.exists() || adminSnapshot.data().role !== 'admin') {
    return null;
  }

  const data = adminSnapshot.data();
  return {
    uid: firebaseUser.uid,
    email,
    role: 'admin',
    name: typeof data.name === 'string' && data.name.trim()
      ? data.name
      : (firebaseUser.displayName || email),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    setPersistence(auth, browserLocalPersistence)
      .catch(error => {
        console.error('Firebase Auth persistence error:', error);
      })
      .finally(() => {
        if (!active) return;
        unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
          if (!active) return;
          if (!firebaseUser) {
            setUser(null);
            setLoading(false);
            return;
          }

          try {
            const admin = await getAuthorizedAdmin(firebaseUser);
            if (!active) return;
            if (!admin) {
              await signOut(auth);
              setUser(null);
            } else {
              setUser(admin);
            }
          } catch (error) {
            console.error('Admin authorization check failed:', error);
            if (active) setUser(null);
          } finally {
            if (active) setLoading(false);
          }
        });
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const admin = await getAuthorizedAdmin(credential.user);

    if (!admin) {
      await signOut(auth);
      return false;
    }

    setUser(admin);
    return true;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    void signOut(auth);
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<boolean> => {
    await sendPasswordResetEmail(auth, email.trim());
    return true;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}
