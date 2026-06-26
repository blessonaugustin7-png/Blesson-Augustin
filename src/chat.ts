import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  getDocs,
  limit,
  writeBatch
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from './firebase';
import { ChatSession, Message, UserProfile } from './types';

/**
 * Searches users by username prefix or substring (case-insensitive on client side).
 */
export async function searchUsers(searchTerm: string, currentUid: string): Promise<UserProfile[]> {
  const cleanTerm = searchTerm.trim().toLowerCase();
  const usersRef = collection(db, 'users');
  
  // Fetch all users or do a prefix query. Since we want a robust search,
  // we'll query by prefix, but we can also fetch recent users and filter.
  // A prefix query works great in Firestore:
  const q = query(
    usersRef, 
    where('usernameLower', '>=', cleanTerm),
    where('usernameLower', '<=', cleanTerm + '\uf8ff')
  );
  
  const results: UserProfile[] = [];
  try {
    const querySnapshot = await getDocs(q);
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data() as UserProfile;
      if (data.uid !== currentUid) {
        results.push(data);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }

  // If we want a substring fallback, we can also query all or a larger set of users and filter in-memory
  // which is friendly for prototyping since Firestore queries are strict prefix only.
  // Let's combine prefix results with a lightweight fallback if results are low.
  if (results.length === 0 && cleanTerm.length >= 2) {
    const allQuery = query(usersRef, limit(100));
    try {
      const allSnapshot = await getDocs(allQuery);
      allSnapshot.forEach((docSnap) => {
        const data = docSnap.data() as UserProfile;
        if (
          data.uid !== currentUid && 
          data.username.toLowerCase().includes(cleanTerm) &&
          !results.some(u => u.uid === data.uid)
        ) {
          results.push(data);
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  }
  
  return results;
}

/**
 * Generates a stable unique chat ID for 1-to-1 conversation between two users.
 */
export function getChatId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join('_');
}

/**
 * Fetches or creates a chat session document for two participants.
 */
export async function getOrCreateChat(uid1: string, uid2: string): Promise<ChatSession> {
  const chatId = getChatId(uid1, uid2);
  const chatRef = doc(db, 'chats', chatId);
  let chatSnap;
  try {
    chatSnap = await getDoc(chatRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `chats/${chatId}`);
  }

  if (chatSnap.exists()) {
    return { id: chatSnap.id, ...chatSnap.data() } as ChatSession;
  }

  // Create new chat
  const now = new Date().toISOString();
  const newChat: Omit<ChatSession, 'id'> = {
    participantIds: [uid1, uid2],
    typing: {
      [uid1]: false,
      [uid2]: false
    },
    createdAt: now
  };

  try {
    await setDoc(chatRef, newChat);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}`);
  }

  return {
    id: chatId,
    ...newChat
  };
}

/**
 * Subscribes to the list of active chats for the current user.
 */
export function subscribeToUserChats(uid: string, callback: (chats: ChatSession[]) => void) {
  if (!auth.currentUser) {
    return () => {};
  }
  const chatsRef = collection(db, 'chats');
  const q = query(chatsRef, where('participantIds', 'array-contains', uid));

  return onSnapshot(q, (snapshot) => {
    const chats: ChatSession[] = [];
    snapshot.forEach((docSnap) => {
      chats.push({ id: docSnap.id, ...docSnap.data() } as ChatSession);
    });
    
    // Sort chats by lastMessage timestamp or createdAt desc
    chats.sort((a, b) => {
      const timeA = a.lastMessage?.timestamp || a.createdAt;
      const timeB = b.lastMessage?.timestamp || b.createdAt;
      return new Date(timeB).getTime() - new Date(timeA).getTime();
    });

    callback(chats);
  }, (error) => {
    if (!auth.currentUser) return;
    handleFirestoreError(error, OperationType.LIST, 'chats');
  });
}

/**
 * Subscribes to real-time updates of a list of users to display status/profiles.
 */
export function subscribeToUsers(callback: (users: UserProfile[]) => void) {
  if (!auth.currentUser) {
    return () => {};
  }
  const usersRef = collection(db, 'users');
  return onSnapshot(usersRef, (snapshot) => {
    const users: UserProfile[] = [];
    snapshot.forEach((docSnap) => {
      users.push(docSnap.data() as UserProfile);
    });
    callback(users);
  }, (error) => {
    if (!auth.currentUser) return;
    handleFirestoreError(error, OperationType.LIST, 'users');
  });
}

/**
 * Subscribes to real-time messages for a specific chat.
 */
export function subscribeToMessages(chatId: string, callback: (messages: Message[]) => void) {
  if (!auth.currentUser) {
    return () => {};
  }
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  const q = query(messagesRef, orderBy('createdAt', 'asc'));

  return onSnapshot(q, (snapshot) => {
    const messages: Message[] = [];
    snapshot.forEach((docSnap) => {
      messages.push({ id: docSnap.id, ...docSnap.data() } as Message);
    });
    callback(messages);
  }, (error) => {
    if (!auth.currentUser) return;
    handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`);
  });
}

/**
 * Sends a new chat message and updates the chat metadata.
 */
export async function sendMessage(chatId: string, text: string, senderId: string, receiverId: string): Promise<void> {
  const now = new Date().toISOString();
  
  // 1. Create message document in subcollection
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  const messageData: Omit<Message, 'id'> = {
    text: text.trim(),
    senderId,
    receiverId,
    timestamp: now,
    seen: false,
    createdAt: now
  };
  
  try {
    await addDoc(messagesRef, messageData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}/messages`);
  }

  // 2. Update parent chat with the last message preview
  const chatRef = doc(db, 'chats', chatId);
  try {
    await updateDoc(chatRef, {
      lastMessage: {
        text: text.trim(),
        senderId,
        timestamp: now,
        seen: false
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

/**
 * Updates the typing state of the current user in a chat.
 */
export async function setTypingState(chatId: string, uid: string, isTyping: boolean): Promise<void> {
  const chatRef = doc(db, 'chats', chatId);
  try {
    await updateDoc(chatRef, {
      [`typing.${uid}`]: isTyping
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

/**
 * Marks all unread messages sent to the current user as seen.
 */
export async function markMessagesAsSeen(chatId: string, currentUid: string): Promise<void> {
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  // Query messages that are unseen AND received by currentUid
  const q = query(
    messagesRef, 
    where('receiverId', '==', currentUid), 
    where('seen', '==', false)
  );

  let querySnapshot;
  try {
    querySnapshot = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`);
  }
  
  if (querySnapshot.empty) return;

  const batch = writeBatch(db);
  querySnapshot.forEach((docSnap) => {
    batch.update(docSnap.ref, { seen: true });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}/messages`);
  }

  // Also check if the lastMessage on the chat parent doc should be marked seen
  const chatRef = doc(db, 'chats', chatId);
  let chatSnap;
  try {
    chatSnap = await getDoc(chatRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `chats/${chatId}`);
  }

  if (chatSnap.exists()) {
    const chatData = chatSnap.data() as ChatSession;
    if (chatData.lastMessage && chatData.lastMessage.senderId !== currentUid && !chatData.lastMessage.seen) {
      try {
        await updateDoc(chatRef, {
          'lastMessage.seen': true
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
      }
    }
  }
}

/**
 * Updates the online status of the user (heartbeat/presence sync).
 */
export async function updatePresence(uid: string, status: 'online' | 'offline'): Promise<void> {
  const docRef = doc(db, 'users', uid);
  try {
    await updateDoc(docRef, {
      status,
      lastSeen: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}
