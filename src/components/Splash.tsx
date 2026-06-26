import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface SplashProps {
  onComplete: () => void;
}

export default function Splash({ onComplete }: SplashProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div id="splash-container" className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-500 relative overflow-hidden">
      
      {/* Decorative premium fluid background gradients */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-violet-600/10 dark:bg-violet-600/5 rounded-full blur-3xl animate-pulse" />

      <div className="text-center relative z-10">
        
        {/* Animated Elastic Logo Badge */}
        <motion.div
          id="splash-logo-wrapper"
          initial={{ scale: 0.3, opacity: 0, rotate: -45 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ 
            type: 'spring',
            stiffness: 260,
            damping: 20,
            duration: 1.8 
          }}
          className="bg-gradient-to-tr from-purple-600 to-violet-500 text-white p-6.5 rounded-3xl shadow-2xl shadow-purple-500/20 dark:shadow-none inline-flex items-center justify-center mb-6.5 border border-purple-400/20"
        >
          <Sparkles size={60} className="animate-pulse text-white" />
        </motion.div>

        {/* Text Headers */}
        <motion.h1
          id="splash-title"
          initial={{ y: 25, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8, type: 'spring' }}
          className="text-5xl font-sans font-extrabold tracking-tight bg-gradient-to-r from-purple-600 to-violet-500 dark:from-white dark:to-slate-200 bg-clip-text text-transparent"
        >
          Zingo
        </motion.h1>

        <motion.p
          id="splash-subtitle"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 0.6 }}
          transition={{ delay: 0.7, duration: 0.8 }}
          className="text-xs font-mono tracking-widest text-slate-500 dark:text-slate-400 mt-3.5 uppercase"
        >
          Secure Real-time Mesh Messaging
        </motion.p>

        {/* Smooth Loader bar with gradient flow */}
        <div className="w-52 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full mt-12 mx-auto overflow-hidden relative shadow-inner">
          <motion.div
            id="splash-loader-bar"
            initial={{ left: "-100%" }}
            animate={{ left: "100%" }}
            transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
            className="h-full bg-gradient-to-r from-purple-600 via-violet-400 to-purple-700 w-1/2 absolute rounded-full shadow-lg"
          />
        </div>
      </div>
    </div>
  );
}
