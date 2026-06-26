import React, { useState, useRef, useEffect } from 'react';
import { Smile, Send, Sparkles, Mic } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import EmojiPicker, { Theme } from 'emoji-picker-react';

interface ChatInputProps {
  text: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function ChatInput({
  text,
  onChange,
  onSubmit
}: ChatInputProps) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  // Close emoji picker if clicked outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleEmojiClick = (emoji: string) => {
    // Append emoji to input text
    const event = {
      target: {
        value: text + emoji
      }
    } as React.ChangeEvent<HTMLInputElement>;
    onChange(event);
  };

  return (
    <div id="chat-input-stage" className="p-4 md:p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800/60 relative z-10 transition-colors duration-300">
      
      {/* Slide-out Emoji Picker Tray */}
      <AnimatePresence>
        {showEmojiPicker && (
          <motion.div
            ref={pickerRef}
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="absolute bottom-20 left-4 md:left-6 z-50 shadow-2xl rounded-2xl overflow-hidden"
          >
            <EmojiPicker 
              onEmojiClick={(emojiData) => handleEmojiClick(emojiData.emoji)} 
              theme={Theme.AUTO}
              lazyLoadEmojis={true}
              searchPlaceHolder="Search emojis..."
            />
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={onSubmit} className="flex items-center gap-2.5">
        
        {/* Input Wrapper Card */}
        <div className="flex-1 flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 rounded-full px-3 py-1.5 focus-within:ring-2 focus-within:ring-purple-500/50 focus-within:border-transparent transition shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          
          {/* Emoji Toggle */}
          <button
            id="btn-emoji-toggle"
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className={`p-2 rounded-full transition cursor-pointer shrink-0 ${
              showEmojiPicker 
                ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400' 
                : 'text-slate-400 hover:text-purple-600 dark:hover:text-purple-400'
            }`}
            title="Insert emoji"
          >
            <Smile size={20} />
          </button>
          
          {/* Main Input Text Field */}
          <input
            id="input-chat-message"
            type="text"
            placeholder="Type your message..."
            value={text}
            onChange={onChange}
            className="flex-1 bg-transparent border-none text-[15px] py-2 px-2 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
            autoComplete="off"
          />
        </div>

        {/* Dynamic Send Button */}
        <AnimatePresence>
          {text.trim() && (
            <motion.button
              id="btn-chat-send"
              type="submit"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-12 h-12 bg-purple-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-purple-600/30 transition-all duration-200 shrink-0 cursor-pointer"
              title="Send message"
            >
              <Send size={20} className="translate-x-0.5" />
            </motion.button>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
}
