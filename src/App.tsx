/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Phone, 
  Lock, 
  UserPlus, 
  CheckCircle2, 
  AlertCircle,
  Mail,
  Smartphone,
  LogOut,
  Wallet,
  User as UserIcon,
  Copy,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  setDoc, 
  doc, 
  serverTimestamp, 
  getDoc 
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import { db, auth } from './lib/firebase';

interface UserData {
  uid: string;
  displayId: string;
  name?: string;
  email?: string;
  mobile?: string;
  balance: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'mobile' | 'google'>('mobile');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  
  // App state
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const googleProvider = new GoogleAuthProvider();

  // Helper to generate custom ID
  const generateDisplayId = () => "ajj" + Math.floor(10000000 + Math.random() * 90000000);

  useEffect(() => {
    // Check local storage for mobile session
    const savedMobileUser = localStorage.getItem('4samajh_mobile_user');
    if (savedMobileUser) {
      setCurrentUser(JSON.parse(savedMobileUser));
    }

    // Firebase Auth listener for Google users
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setCurrentUser(userSnap.data() as UserData);
        }
      } else {
        // Only clear if not a mobile user
        if (!localStorage.getItem('4samajh_mobile_user')) {
          setCurrentUser(null);
        }
      }
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  const handleMobileRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    if (password !== confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match' });
      setLoading(false);
      return;
    }

    try {
      const userRef = doc(db, 'users', mobile);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        setStatus({ type: 'error', message: 'User already exists' });
        setLoading(false);
        return;
      }

      const displayId = generateDisplayId();
      const userData: UserData = {
        uid: `m-${mobile}`,
        displayId: displayId,
        mobile: mobile,
        balance: 0,
      } as any;

