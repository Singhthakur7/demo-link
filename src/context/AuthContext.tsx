import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { BOOTSTRAP_ADMIN_EMAIL } from '../services/storefrontService';
import type { AdminUser, UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  adminRecord: AdminUser | null;
  isAdmin: boolean;
  authReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: { fullName: string; email: string; password: string; phone?: string }) => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  updateCustomerProfile: (fullName: string, phone: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const syncUserProfileAndRole = async (firebaseUser: User, extraPhone?: string) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const newProfile: Record<string, unknown> = {
          uid: firebaseUser.uid,
          fullName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Guest Customer').slice(0, 120),
          email: (firebaseUser.email || '').slice(0, 160),
          phone: (extraPhone || '').slice(0, 30),
          status: 'active',
          totalOrders: 0,
          totalSpent: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile({
          uid: firebaseUser.uid,
          fullName: newProfile.fullName as string,
          email: newProfile.email as string,
          phone: newProfile.phone as string,
          status: 'active',
          totalOrders: 0,
          totalSpent: 0,
        });
      }
    } catch (error) {
      console.warn('Profile sync warning:', error);
    }

    // Check admin status securely via trusted Firestore /admins/{uid} or verified bootstrap email
    try {
      const isBootstrap =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      if (adminSnap.exists() && firebaseUser.emailVerified) {
        setAdminRecord(adminSnap.data() as AdminUser);
        setIsAdmin(true);
      } else if (isBootstrap) {
        const bootstrapped: AdminUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || BOOTSTRAP_ADMIN_EMAIL,
          name: firebaseUser.displayName || 'Store Owner',
          role: 'super_admin',
        };
        setAdminRecord(bootstrapped);
        setIsAdmin(true);
        // Ensure record exists in /admins for transparency
        await setDoc(doc(db, 'admins', firebaseUser.uid), {
          ...bootstrapped,
          addedAt: serverTimestamp(),
        }).catch(() => {});
      } else {
        setAdminRecord(null);
        setIsAdmin(false);
      }
    } catch {
      setAdminRecord(null);
      setIsAdmin(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await syncUserProfileAndRole(firebaseUser);
      } else {
        setProfile(null);
        setAdminRecord(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await syncUserProfileAndRole(cred.user);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await syncUserProfileAndRole(cred.user);
  };

  const signUpWithEmail = async (params: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    await updateProfile(cred.user, { displayName: params.fullName.trim() });
    await sendEmailVerification(cred.user).catch(() => {});
    await syncUserProfileAndRole(cred.user, params.phone);
  };

  const sendResetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const updateCustomerProfile = async (fullName: string, phone: string) => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    try {
      await updateProfile(auth.currentUser, { displayName: fullName.trim() });
      await updateDoc(doc(db, 'users', uid), {
        fullName: fullName.trim().slice(0, 120),
        phone: phone.trim().slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) =>
        prev ? { ...prev, fullName: fullName.trim(), phone: phone.trim() } : prev
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        adminRecord,
        isAdmin,
        authReady,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendResetPassword,
        resendVerificationEmail,
        updateCustomerProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
