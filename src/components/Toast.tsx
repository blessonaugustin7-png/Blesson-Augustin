import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface ToastProps {
  toasts: ToastMessage[];
  onClose: (id: string) => void;
}

export default function Toast({ toasts, onClose }: ToastProps) {
  return (
    <div id="toast-container" className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={onClose} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast, onClose }: { toast: ToastMessage; onClose: (id: string) => void; key?: string }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onClose]);

  const config = {
    success: {
      bg: 'bg-emerald-55/90 dark:bg-emerald-950/90 border-emerald-200/50 dark:border-emerald-800/45',
      text: 'text-emerald-900 dark:text-emerald-100',
      subtext: 'text-emerald-700/80 dark:text-emerald-400',
      icon: <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
    },
    error: {
      bg: 'bg-rose-55/90 dark:bg-rose-950/90 border-rose-200/50 dark:border-rose-800/45',
      text: 'text-rose-900 dark:text-rose-100',
      subtext: 'text-rose-700/80 dark:text-rose-400',
      icon: <AlertTriangle size={20} className="text-rose-500 shrink-0" />
    },
    info: {
      bg: 'bg-purple-55/90 dark:bg-purple-950/90 border-purple-200/50 dark:border-purple-800/45',
      text: 'text-purple-900 dark:text-purple-100',
      subtext: 'text-purple-700/80 dark:text-purple-400',
      icon: <Info size={20} className="text-purple-500 shrink-0" />
    }
  }[toast.type];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className={`pointer-events-auto flex items-start gap-3.5 p-4 rounded-2xl border backdrop-blur-lg shadow-xl shadow-slate-150/10 dark:shadow-none ${config.bg}`}
    >
      {config.icon}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-sans font-semibold leading-normal ${config.text}`}>
          {toast.text}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onClose(toast.id)}
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full p-0.5 transition shrink-0"
      >
        <X size={15} />
      </button>
    </motion.div>
  );
}