      await setDoc(userRef, {
        ...userData,
        password: password,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      localStorage.setItem('4samajh_mobile_user', JSON.stringify(userData));
      setCurrentUser(userData);
      setStatus({ type: 'success', message: 'Registered Successfully!' });
    } catch (error: any) {
      console.error(error);
      let msg = error.message || 'Registration failed';
      if (msg.includes('client is offline') || msg.includes('network-request-failed')) {
        msg = "Connection blocked. Please try opening the app in a 'New Tab' using the button at the top right.";
      }
      setStatus({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      let userData: UserData;

      if (!userSnap.exists()) {
        const displayId = generateDisplayId();
        userData = {
          uid: user.uid,
          displayId: displayId,
          name: user.displayName || '',
          email: user.email || '',
          balance: 0,
        };
        await setDoc(userRef, {
          ...userData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        userData = userSnap.data() as UserData;
      }

      setCurrentUser(userData);
      localStorage.removeItem('4samajh_mobile_user'); // Clear mobile if google signs in
    } catch (error: any) {
      console.error(error);
      let msg = error.message || 'Google sign-in failed';
      if (msg.includes('client is offline') || msg.includes('popup-blocked') || msg.includes('network-request-failed')) {
        msg = "Connection blocked. Please try opening the app in a 'New Tab' using the button at the top right.";
      }
      setStatus({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('4samajh_mobile_user');
    setCurrentUser(null);
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-4 border-gray-200 border-t-black rounded-full" />
      </div>
    );
  }

  if (currentUser) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex flex-col items-center justify-center p-4 font-sans selection:bg-black selection:text-white">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white rounded-[32px] shadow-sm overflow-hidden"
        >
          <div className="p-8">
            <header className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-900 rounded-2xl flex items-center justify-center text-white">
                  <UserIcon className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900 leading-tight">Home Page</h1>
                  <p className="text-sm text-gray-400">Welcome back!</p>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="p-3 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-2xl transition-all"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </header>

            <div className="bg-gray-50 rounded-[24px] p-6 mb-6 space-y-4">
              <div className="flex justify-between items-end border-b border-gray-100 pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400 mb-1">Available Balance</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-light">₹</span>
                    <span className="text-4xl font-medium tracking-tighter">{currentUser.balance.toFixed(2)}</span>
                  </div>
                </div>
                <div className="p-3 bg-white rounded-xl shadow-sm">
                  <Wallet className="w-5 h-5 text-gray-900" />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex flex-col gap-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">User Identity</p>
                  <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                    {currentUser.email || currentUser.mobile}
                    {currentUser.email ? <Mail className="w-3 h-3 text-gray-300" /> : <Smartphone className="w-3 h-3 text-gray-300" />}
                  </p>
                </div>

                <div className="flex flex-col gap-1 pt-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">Unique User ID</p>
                  <div className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-gray-100 group">
                    <span className="text-sm font-mono font-medium text-gray-900 tracking-wide">{currentUser.displayId}</span>
                    <button 
                      onClick={() => navigator.clipboard.writeText(currentUser.displayId)}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-all text-gray-400 group-hover:text-gray-900"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button className="flex flex-col gap-3 p-4 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-all group">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                </div>
                <span className="text-xs font-semibold text-gray-700">Tasks</span>
              </button>
              <button className="flex flex-col gap-3 p-4 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-all group">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <ExternalLink className="w-5 h-5 text-blue-500" />
                </div>
                <span className="text-xs font-semibold text-gray-700">Withdraw</span>
              </button>
            </div>
          </div>
          
          <footer className="px-8 py-4 bg-gray-900 text-center">
            <p className="text-[9px] text-gray-500 font-bold tracking-[0.2em] uppercase">
              Dashboard Active • Sec-Asia-South
            </p>
          </footer>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex flex-col items-center justify-center p-4 font-sans selection:bg-black selection:text-white">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[32px] shadow-sm overflow-hidden"
      >
        <div className="p-8">
          <header className="mb-8 flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-light tracking-tight text-gray-900 mb-2">4Samajh Registration</h1>
              <p className="text-gray-400 text-sm">Join our platform to start earning</p>
            </div>
          </header>

          <AnimatePresence>
            {status && status.message.includes('New Tab') && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-2xl flex flex-col gap-3"
              >
                <div className="flex items-center gap-3 text-blue-700">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p className="text-sm font-semibold">Iframe Restriction Detected</p>
                </div>
                <p className="text-xs text-blue-600">
                  Some browsers block database connections inside the preview. 
                  Click the <strong>"Open in New Tab"</strong> icon at the top right of the screen (next to the Share button) to fix this.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-4 mb-8">
            <button 
              onClick={() => setActiveTab('mobile')}
              className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'mobile' 
                  ? 'bg-black text-white shadow-lg shadow-black/10' 
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              <Smartphone className="w-4 h-4 inline-block mr-2" />
              Mobile
            </button>
            <button 
              onClick={() => setActiveTab('google')}
              className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                activeTab === 'google' 
                  ? 'bg-black text-white shadow-lg shadow-black/10' 
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              <Mail className="w-4 h-4 inline-block mr-2" />
              Google
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'mobile' ? (
              <motion.form 
                key="mobile-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onSubmit={handleMobileRegister}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400 ml-1">Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="tel" 
                      placeholder="9999999999"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-black transition-all outline-none text-gray-900"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400 ml-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-black transition-all outline-none text-gray-900"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400 ml-1">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-black transition-all outline-none text-gray-900"
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-black text-white py-4 rounded-2xl font-semibold shadow-lg shadow-black/10 hover:shadow-black/20 transform hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:cursor-not-allowed group flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-5 h-5" />
                  {loading ? 'Processing...' : 'Register Account'}
                </button>
              </motion.form>
            ) : (
              <motion.div
                key="google-pane"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6 flex flex-col items-center justify-center py-8"
              >
                <div className="w-20 h-20 bg-blue-50 rounded-[28px] flex items-center justify-center mb-2">
                  <Mail className="w-10 h-10 text-blue-600" />
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-xl font-medium tracking-tight">One-Tap Login</h2>
                  <p className="text-sm text-gray-500 max-w-[200px] mx-auto">Access your account instantly using Google authentication.</p>
                </div>
                <button 
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-white border border-gray-200 rounded-2xl hover:bg-gray-50 transition-all font-medium text-gray-700 shadow-sm"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" referrerPolicy="no-referrer" />
                  {loading ? 'Connecting...' : 'Continue with Google'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {status && (
              <motion.div 
                initial={{ opacity: 0, y: 10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: 10, height: 0 }}
                className={`mt-6 p-4 rounded-xl flex items-center gap-3 ${
                  status.type === 'success' ? 'bg-green-50 text-green-700 font-medium' : 'bg-red-50 text-red-700 font-medium'
                }`}
              >
                {status.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                <p className="text-sm">{status.message}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="px-8 py-6 bg-gray-50 text-center">
          <p className="text-[10px] text-gray-400 font-bold tracking-[0.1em] uppercase">
            Secured • Firestore Enterprise • Asia-South
          </p>
        </footer>
      </motion.div>
    </div>
  );
}
