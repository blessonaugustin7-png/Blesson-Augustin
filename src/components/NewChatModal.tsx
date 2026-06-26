import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Sparkles, UserCheck, MessageSquare, ShieldCheck, ArrowRight } from 'lucide-react';
import { searchUsers } from '../chat';
import { UserProfile } from '../types';

interface NewChatModalProps {
  currentUid: string;
  onClose: () => void;
  onSelectUser: (user: UserProfile) => void;
  onAddToast: (text: string, type: 'success' | 'error' | 'info') => void;
}

export default function NewChatModal({ 
  currentUid, 
  onClose, 
  onSelectUser,
  onAddToast
}: NewChatModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const executeSearch = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      try {
        const results = await searchUsers(searchQuery, currentUid);
        setSearchResults(results);
      } catch (err) {
        console.error("Error searching users:", err);
        onAddToast("Failed to search users. Please check your query.", "error");
      } finally {
        setSearching(false);
      }
    };

    const delayDebounce = setTimeout(() => {
      executeSearch();
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, currentUid, onAddToast]);

  return (
    <div id="new-chat-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
      <motion.div
        id="new-chat-modal"
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="w-full max-w-lg bg-white/90 dark:bg-slate-900/90 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-lg flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100/60 dark:border-slate-800/60">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-2xl shadow-sm">
              <MessageSquare size={20} />
            </span>
            <div>
              <h3 id="new-chat-title" className="text-xl font-sans font-bold text-slate-900 dark:text-white leading-tight">Start Conversation</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Connect with anyone on Zingo instantly</p>
            </div>
          </div>
          <button
            id="btn-close-new-chat"
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full transition cursor-pointer"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search Panel */}
        <div className="p-5 border-b border-slate-100/60 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/10">
          <div className="relative shadow-[0_2px_8px_rgba(0,0,0,0.04)] rounded-full">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400" />
            <input
              id="input-modal-search"
              type="text"
              placeholder="Search by exact username or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-[15px] text-slate-900 dark:text-white transition placeholder-slate-400 dark:placeholder-slate-500 font-sans"
              autoFocus
            />
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-4 max-h-[45vh]">
          <AnimatePresence mode="wait">
            {searching ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12 gap-3"
              >
                <div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono tracking-widest uppercase">Searching directory...</p>
              </motion.div>
            ) : searchQuery.trim() === '' ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12 px-6 flex flex-col items-center justify-center"
              >
                <div className="w-14 h-14 bg-purple-50 dark:bg-purple-950/20 text-purple-500 rounded-2xl flex items-center justify-center mb-4">
                  <UserCheck size={28} />
                </div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Lookup Users</h4>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mt-1.5 leading-relaxed">
                  Enter a username prefix or any matching characters above to check their availability and start an instant chat.
                </p>
              </motion.div>
            ) : searchResults.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12 px-4"
              >
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No users found matching <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-rose-500">"{searchQuery}"</span>
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                  Verify the username structure and spelling. Usernames are case-insensitive.
                </p>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2"
              >
                <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 dark:text-slate-500 px-2.5 mb-3 flex items-center gap-1">
                  <Sparkles size={11} className="text-purple-500" /> Matches Directory ({searchResults.length})
                </p>
                {searchResults.map((user) => (
                  <button
                    key={user.uid}
                    onClick={() => {
                      onSelectUser(user);
                      onAddToast(`Initiated chat with ${user.username}`, "success");
                    }}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-purple-50/55 dark:hover:bg-purple-950/15 border border-transparent hover:border-purple-100/30 dark:hover:border-purple-900/10 rounded-2xl transition-all text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div 
                        style={{ backgroundColor: user.avatarColor }}
                        className="w-11 h-11 rounded-full flex items-center justify-center text-white font-sans font-bold text-lg shadow-md group-hover:scale-105 transition shrink-0 relative"
                      >
                        {user.username.charAt(0).toUpperCase()}
                        <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${user.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition truncate">{user.username}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 truncate flex items-center gap-1 mt-0.5">
                          {user.status === 'online' ? 'Active now' : 'Offline'}
                        </p>
                      </div>
                    </div>
                    <span className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-400 group-hover:bg-purple-600 group-hover:text-white rounded-xl transition shrink-0">
                      <ArrowRight size={16} />
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-5 bg-slate-55/40 dark:bg-slate-900/30 border-t border-slate-100/60 dark:border-slate-800/60 text-center flex items-center justify-center gap-1.5 text-xs text-slate-400 font-mono">
          <ShieldCheck size={14} className="text-emerald-500" />
          <span>Endpoint connection encrypted automatically</span>
        </div>
      </motion.div>
    </div>
  );
}
