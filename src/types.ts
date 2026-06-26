export interface UserProfile {
  uid: string;
  username: string;
  usernameLower?: string;
  email?: string;
  status: 'online' | 'offline';
  lastSeen: string; // ISO date string
  avatarColor: string; // Tailwind color name or hex
  avatarLetter?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSession {
  id: string; // sorted combined UID1_UID2
  participantIds: string[];
  typing: { [userId: string]: boolean };
  lastMessage?: {
    text: string;
    senderId: string;
    timestamp: string;
    seen: boolean;
  };
  createdAt: string;
}

export interface Message {
  id: string;
  text: string;
  senderId: string;
  receiverId: string;
  timestamp: string; // ISO string
  seen: boolean;
  createdAt: string;
}
