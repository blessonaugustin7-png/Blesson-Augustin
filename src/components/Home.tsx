import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, Settings as SettingsIcon, LogOut, MessageSquare, 
  Sparkles, User, Bell, BellOff, Volume2, VolumeX, 
  Menu, ShieldAlert, Sparkle, SearchCode, SearchX, X, Plus
} from 'lucide-react';
import { 
  getOrCreateChat, 
  subscribeToUserChats, 
  subscribeToUsers, 
  subscribeToMessages, 
  sendMessage, 
  setTypingState, 
  markMessagesAsSeen
} from '../chat';
import { UserProfile, ChatSession, Message } from '../types';

import ChatList from './ChatList';
import ChatHeader from './ChatHeader';
import MessageFeed from './MessageFeed';
import ChatInput from './ChatInput';
import NewChatModal from './NewChatModal';

interface HomeProps {
  profile: UserProfile;
  onLogout: () => void;
  onOpenSettings: () => void;
  onAddToast: (text: string, type: 'success' | 'error' | 'info') => void;
}

// Sleek high-quality browser synthesized audio engine
const playBeep = (freq = 800, type: OscillatorType = 'sine', duration = 0.08) => {
  const soundEnabled = localStorage.getItem('zingo_sound_enabled') !== 'false';
  if (!soundEnabled) return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    console.error("Audio synth error:", e);
  }
};

