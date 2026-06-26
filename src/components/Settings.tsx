import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, LogOut, ShieldCheck, User, Moon, Sun, Loader2, Save, Sparkles, 
  KeyRound, Bell, EyeOff, HelpCircle, Info, Copy, Check, Volume2, 
  VolumeX, Laptop, ArrowLeft, ChevronRight, Shield
} from 'lucide-react';
import { updateUsername, updatePassword, logoutUser, deleteAccount } from '../auth';
import { UserProfile } from '../types';

interface SettingsProps {
  profile: UserProfile;
  onProfileUpdate: (updated: UserProfile) => void;
  onClose: () => void;
  onLogout: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onAddToast: (text: string, type: 'success' | 'error' | 'info') => void;
}

type SettingSection = 'profile' | 'appearance' | 'security' | 'notifications' | 'privacy' | 'help' | 'about' | 'logout';

export default function Settings({ 
  profile, 
  onProfileUpdate, 
  onClose, 
  onLogout,
  isDarkMode,
  onToggleDarkMode,
  onAddToast
}: SettingsProps) {
  // Navigation tabs / categories
  const [activeSection, setActiveSection] = useState<SettingSection>('profile');
  
  // Mobile master-detail sub-view selector: 'menu' shows list, 'detail' shows current form
  const [mobileSubView, setMobileSubView] = useState<'menu' | 'detail'>('menu');
  
  // States for Profile section
  const [username, setUsername] = useState(profile.username);
  const [usernameLoading, setUsernameLoading] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  // States for Security section
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // States for Appearance section
  const [useSystemTheme, setUseSystemTheme] = useState(() => {
    return localStorage.getItem('zingo_system_theme') === 'true';
  });

  // States for Notifications section
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('zingo_sound_enabled');
    return saved ? saved === 'true' : true;
  });
  const [toastEnabled, setToastEnabled] = useState(() => {
    const saved = localStorage.getItem('zingo_toasts_enabled');
    return saved ? saved === 'true' : true;
  });

  // States for Privacy section
  const [incognitoMode, setIncognitoMode] = useState(() => {
    const saved = localStorage.getItem('zingo_incognito');
    return saved === 'true';
  });

  // Copy UID helper
  const handleCopyUid = () => {
    navigator.clipboard.writeText(profile.uid);
    setCopiedUid(true);
    onAddToast("UID copied to clipboard", "success");
    setTimeout(() => setCopiedUid(false), 2000);
  };

  // Profile Username update action
  const handleUpdateUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || username.trim() === profile.username) return;

    const isValid = username.trim().length >= 3 && username.trim().length <= 20 && /^[a-zA-Z0-9_]+$/.test(username);
    if (!isValid) {
      onAddToast("Username must be 3-20 characters (alphanumeric or underscores only).", "error");
      return;
    }

    setUsernameLoading(true);

    try {
      await updateUsername(profile.uid, username.trim());
      const updatedProfile = { 
        ...profile, 
        username: username.trim(),
        updatedAt: new Date().toISOString()
      };
      onProfileUpdate(updatedProfile);
      onAddToast("Username updated successfully.", "success");
    } catch (err: any) {
      console.error(err);
      onAddToast(err.message || 'Failed to update username.', "error");
    } finally {
      setUsernameLoading(false);
    }
  };

  // Share profile helper
  const handleShareProfile = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Zingo Chat - ${profile.username}`,
          text: `Chat with me on Zingo Chat! My username is ${profile.username}.`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`Zingo Chat - ${profile.username}`);
        onAddToast("Profile link copied to clipboard", "success");
      }
    } catch (err) {
      console.error("Error sharing profile:", err);
    }
  };

  // Delete account action
  const [deleteLoading, setDeleteLoading] = useState(false);
  const handleDeleteAccount = async () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete your account? This action is permanent and cannot be undone. All your data will be erased."
    );
    if (!confirmDelete) return;

    setDeleteLoading(true);
    try {
      await deleteAccount(profile.uid);
      onAddToast("Account deleted successfully.", "success");
      onLogout();
    } catch (err: any) {
      console.error(err);
      let errMsg = 'Failed to delete account. Please log out and back in to authenticate re-entry.';
      if (err.code === 'auth/requires-recent-login') {
        errMsg = 'Requires recent authentication. Please log out and log in again to delete your account.';
      }
      onAddToast(errMsg, "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Security password update action
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    if (password.length < 6) {
      onAddToast("Password must be at least 6 characters.", "error");
      return;
    }

    if (password !== confirmPassword) {
      onAddToast("Passwords do not match.", "error");
      return;
    }

    setPasswordLoading(true);

    try {
      await updatePassword(password);
      onAddToast("Password changed successfully!", "success");
      setPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error(err);
      let errMsg = 'Failed to change password. Please log out and back in to authenticate re-entry.';
      if (err.code === 'auth/requires-recent-login') {
        errMsg = 'Requires recent authentication. Please log out and log in again to change password.';
      }
      onAddToast(errMsg, "error");
    } finally {
      setPasswordLoading(false);
    }
  };

  // Appearance system theme toggle
  const handleToggleSystemTheme = () => {
    const nextState = !useSystemTheme;
    setUseSystemTheme(nextState);
    localStorage.setItem('zingo_system_theme', String(nextState));
    
    if (nextState) {
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (systemPrefersDark !== isDarkMode) {
        onToggleDarkMode();
      }
      onAddToast("Synced theme with operating system preference", "info");
    } else {
      onAddToast("System preference theme unsynced", "info");
    }
  };

  // Listen to system prefers-color-scheme if enabled
  useEffect(() => {
    if (!useSystemTheme) return;
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      const systemPrefersDark = e.matches;
      if (systemPrefersDark !== isDarkMode) {
        onToggleDarkMode();
      }
    };

    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, [useSystemTheme, isDarkMode, onToggleDarkMode]);

  // Notifications togglers
  const handleToggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    localStorage.setItem('zingo_sound_enabled', String(nextVal));
    onAddToast(nextVal ? "Sound alerts enabled" : "Sound alerts muted", "info");
  };

  const handleToggleToast = () => {
    const nextVal = !toastEnabled;
    setToastEnabled(nextVal);
    localStorage.setItem('zingo_toasts_enabled', String(nextVal));
    onAddToast(nextVal ? "In-app notifications enabled" : "In-app notifications disabled", "info");
  };

  // Privacy incognito toggler
  const handleToggleIncognito = () => {
    const nextVal = !incognitoMode;
    setIncognitoMode(nextVal);
    localStorage.setItem('zingo_incognito', String(nextVal));
    onAddToast(nextVal ? "Incognito active (Online badge hidden)" : "Incognito inactive", "info");
  };

  // Logout action
  const handleLogoutClick = async () => {
    const confirmLogout = window.confirm("Are you sure you want to log out?");
    if (!confirmLogout) return;
    try {
      await logoutUser(profile.uid);
      onAddToast("Log out successful", "info");
      onLogout();
    } catch (err) {
      console.error(err);
      onAddToast("Failed to logout.", "error");
    }
  };

  const initial = profile.username ? profile.username.charAt(0).toUpperCase() : '?';

  // Settings Category configuration
  const categories: { key: SettingSection; label: string; icon: React.ReactNode; desc: string }[] = [
    { key: 'profile', label: 'My Profile', icon: <User size={18} />, desc: 'Configure identity credentials' },
    { key: 'appearance', label: 'Appearance', icon: isDarkMode ? <Moon size={18} /> : <Sun size={18} />, desc: 'Switch themes and layouts' },
    { key: 'security', label: 'Security & Keys', icon: <KeyRound size={18} />, desc: 'Update account password' },
    { key: 'notifications', label: 'Notifications', icon: <Bell size={18} />, desc: 'Manage sounds & alerts' },
    { key: 'privacy', label: 'Privacy Control', icon: <EyeOff size={18} />, desc: 'Control visibility toggles' },
    { key: 'help', label: 'Support & FAQs', icon: <HelpCircle size={18} />, desc: 'Search help documentation' },
    { key: 'about', label: 'About Zingo', icon: <Info size={18} />, desc: 'Check version & licensing' },
    { key: 'logout', label: 'Sign Out', icon: <LogOut size={18} />, desc: 'Log out of current session' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      id="settings-backdrop" 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-2 sm:p-4"
    >
      <motion.div
        id="settings-modal"
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl md:rounded-[24px] overflow-hidden shadow-2xl flex flex-col md:flex-row h-[90vh] md:h-[80vh] max-h-[800px] transition-all duration-300 relative"
      >
        
        {/* MOBILE MASTER VIEW (CATEGORIES LIST) */}
        <div className={`w-full md:w-80 border-r border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 md:p-5 flex flex-col justify-between shrink-0 overflow-y-auto ${
          mobileSubView === 'detail' ? 'hidden md:flex' : 'flex'
        }`}>
          <div className="space-y-4">
            
            {/* Header with Title and Close action */}
            <div className="flex items-center justify-between pb-2 md:pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl">
                  <ShieldCheck size={20} />
                </span>
                <h3 className="text-lg md:text-xl font-sans font-bold text-slate-900 dark:text-white leading-tight">Settings</h3>
              </div>
              
              {/* Close Button for mobile categories menu */}
              <button
                id="btn-close-settings-mobile"
                onClick={onClose}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full md:hidden transition ripple-btn cursor-pointer"
                aria-label="Close Settings"
              >
                <X size={20} />
              </button>
            </div>

            {/* Profile Card (Smaller and Cleaner) */}
            <div className="p-3 bg-white dark:bg-slate-850 border border-slate-100 dark:border-slate-800/80 rounded-xl flex items-center gap-3 shadow-xs">
              <div 
                style={{ backgroundColor: profile.avatarColor }}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold font-sans shadow-sm shrink-0"
              >
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{profile.username}</h4>
                <p className="text-[9px] font-mono text-slate-400 dark:text-slate-500 truncate mt-0.5">UID: {profile.uid.substring(0, 12)}...</p>
              </div>
            </div>

            {/* Categories Navigation Cards List */}
            <nav className="space-y-1">
              {categories.filter(c => c.key !== 'logout').map((cat) => {
                const isSelected = activeSection === cat.key;
                
                return (
                  <button
                    key={cat.key}
                    onClick={() => {
                      setActiveSection(cat.key);
                      setMobileSubView('detail'); // Slide to details view on mobile
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-all duration-200 border cursor-pointer ripple-btn ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-500/10 font-medium'
                        : 'hover:bg-purple-50/50 dark:hover:bg-purple-950/10 border-transparent text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={isSelected ? "text-white" : "text-purple-600 dark:text-purple-400"}>
                        {cat.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold leading-none mb-1">{cat.label}</p>
                        <p className={`text-[10px] truncate ${
                          isSelected ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                        }`}>
                          {cat.desc}
                        </p>
                      </div>
                    </div>
                    
                    {/* Tiny Chevron indicator on list items */}
                    <ChevronRight size={14} className={`shrink-0 ${isSelected ? 'text-white' : 'text-slate-350 dark:text-slate-600'}`} />
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-6 space-y-4">
            <button
              onClick={handleLogoutClick}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer ripple-btn bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20"
            >
              <LogOut size={16} />
              <span className="text-xs font-bold">Log Out</span>
            </button>

            <p className="hidden md:block text-[9px] font-mono text-center text-slate-400 dark:text-slate-500">
              Zingo Chat Engine • v2.1 • secure
            </p>
          </div>
        </div>

        {/* MOBILE & DESKTOP DETAILS VIEW (CARD DETAILS PORT) */}
        <div className={`flex-1 flex flex-col justify-between bg-white dark:bg-slate-900 overflow-hidden ${
          mobileSubView === 'menu' ? 'hidden md:flex' : 'flex'
        }`}>
          
          {/* Header Toolbar (Features beautiful Back controls for mobile) */}
          <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-850">
            <div className="flex items-center gap-3">
              
              {/* Back Button on Mobile */}
              <button
                id="btn-back-settings-menu"
                onClick={() => setMobileSubView('menu')}
                className="p-2 -ml-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full md:hidden transition ripple-btn cursor-pointer"
                aria-label="Back to menu"
              >
                <ArrowLeft size={18} />
              </button>
              
              <div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-purple-600 dark:text-purple-400 font-bold">Preferences Panel</p>
                <h4 className="text-sm font-sans font-bold text-slate-900 dark:text-white mt-0.5 leading-none capitalize">
                  {activeSection.replace('-', ' ')} Settings
                </h4>
              </div>
            </div>
            
            {/* Close Button for desktop modal */}
            <button
              id="btn-close-settings-desktop"
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full transition ripple-btn cursor-pointer hidden md:block"
              aria-label="Close"
            >
              <X size={20} />
            </button>

            {/* Direct Close Button for mobile details too so they can leave immediately */}
            <button
              id="btn-direct-close-mobile-details"
              onClick={onClose}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full transition ripple-btn cursor-pointer md:hidden"
              aria-label="Exit settings"
            >
              <X size={18} />
            </button>
          </div>

          {/* Active section setting fields (Scrolls correctly) */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col space-y-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.12 }}
                className="space-y-4"
              >
                {/* 1. PROFILE SECTION CARD */}
                {activeSection === 'profile' && (
                  <div className="space-y-4">
                    <div className="p-4 border border-slate-100 dark:border-slate-800/80 rounded-xl bg-slate-50/20 dark:bg-slate-900/10 space-y-4">
                      <h5 className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Identity Details</h5>
                      
                      <form onSubmit={handleUpdateUsername} className="space-y-4">
                        <div>
                          <label htmlFor="settings-username" className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 font-bold">
                            Update Username
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              id="settings-username"
                              type="text"
                              required
                              value={username}
                              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                              placeholder="new_username"
                              className="flex-1 px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs text-slate-900 dark:text-white transition"
                            />
                            <button
                              id="btn-save-username"
                              type="submit"
                              disabled={usernameLoading || username.trim() === profile.username}
                              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-purple-500/10 shrink-0 ripple-btn"
                            >
                              {usernameLoading ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Save size={14} />
                              )}
                              <span>Save Changes</span>
                            </button>
                          </div>
                        </div>
                      </form>

                      {/* Copy unique UID card */}
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60">
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 font-bold">
                          My Unique User ID (UID)
                        </label>
                        <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
                          <span className="text-[11px] font-mono text-slate-700 dark:text-slate-200 select-all truncate max-w-[200px] sm:max-w-xs">{profile.uid}</span>
                          <button
                            type="button"
                            onClick={handleCopyUid}
                            className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 rounded-lg transition cursor-pointer ripple-btn ripple-dark"
                            title="Copy UID"
                          >
                            {copiedUid ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                          </button>
                        </div>
                      </div>

                      {/* Share Profile */}
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60">
                        <button
                          type="button"
                          onClick={handleShareProfile}
                          className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-sm ripple-btn"
                        >
                          <Sparkles size={14} className="text-purple-500" />
                          <span>Share My Profile</span>
                        </button>
                      </div>
                    </div>

                    {/* Delete Account Section */}
                    <div className="p-4 border border-rose-100 dark:border-rose-900/50 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 space-y-4 mt-8">
                      <div>
                        <h5 className="text-[11px] font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 font-bold mb-1">Danger Zone</h5>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          Permanently delete your Zingo Chat account and erase all your data. This action cannot be undone.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDeleteAccount}
                        disabled={deleteLoading}
                        className="w-full py-2.5 bg-rose-100 dark:bg-rose-900/30 hover:bg-rose-200 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 disabled:opacity-50 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer ripple-btn border border-rose-200 dark:border-rose-800/50"
                      >
                        {deleteLoading ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
                        <span>Delete Account</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. APPEARANCE SECTION CARD */}
                {activeSection === 'appearance' && (
                  <div className="space-y-4">
                    <div className="p-4 border border-slate-100 dark:border-slate-800/80 rounded-xl bg-slate-50/20 dark:bg-slate-900/10 space-y-4">
                      <h5 className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Interface Styling</h5>
                      
                      {/* Dark mode manual toggle (highly clickable) */}
                      <div 
                        onClick={() => !useSystemTheme && onToggleDarkMode()}
                        className={`flex items-center justify-between py-1 px-2 rounded-xl transition cursor-pointer ${useSystemTheme ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100/50 dark:hover:bg-slate-800/30'}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-purple-100/60 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400' : 'bg-amber-100 text-amber-600'}`}>
                            {isDarkMode ? <Moon size={16} /> : <Sun size={16} />}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">Dark Mode</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">High-contrast slate black theme</p>
                          </div>
                        </div>
                        <button
                          id="btn-toggle-dark"
                          type="button"
                          disabled={useSystemTheme}
                          className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-300 ease-in-out cursor-pointer pointer-events-none ${
                            isDarkMode ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <div
                            className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                              isDarkMode ? 'translate-x-4.5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Sync with Operating System (highly clickable) */}
                      <div 
                        onClick={handleToggleSystemTheme}
                        className="flex items-center justify-between py-1 px-2 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition cursor-pointer border-t border-slate-100 dark:border-slate-800/60 pt-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-xl">
                            <Laptop size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">Match System Preferences</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Sync with operating system setting</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-300 ease-in-out cursor-pointer pointer-events-none ${
                            useSystemTheme ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <div
                            className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                              useSystemTheme ? 'translate-x-4.5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. SECURITY SECTION CARD */}
                {activeSection === 'security' && (
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <div className="p-4 border border-slate-100 dark:border-slate-800/80 rounded-xl bg-slate-50/20 dark:bg-slate-900/10 space-y-4">
                      <h5 className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Access Key</h5>
                      
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <label htmlFor="settings-password" className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 font-bold">New Password</label>
                          <input
                            id="settings-password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min 6 characters"
                            className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs text-slate-900 dark:text-white transition"
                          />
                        </div>
                        <div>
                          <label htmlFor="settings-confirm-password" className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 font-bold">Confirm Password</label>
                          <input
                            id="settings-confirm-password"
                            type="password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-type password"
                            className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs text-slate-900 dark:text-white transition"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          id="btn-update-pwd"
                          type="submit"
                          disabled={passwordLoading || !password}
                          className="w-full sm:w-auto px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-purple-500/10 ripple-btn"
                        >
                          {passwordLoading ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <KeyRound size={14} />
                          )}
                          <span>Change Security Key</span>
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* 4. NOTIFICATIONS SECTION CARD */}
                {activeSection === 'notifications' && (
                  <div className="space-y-4">
                    <div className="p-4 border border-slate-100 dark:border-slate-800/80 rounded-xl bg-slate-50/20 dark:bg-slate-900/10 space-y-4">
                      <h5 className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Audio & Alerts</h5>
                      
                      {/* Message sound alerts (highly clickable) */}
                      <div 
                        onClick={handleToggleSound}
                        className="flex items-center justify-between py-1 px-2 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-150 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl">
                            {soundEnabled ? <Volume2 size={16} className="text-purple-600 dark:text-purple-400" /> : <VolumeX size={16} />}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">Audio Sound Alerts</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Play delicate beep sound on message receipt</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-300 ease-in-out cursor-pointer pointer-events-none ${
                            soundEnabled ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <div
                            className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                              soundEnabled ? 'translate-x-4.5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Toast popup notifications (highly clickable) */}
                      <div 
                        onClick={handleToggleToast}
                        className="flex items-center justify-between py-1 px-2 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition cursor-pointer border-t border-slate-100 dark:border-slate-800/60 pt-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-150 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl">
                            <Bell size={16} className={toastEnabled ? "text-purple-600 dark:text-purple-400" : ""} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">In-app Toast Alerts</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Toggle floating screen HUD message notifications</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-300 ease-in-out cursor-pointer pointer-events-none ${
                            toastEnabled ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <div
                            className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                              toastEnabled ? 'translate-x-4.5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. PRIVACY SECTION CARD */}
                {activeSection === 'privacy' && (
                  <div className="space-y-4">
                    <div className="p-4 border border-slate-100 dark:border-slate-800/80 rounded-xl bg-slate-50/20 dark:bg-slate-900/10 space-y-4">
                      <h5 className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">Security & Visibility</h5>
                      
                      {/* Incognito mode toggler (highly clickable) */}
                      <div 
                        onClick={handleToggleIncognito}
                        className="flex items-center justify-between py-1 px-2 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl bg-slate-150 dark:bg-slate-800 ${incognitoMode ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500'}`}>
                            <EyeOff size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">Incognito Mode</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Hide your active status. You will always appear offline</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-300 ease-in-out cursor-pointer pointer-events-none ${
                            incognitoMode ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <div
                            className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                              incognitoMode ? 'translate-x-4.5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. HELP SECTION CARD */}
                {activeSection === 'help' && (
                  <div className="space-y-3">
                    <div className="p-3.5 border border-slate-100 dark:border-slate-850 rounded-xl space-y-1 hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">How is Zingo secure?</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                        Zingo utilizes Firestore databases coupled with Firebase Authentication. Every conversation document is private and isolated to the sorted participant UIDs.
                      </p>
                    </div>
                    
                    <div className="p-3.5 border border-slate-100 dark:border-slate-850 rounded-xl space-y-1 hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Why are some usernames unavailable?</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                        To maintain distinct communication channels, all usernames must be unique, contain 3-20 characters, and exclude special characters or space gaps.
                      </p>
                    </div>

                    <div className="p-3.5 border border-slate-100 dark:border-slate-850 rounded-xl space-y-1 hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Can I change my avatar color?</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                        Avatar colors are dynamically randomized and securely generated on signup to ensure visually balanced contrasting interfaces.
                      </p>
                    </div>
                  </div>
                )}

                {/* 7. ABOUT SECTION CARD */}
                {activeSection === 'about' && (
                  <div className="space-y-4">
                    <div className="p-5 border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/20 dark:bg-slate-900/10 text-center space-y-3 shadow-xs">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-950/40 text-purple-600 rounded-xl flex items-center justify-center mx-auto shadow-sm">
                        <Sparkles size={20} className="animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Zingo ChatRedesign</h4>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-mono">Version 2.1.0 • production</p>
                      </div>
                      <p className="text-xs text-slate-550 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                        A gorgeous, secure, instant client messaging ecosystem built on modular React frameworks, utilizing persistent Cloud Storage channels.
                      </p>
                    </div>
                  </div>
                )}

                {/* 8. LOGOUT SECTION CARD */}
                {activeSection === 'logout' && (
                  <div className="space-y-4">
                    <div className="p-4 border border-rose-100 dark:border-rose-950/30 rounded-xl bg-rose-50/10 dark:bg-rose-950/5 space-y-4">
                      <div className="text-center space-y-1 max-w-sm mx-auto">
                        <p className="text-xs font-bold text-rose-950 dark:text-rose-100">Exit current session?</p>
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 leading-relaxed font-sans">
                          Logging out will clear active caching states. You will need to type your email and security password to authenticate entry next session.
                        </p>
                      </div>
                      <button
                        id="btn-logout-confirm"
                        onClick={handleLogoutClick}
                        className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-500/10 ripple-btn"
                      >
                        <LogOut size={14} />
                        <span>Log Out from Zingo</span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="pt-8 mt-auto">
              <button
                onClick={handleLogoutClick}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer ripple-btn bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20"
              >
                <LogOut size={16} />
                <span className="text-xs font-bold">Log Out</span>
              </button>
            </div>
          </div>

          {/* Persistent Save/Action indicator inside viewport */}
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
            <span className="flex items-center gap-1">
              <Shield size={12} className="text-purple-500" />
              <span>TLS connection secure</span>
            </span>
            <span>Channel Node active</span>
          </div>
        </div>

      </motion.div>
    </motion.div>
  );
}
