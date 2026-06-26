import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatSession, UserProfile } from '../types';
import { MessageSquare, Check, CheckCheck, Smile, RefreshCw } from 'lucide-react';

interface ChatListProps {
  chats: ChatSession[];
  users: UserProfile[];
  profile: UserProfile;
  activeChatId?: string;
  onSelectChat: (chat: ChatSession, otherUser: UserProfile) => void;
  searchQuery: string;
  loading?: boolean;
}

export default function ChatList({
  chats,
  users,
  profile,
  activeChatId,
  onSelectChat,
  searchQuery,
  loading = false
}: ChatListProps) {
  
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const touchStartY = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (scrollContainerRef.current?.scrollTop === 0) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = 0;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === 0) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - touchStartY.current;
    
    if (diff > 0 && scrollContainerRef.current?.scrollTop === 0) {
      // Add resistance to the pull
      const resistance = diff > 80 ? 0.3 : 0.5;
      setPullDistance(Math.min(diff * resistance, 60));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 50) {
      setIsRefreshing(true);
      // Simulate refresh
      setTimeout(() => {
        setIsRefreshing(false);
        setPullDistance(0);
      }, 1000);
    } else {
      setPullDistance(0);
    }
    touchStartY.current = 0;
  };
  
  // Format dates/timestamps cleanly
  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    
    // Check if same day
    if (date.toDateString() === now.toDateString()) {
      let hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      return `${hours}:${minutes} ${ampm}`;
    }
    
    // Yesterday
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    
    // Otherwise show date
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Filter chats by search query based on other participant's username
  const filteredChats = chats.filter((chat) => {
    const otherParticipantId = chat.participantIds.find(id => id !== profile.uid);
    const otherUser = users.find(u => u.uid === otherParticipantId);
    if (!otherUser) return false;
    return otherUser.username.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3.5 p-3 rounded-2xl animate-pulse">
            <div className="w-12 h-12 bg-slate-200 dark:bg-slate-800 rounded-full shrink-0" />
            <div className="flex-1 space-y-2 min-w-0">
              <div className="flex justify-between">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-10" />
              </div>
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div 
      className="flex-1 overflow-y-auto px-2 py-1 space-y-1 relative"
      ref={scrollContainerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull to Refresh Indicator */}
      <div 
        className="flex items-center justify-center overflow-hidden transition-all duration-300"
        style={{ 
          height: isRefreshing ? '40px' : `${pullDistance}px`,
          opacity: pullDistance > 10 || isRefreshing ? 1 : 0
        }}
      >
        <RefreshCw 
          size={18} 
          className={`text-purple-500 ${isRefreshing ? 'animate-spin' : ''}`}
          style={{ transform: `rotate(${pullDistance * 3}deg)` }}
        />
      </div>

      {filteredChats.length === 0 ? (
        <div className="text-center py-12 px-6 flex flex-col items-center justify-center">
          <div className="w-12 h-12 bg-purple-55 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
            <MessageSquare size={22} />
          </div>
          <h4 className="text-sm font-sans font-semibold text-slate-900 dark:text-white">
            {searchQuery ? "No matching conversations" : "No active chats yet"}
          </h4>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-[210px] mx-auto mt-1.5 leading-relaxed">
            {searchQuery 
              ? "Try typing another search term to find active channels." 
              : "Start an encrypted, fast 1-to-1 conversation below!"}
          </p>
        </div>
      ) : (
        filteredChats.map((chat) => {
          const otherParticipantId = chat.participantIds.find(id => id !== profile.uid);
          const otherUser = users.find(u => u.uid === otherParticipantId);
          if (!otherUser) return null;

          const isSelected = activeChatId === chat.id;
          const isTyping = chat.typing?.[otherUser.uid] === true;
          const isUnread = chat.lastMessage && chat.lastMessage.senderId !== profile.uid && !chat.lastMessage.seen;

          return (
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.05}
              key={chat.id}
              id={`chat-item-${chat.id}`}
              onClick={() => onSelectChat(chat, otherUser)}
              className={`w-full flex items-center gap-3 px-3 py-1.5 mb-1 rounded-[16px] transition-colors duration-200 text-left cursor-pointer relative group ripple-btn ${
                isSelected 
                  ? 'bg-purple-600 text-white shadow-sm' 
                  : 'hover:bg-purple-50/60 dark:hover:bg-purple-950/15 bg-transparent text-slate-800 dark:text-slate-200'
              }`}
            >
              {/* Profile Avatar with status ring */}
              <div 
                style={{ backgroundColor: otherUser.avatarColor }}
                className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white font-sans font-bold text-xl shadow-sm relative shrink-0"
              >
                {otherUser.username?.charAt(0).toUpperCase()}
                <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 ${
                  isSelected ? 'border-purple-600' : 'border-white dark:border-slate-900'
                } ${
                  otherUser.status === 'online' ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-slate-300 dark:bg-slate-600'
                }`} />
              </div>

              {/* Chat snippet block */}
              <div className="flex-1 min-w-0 pl-1">
                <div className="flex justify-between items-center mb-0.5">
                  <div className="flex flex-col min-w-0">
                    <p className={`text-[15px] font-bold truncate leading-tight ${
                      isSelected ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}>
                      {otherUser.username}
                    </p>
                    <p className={`text-[11px] font-medium leading-tight mt-0.5 ${
                      otherUser.status === 'online' 
                        ? (isSelected ? 'text-purple-200' : 'text-emerald-500')
                        : (isSelected ? 'text-purple-300/80' : 'text-slate-400')
                    }`}>
                      {otherUser.status === 'online' ? 'Online' : 'Offline'}
                    </p>
                  </div>
                  <span className={`text-[11px] font-medium shrink-0 ml-2 self-start ${
                    isSelected ? 'text-purple-200' : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    {chat.lastMessage ? formatTime(chat.lastMessage.timestamp) : ''}
                  </span>
                </div>
                
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  {isTyping ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[13px] font-medium animate-pulse ${
                        isSelected ? 'text-white/90' : 'text-purple-600 dark:text-purple-400'
                      }`}>
                        typing
                      </span>
                      <span className="flex gap-0.5 items-center mt-1">
                        <span className={`w-1 h-1 rounded-full animate-bounce ${isSelected ? 'bg-white' : 'bg-purple-500'}`} style={{ animationDelay: '0ms' }}></span>
                        <span className={`w-1 h-1 rounded-full animate-bounce ${isSelected ? 'bg-white' : 'bg-purple-500'}`} style={{ animationDelay: '150ms' }}></span>
                        <span className={`w-1 h-1 rounded-full animate-bounce ${isSelected ? 'bg-white' : 'bg-purple-500'}`} style={{ animationDelay: '300ms' }}></span>
                      </span>
                    </div>
                  ) : (
                    <p className={`text-[13px] leading-tight truncate pr-2 ${
                      isSelected 
                        ? 'text-purple-100' 
                        : isUnread 
                          ? 'font-semibold text-slate-900 dark:text-white' 
                          : 'text-slate-500 dark:text-slate-400'
                    }`}>
                      {chat.lastMessage ? (
                        <>
                          {chat.lastMessage.senderId === profile.uid ? 'You: ' : ''}
                          {chat.lastMessage.text}
                        </>
                      ) : (
                        <span className="italic opacity-60">No messages yet</span>
                      )}
                    </p>
                  )}

                  {/* Badges */}
                  <div className="flex items-center gap-1 shrink-0">
                    {chat.lastMessage && chat.lastMessage.senderId === profile.uid && !isUnread ? (
                      <span className={`shrink-0 ${isSelected ? 'text-purple-200' : 'text-slate-400'}`}>
                        {chat.lastMessage.seen ? (
                          <CheckCheck size={15} className="text-sky-400 dark:text-sky-400" />
                        ) : (
                          <Check size={15} />
                        )}
                      </span>
                    ) : null}
                    
                    {isUnread ? (
                      <span className="min-w-[20px] h-[20px] px-1.5 bg-purple-500 text-white text-[11px] font-sans font-bold rounded-full flex items-center justify-center shadow-sm">
                        1
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })
      )}
    </div>
  );
}
