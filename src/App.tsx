import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from './types';
import Splash from './components/Splash';
import Login from './components/Login';
import SignUp from './components/SignUp';
import ForgotPassword from './components/ForgotPassword';
import Home from './components/Home';
import Settings from './components/Settings';
import Toast, { ToastMessage } from './components/Toast';
import { Loader2 } from 'lucide-react';

export default function App() {
  // Screens: 'splash' | 'auth' | 'home'
  const [currentScreen, setCurrentScreen] = useState<'splash' | 'auth' | 'home'>('splash');
  const [authView, setAuthView] = useState<'login' | 'signup' | 'forgot'>('login');
  
  // States
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Toast list state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, text, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Dark mode state (persists in localStorage)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('zingo_dark_mode');
    return saved ? saved === 'true' : true; // Default to dark mode for elegant modern tech vibe
  });

  // Apply theme class on root element
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('zingo_dark_mode', String(isDarkMode));
  }, [isDarkMode]);

  // Global material button click ripple effect handler
  useEffect(() => {
    const handleRippleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.ripple-btn');
      if (!target) return;

      const button = target as HTMLElement;
      const rect = button.getBoundingClientRect();
      const circle = document.createElement('span');
      const diameter = Math.max(button.clientWidth, button.clientHeight);
      const radius = diameter / 2;

      circle.style.width = circle.style.height = `${diameter}px`;
      circle.style.left = `${e.clientX - rect.left - radius}px`;
      circle.style.top = `${e.clientY - rect.top - radius}px`;
      
      const isDarkRipple = button.classList.contains('ripple-dark');
      circle.className = isDarkRipple ? 'ripple-effect-dark' : 'ripple-effect';
      
      const oldRipple = button.querySelector('.ripple-effect, .ripple-effect-dark');
      if (oldRipple) {
        oldRipple.remove();
      }
      
      button.appendChild(circle);
      
      setTimeout(() => {
        circle.remove();
      }, 600);
    };

    window.addEventListener('click', handleRippleClick);
    return () => window.removeEventListener('click', handleRippleClick);
  }, []);

  // Synchronize Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      
      if (user) {
        if (!user.emailVerified) {
          await auth.signOut();
          setFirebaseUser(null);
          setUserProfile(null);
          if (currentScreen !== 'splash') {
            setCurrentScreen('auth');
          }
          setLoadingAuth(false);
          return;
        }

        setFirebaseUser(user);
        // Fetch user details from Firestore
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const profile = docSnap.data() as UserProfile;
            setUserProfile(profile);

            // Also double check to sync presence to 'online'
            await updateDoc(docRef, {
              status: 'online',
              lastSeen: new Date().toISOString()
            });

            if (currentScreen !== 'splash') {
              setCurrentScreen('home');
            }
          } else {
            // Profile document not found yet, let auth handles set it up
            setAuthView('login');
            setCurrentScreen('auth');
          }
        } catch (err) {
          console.error("Error loading user profile:", err);
          setCurrentScreen('auth');
        }
      } else {
        setUserProfile(null);
        if (currentScreen !== 'splash') {
          setCurrentScreen('auth');
        }
      }
      setLoadingAuth(false);
    });

    return () => unsubscribe();
  }, [currentScreen]);

  // Tab closing presence hook: set offline when closing
  useEffect(() => {
    const handleBeforeUnload = async () => {
      if (auth.currentUser) {
        const uid = auth.currentUser.uid;
        const docRef = doc(db, 'users', uid);
        try {
          await updateDoc(docRef, {
            status: 'offline',
            lastSeen: new Date().toISOString()
          });
        } catch (e) {
          console.error(e);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const handleSplashComplete = () => {
    if (loadingAuth) {
      // If auth is still checking, wait.
      return;
    }
    if (firebaseUser && userProfile) {
      setCurrentScreen('home');
    } else {
      setCurrentScreen('auth');
    }
  };

  const handleLoginSuccess = (profile: UserProfile) => {
    setUserProfile(profile);
    addToast(`Welcome back, ${profile.username}!`, "success");
    setCurrentScreen('home');
  };

  const handleSignUpSuccess = (profile: UserProfile) => {
    addToast("A verification email has been sent. Please verify your email before logging in.", "info");
    setAuthView('login');
  };

  const handleLogout = () => {
    setUserProfile(null);
    setFirebaseUser(null);
    setCurrentScreen('auth');
    setAuthView('login');
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  return (
    <div id="app-root-wrapper" className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      
      {currentScreen === 'splash' && (
        <Splash onComplete={handleSplashComplete} />
      )}

      {currentScreen === 'auth' && (
        <div id="auth-screen-backdrop" className="flex flex-col items-center justify-center min-h-screen p-4 bg-slate-50 dark:bg-slate-950 transition-all duration-300 relative overflow-hidden">
          {/* Cosmic visual gradients */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl" />
          
          <div className="relative z-10 w-full flex justify-center">
            {authView === 'login' && (
              <Login 
                onLoginSuccess={handleLoginSuccess}
                onGoToSignUp={() => setAuthView('signup')}
                onGoToForgotPassword={() => setAuthView('forgot')}
              />
            )}

            {authView === 'signup' && (
              <SignUp 
                onSignUpSuccess={handleSignUpSuccess}
                onGoToLogin={() => setAuthView('login')}
              />
            )}

            {authView === 'forgot' && (
              <ForgotPassword 
                onBackToLogin={() => setAuthView('login')}
              />
            )}
          </div>
        </div>
      )}

      {currentScreen === 'home' && userProfile && (
        <>
          <Home 
            profile={userProfile} 
            onLogout={handleLogout}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onAddToast={addToast}
          />

          <AnimatePresence>
          {isSettingsOpen && (
            <Settings 
              profile={userProfile}
              onProfileUpdate={(updated) => setUserProfile(updated)}
              onClose={() => setIsSettingsOpen(false)}
              onLogout={handleLogout}
              isDarkMode={isDarkMode}
              onToggleDarkMode={toggleDarkMode}
              onAddToast={addToast}
            />
          )}
          </AnimatePresence>
        </>
      )}

      {/* Auxiliary Global Loader */}
      {loadingAuth && currentScreen !== 'splash' && (
        <div id="global-loading-indicator" className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 dark:bg-slate-950/70 backdrop-blur-xs">
          <div className="text-center space-y-3">
            <Loader2 className="animate-spin text-purple-600 mx-auto" size={32} />
            <p className="text-xs font-mono tracking-widest text-slate-500 uppercase">Synchronizing...</p>
          </div>
        </div>
      )}

      {/* Reusable Toast Alert Slider */}
      <Toast toasts={toasts} onClose={removeToast} />

    </div>
  );
}