export default function Home({ profile, onLogout, onOpenSettings, onAddToast }: HomeProps) {
  // Lists
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  
  // Selection
  const [activeChat, setActiveChat] = useState<ChatSession | null>(null);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [receiverProfile, setReceiverProfile] = useState<UserProfile | null>(null);
  
  // UI states
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [mobileView, setMobileView] = useState<'sidebar' | 'chat'>('sidebar');
  
  // Modals & Toolbar States
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [isChatMuted, setIsChatMuted] = useState(() => {
    return localStorage.getItem('zingo_sound_enabled') === 'false';
  });
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  
  const typingTimeoutRef = useRef<{ [chatId: string]: NodeJS.Timeout }>({});
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // 1. Subscribe to active chats for the current user
  useEffect(() => {
    const unsubscribe = subscribeToUserChats(profile.uid, (loadedChats) => {
      setChats(loadedChats);
      
      // Keep active chat metadata updated if it's selected
      if (activeChat) {
        const updatedActive = loadedChats.find(c => c.id === activeChat.id);
        if (updatedActive) {
          setActiveChat(updatedActive);
        }
      }
    });
    return () => unsubscribe();
  }, [profile.uid, activeChat?.id]);

  // 2. Subscribe to user database to sync profiles, statuses, usernames
  useEffect(() => {
    const unsubscribe = subscribeToUsers((loadedUsers) => {
      setUsers(loadedUsers);
      
      // Update receiver profile details if a chat is active
      if (receiverProfile) {
        const updatedReceiver = loadedUsers.find(u => u.uid === receiverProfile.uid);
        if (updatedReceiver) {
          setReceiverProfile(updatedReceiver);
        }
      }
    });
    return () => unsubscribe();
  }, [receiverProfile?.uid]);

  // 3. Subscribe to messages when active chat changes
  useEffect(() => {
    if (!activeChat) {
      setChatMessages([]);
      return;
    }

    const unsubscribe = subscribeToMessages(activeChat.id, (messages) => {
      // Check if a new message has been received (length increased and last message sender is NOT me!)
      if (messages.length > 0) {
        const lastMsg = messages[messages.length - 1];
        if (lastMsg.senderId !== profile.uid) {
          // Play a nice crisp double-beep alert for receiving messages
          playBeep(700, 'sine', 0.05);
          setTimeout(() => playBeep(950, 'sine', 0.04), 60);
        }
      }
      setChatMessages(messages);
      
      // Mark received messages as seen
      markMessagesAsSeen(activeChat.id, profile.uid);
    });

    return () => unsubscribe();
  }, [activeChat?.id, profile.uid]);

  // 4. Trigger typing status update on other participant side
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    
    if (!activeChat) return;

    // Trigger typing state = true
    setTypingState(activeChat.id, profile.uid, true);

    // Debounce: clear typing indicator after 2.5 seconds of silence
    if (typingTimeoutRef.current[activeChat.id]) {
      clearTimeout(typingTimeoutRef.current[activeChat.id]);
    }

    typingTimeoutRef.current[activeChat.id] = setTimeout(() => {
      setTypingState(activeChat.id, profile.uid, false);
    }, 2500);
  };

  // 5. Send message action
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChat || !receiverProfile) return;

    const messageToSend = inputText.trim();
    setInputText('');

    // Instant clear typing state on send
    if (typingTimeoutRef.current[activeChat.id]) {
      clearTimeout(typingTimeoutRef.current[activeChat.id]);
    }
    await setTypingState(activeChat.id, profile.uid, false);

    // Play a nice sleek upward beep alert for sending messages
    playBeep(850, 'sine', 0.08);

    try {
      await sendMessage(activeChat.id, messageToSend, profile.uid, receiverProfile.uid);
    } catch (err) {
      console.error("Failed to send message:", err);
      onAddToast("Failed to deliver message.", "error");
    }
  };

  // 6. Handle starting/opening a chat session
  const handleSelectUser = async (user: UserProfile) => {
    setIsNewChatOpen(false);
    
    try {
      const chat = await getOrCreateChat(profile.uid, user.uid);
      setReceiverProfile(user);
      setActiveChat(chat);
      setMobileView('chat');
      setChatSearchOpen(false);
      setChatSearchQuery('');
    } catch (err) {
      console.error("Error creating/opening chat session:", err);
      onAddToast("Failed to open chat session.", "error");
    }
  };

  // 7. Auto-scroll chat view to the bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, activeChat?.id]);

  // Determine if other participant is typing in the active chat
  const isOtherParticipantTyping = activeChat && receiverProfile && activeChat.typing?.[receiverProfile.uid] === true;

  // Toggle Mute Sound Preferences
  const handleToggleMute = () => {
    const nextVal = !isChatMuted;
    setIsChatMuted(nextVal);
    localStorage.setItem('zingo_sound_enabled', String(!nextVal));
    onAddToast(nextVal ? "Sound alerts muted" : "Sound alerts active", "info");
  };

  const handleClearChatHistory = () => {
    onAddToast("Conversation view cleared locally", "success");
    setChatMessages([]);
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden font-sans transition-colors duration-300">
      
      {/* LEFT/SIDEBAR PANEL GRID */}
      <div 
        id="sidebar-panel"
        className={`w-full md:w-80 lg:w-96 flex flex-col border-r border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 transition-all duration-300 relative ${
          mobileView === 'chat' ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Sidebar Header - Compact Top App Bar */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-2.5">
            <div 
              style={{ backgroundColor: profile.avatarColor }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-sans font-bold shadow-sm shrink-0"
            >
              {profile.username?.charAt(0).toUpperCase()}
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-[15px] leading-none truncate max-w-[120px]">
              {profile.username}
            </h4>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                const searchInput = document.getElementById('input-sidebar-search');
                if (searchInput) searchInput.focus();
              }}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full transition cursor-pointer"
              title="Search"
            >
              <Search size={18} />
            </button>
            <button
              onClick={onOpenSettings}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full transition cursor-pointer"
              title="Settings"
            >
              <SettingsIcon size={18} />
            </button>
          </div>
        </div>

        {/* User Search Input Filter - Smaller Rounded with softer shadow */}
        <div className="px-3 py-1.5 bg-white dark:bg-slate-900">
          <div className="relative shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none rounded-full">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="input-sidebar-search"
              type="text"
              placeholder="Search..."
              value={sidebarSearchQuery}
              onChange={(e) => setSidebarSearchQuery(e.target.value)}
              className="w-full pl-8 pr-4 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/50 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500/30 text-[13px] text-slate-900 dark:text-white transition placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>
        </div>

        {/* Dynamic chat lists/results list container */}
        <ChatList 
          chats={chats}
          users={users}
          profile={profile}
          activeChatId={activeChat?.id}
          onSelectChat={(chat, otherUser) => {
            setReceiverProfile(otherUser);
            setActiveChat(chat);
            setMobileView('chat');
            setChatSearchOpen(false);
            setChatSearchQuery('');
          }}
          searchQuery={sidebarSearchQuery}
        />
      </div>

      {/* RIGHT/ACTIVE CHAT PANEL STAGE */}
      <div 
        id="chat-stage"
        className={`flex-1 flex flex-col bg-slate-50 dark:bg-slate-950/40 transition-all duration-300 relative ${
          mobileView === 'sidebar' ? 'hidden md:flex' : 'flex'
        }`}
      >
        <AnimatePresence mode="wait">
          {activeChat && receiverProfile ? (
            <motion.div
              key={activeChat.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col h-full"
            >
              {/* Active Chat Header */}
              <ChatHeader 
                receiverProfile={receiverProfile}
                onBack={() => setMobileView('sidebar')}
                isMuted={isChatMuted}
                onToggleMute={handleToggleMute}
                onClearChat={handleClearChatHistory}
                onSearchToggle={() => setChatSearchOpen(!chatSearchOpen)}
              />

              {/* Collapsable In-chat search panel */}
              <AnimatePresence>
                {chatSearchOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="bg-slate-100/65 dark:bg-slate-850 px-4 py-3.5 border-b border-slate-150/40 dark:border-slate-800/60 backdrop-blur-sm flex items-center gap-3"
                  >
                    <SearchCode size={16} className="text-purple-500 shrink-0" />
                    <input
                      type="text"
                      placeholder="Search for messages in current channel..."
                      value={chatSearchQuery}
                      onChange={(e) => setChatSearchQuery(e.target.value)}
                      className="flex-1 bg-transparent border-none text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-0 placeholder-slate-400 dark:placeholder-slate-500"
                      autoFocus
                    />
                    {chatSearchQuery && (
                      <button
                        onClick={() => setChatSearchQuery('')}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Message Feed Stage */}
              <MessageFeed 
                messages={chatMessages}
                profile={profile}
                receiverProfile={receiverProfile}
                isOtherTyping={isOtherParticipantTyping}
                messagesEndRef={messagesEndRef}
                searchQuery={chatSearchQuery}
              />

              {/* Message Typing Form Footer */}
              <ChatInput 
                text={inputText}
                onChange={handleInputChange}
                onSubmit={handleSendMessage}
              />
            </motion.div>
          ) : (
            // ZERO STATE Welcome Board
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="max-w-md p-8 bg-white/90 dark:bg-slate-900/95 border border-slate-100/60 dark:border-slate-800 rounded-[24px] shadow-2xl relative overflow-hidden transition-colors duration-300">
                {/* Glow ring */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-purple-500/10 rounded-full blur-xl"></div>
                
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center mx-auto mb-6 relative shadow-md">
                  <MessageSquare size={30} />
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse"></span>
                </div>

                <h2 className="text-2xl font-sans font-bold text-slate-900 dark:text-white">Start a safe conversation</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2.5 leading-relaxed font-sans">
                  Zingo Chat is an isolated modern client messaging framework. Start typing names in the contact discovery tray to initiate premium real-time channels instantly.
                </p>

                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-center gap-4 text-[10px] font-mono text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Sparkle size={12} className="text-purple-500" />
                    <span>Dynamic Sync</span>
                  </div>
                  <div className="w-1.5 h-1.5 bg-slate-200 dark:bg-slate-850 rounded-full"></div>
                  <div className="flex items-center gap-1.5">
                    <Sparkle size={12} className="text-purple-500" />
                    <span>Checkmarks</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Universal Floating Action Button for New Chat */}
      <motion.button
        id="btn-global-fab-new"
        onClick={() => setIsNewChatOpen(true)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`fixed bottom-[20px] right-[20px] w-14 h-14 bg-purple-600 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all z-40 cursor-pointer ripple-btn ${
          mobileView === 'chat' ? 'hidden md:flex' : 'flex'
        }`}
        title="New Chat Session"
      >
        <Plus size={26} />
      </motion.button>

      {/* Floating peer explorer modal dial */}
      <AnimatePresence>
        {isNewChatOpen && (
          <NewChatModal 
            currentUid={profile.uid}
            onClose={() => setIsNewChatOpen(false)}
            onSelectUser={handleSelectUser}
            onAddToast={onAddToast}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
