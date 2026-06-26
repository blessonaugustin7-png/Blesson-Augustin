import React from 'react';
import { motion } from 'motion/react';
import { Message, UserProfile } from '../types';
import { Check, CheckCheck, Sparkles, AlertCircle } from 'lucide-react';

interface MessageFeedProps {
  messages: Message[];
  profile: UserProfile;
  receiverProfile: UserProfile;
  isOtherTyping: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  searchQuery: string;
}

export default function MessageFeed({
  messages,
  profile,
  receiverProfile,
  isOtherTyping,
  messagesEndRef,
  searchQuery
}: MessageFeedProps) {

  // Helper formatting for timestamps
  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  };

  // Filter messages based on internal search query
  const filteredMessages = messages.filter((msg) => {
    if (!searchQuery.trim()) return true;
    return msg.text.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-[#f4f4f5] dark:bg-[#0f172a] transition-colors duration-300 relative">
      
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center py-12 px-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-14 h-14 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center mb-4 shadow-sm"
          >
            <Sparkles size={24} className="text-purple-600 dark:text-purple-400" />
          </motion.div>
          <h4 className="text-[15px] font-sans font-bold text-slate-900 dark:text-white">Secure connection created</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[270px] mt-1.5 leading-relaxed font-medium">
            All messages delivered here are real-time, private, and encrypted end-to-end.
          </p>
        </div>
      ) : searchQuery.trim() !== '' && filteredMessages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center py-12 px-6">
          <AlertCircle size={32} className="text-slate-400 dark:text-slate-500 mb-2" />
          <p className="text-[13px] text-slate-500 dark:text-slate-400">No messages match your search phrase</p>
        </div>
      ) : (
        filteredMessages.map((msg, index) => {
          const isMe = msg.senderId === profile.uid;
          
          // Determine if we should show date headers
          const showMsgDate = index === 0 || 
            new Date(msg.createdAt).toDateString() !== new Date(filteredMessages[index-1].createdAt).toDateString();

          return (
            <div key={msg.id} className="space-y-1.5">
              {showMsgDate && (
                <div className="text-center py-3 flex items-center justify-center my-2">
                  <span className="text-[11px] font-medium px-3 py-1 bg-white/60 dark:bg-slate-800/60 rounded-lg text-slate-500 dark:text-slate-400 shadow-[0_1px_2px_rgba(0,0,0,0.05)] backdrop-blur-sm">
                    {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
              )}
              
              <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} group/bubble`}>
                <div className={`max-w-[75%] md:max-w-[65%] px-4 py-2 rounded-[20px] text-[15px] leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-all duration-150 ${
                  isMe 
                    ? 'bg-purple-600 text-white rounded-tr-sm' 
                    : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-sm'
                }`}>
                  {/* Highlight text search if any */}
                  <p className="whitespace-pre-wrap break-words">
                    {searchQuery.trim() ? (
                      <HighlightText text={msg.text} highlight={searchQuery} />
                    ) : (
                      msg.text
                    )}
                  </p>
                  
                  {/* Timestamp and receipts */}
                  <div className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] select-none ${isMe ? 'text-purple-200' : 'text-slate-400'}`}>
                    <span>
                      {formatTime(msg.timestamp)}
                    </span>
                    {isMe && (
                      <span>
                        {msg.seen ? (
                          <CheckCheck size={14} className="text-sky-300" />
                        ) : (
                          <Check size={14} />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Sub-feed typing indicator container */}
      {isOtherTyping && (
        <div className="flex justify-start">
          <div className="bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-4 py-3 rounded-[20px] rounded-tl-sm text-[13px] flex items-center gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
            <span className="font-medium">{receiverProfile.username} is typing</span>
            <div className="flex gap-1 items-center">
              <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      )}
      
      <div ref={messagesEndRef} className="h-2" />
    </div>
  );
}

// Subcomponent to highlight searched text inside messages
function HighlightText({ text, highlight }: { text: string; highlight: string }) {
  if (!highlight.trim()) return <span>{text}</span>;
  const parts = text.split(new RegExp(`(${escapeRegExp(highlight)})`, 'gi'));
  return (
    <span>
      {parts.map((part, i) => 
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark key={i} className="bg-amber-300 dark:bg-amber-500/50 text-slate-900 rounded-xs px-0.5">{part}</mark>
        ) : (
          part
        )
      )}
    </span>
  );
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
