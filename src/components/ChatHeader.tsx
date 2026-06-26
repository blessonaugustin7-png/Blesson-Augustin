import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, CheckCheck, Phone, Video, Search, 
  Bell, BellOff, MoreVertical, Trash2, Info, UserX, AlertCircle 
} from 'lucide-react';
import { UserProfile } from '../types';

interface ChatHeaderProps {
  receiverProfile: UserProfile;
  onBack: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onClearChat?: () => void;
  onSearchToggle?: () => void;
}

export default function ChatHeader({
  receiverProfile,
  onBack,
  isMuted,
  onToggleMute,
  onClearChat,
  onSearchToggle
}: ChatHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const formatLastSeen = (isoString?: string) => {
    if (!isoString) return 'Offline';
    const date = new Date(isoString);
    const now = new Date();
    
    if (date.toDateString() === now.toDateString()) {
      return `Last active at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    
    return `Last active ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div id="chat-header" className="relative p-4 bg-white/85 dark:bg-slate-900/85 border-b border-slate-100 dark:border-slate-800/60 backdrop-blur-md flex items-center justify-between z-30 shadow-sm transition-colors duration-300">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile View Toggle Back Link */}
        <button
          id="btn-header-back"
          onClick={onBack}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl md:hidden text-slate-500 dark:text-slate-400 mr-0.5 transition cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft size={20} />
        </button>

        {/* Contact Photo / Dynamic Initials */}
        <div 
          style={{ backgroundColor: receiverProfile.avatarColor }}
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-sans font-bold shadow-md relative shrink-0"
        >
          {receiverProfile.username?.charAt(0).toUpperCase()}
          <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${
            receiverProfile.status === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'
          }`} />
        </div>

        {/* Metadata Details */}
        <div className="min-w-0">
          <h3 className="font-sans font-semibold text-slate-900 dark:text-white leading-tight truncate flex items-center gap-1.5">
            {receiverProfile.username}
          </h3>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5 truncate">
            {receiverProfile.status === 'online' ? (
              <span className="text-emerald-500 font-medium">Active now</span>
            ) : (
              <span>{formatLastSeen(receiverProfile.lastSeen)}</span>
            )}
          </p>
        </div>
      </div>

      {/* Header Toolbar Actions */}
      <div className="flex items-center gap-1.5 shrink-0 relative">
        <button
          onClick={onSearchToggle}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 rounded-xl transition cursor-pointer"
          title="Search conversation"
        >
          <Search size={18} />
        </button>
        
        <button
          onClick={onToggleMute}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 rounded-xl transition cursor-pointer"
          title={isMuted ? "Unmute Notifications" : "Mute Notifications"}
        >
          {isMuted ? <BellOff size={18} className="text-rose-400" /> : <Bell size={18} />}
        </button>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 rounded-xl transition cursor-pointer"
          aria-label="More options"
        >
          <MoreVertical size={18} />
        </button>

        {/* Dropdown Options menu */}
        <AnimatePresence>
          {menuOpen && (
            <>
              {/* Overlay Backdrop to close menu */}
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setMenuOpen(false)}
              />
              
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-12 w-48 bg-white/95 dark:bg-slate-900/95 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl backdrop-blur-lg z-50 py-1.5 overflow-hidden"
              >
                <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/60 mb-1">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Settings</p>
                </div>
                
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (onClearChat) onClearChat();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 text-left transition cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>Clear Conversation</span>
                </button>
                
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    // Add visual effect placeholder
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition cursor-pointer"
                >
                  <Info size={14} />
                  <span>Contact Information</span>
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition cursor-pointer"
                >
                  <UserX size={14} />
                  <span>Block User</span>
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
