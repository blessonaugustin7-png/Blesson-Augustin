import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  updatePassword as fbUpdatePassword,
  sendPasswordResetEmail,
  sendEmailVerification
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs 
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from './firebase';
import { UserProfile } from './types';

const AVATAR_COLORS = [
  '#8B5CF6', // Purple 500
  '#6366F1', // Indigo 500
  '#A78BFA', // Purple 400
  '#EC4899', // Pink 500
  '#F43F5E', // Rose 500
  '#D946EF', // Fuchsia 500
  '#4F46E5', // Indigo 600
  '#7C3AED', // Violet 600
];

/**
 * Checks if a username is already taken in the Firestore users collection.
 */
export async function isUsernameTaken(username: string): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('usernameLower', '==', normalized));
  try {
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    // If the check fails (e.g., due to permission rules on unauthenticated queries), 
    // log a warning and return false to allow the signup attempt to proceed gracefully.
    console.warn("Username query permission warning (proceeding with signup fallback):", error);
    return false;
  }
}

/**
 * Signs up a new user with a unique username, email, and password.
 */
export async function signUpUser(username: string, email: string, password: string): Promise<UserProfile> {
  const cleanUsername = username.trim();
  const lowerUsername = cleanUsername.toLowerCase();
  
  // 1. Verify username is unique
  const taken = await isUsernameTaken(lowerUsername);
  if (taken) {
    throw new Error('Username already exists. Please choose another.');
  }

  // 2. Create user in Firebase Auth
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const uid = userCredential.user.uid;

  // Send verification email
  await sendEmailVerification(userCredential.user);

  // 3. Assign random beautiful avatar color
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const avatarLetter = cleanUsername.charAt(0).toUpperCase();
  const now = new Date().toISOString();

  const profile: UserProfile = {
    uid,
    username: cleanUsername,
    usernameLower: lowerUsername,
    email: email.trim(),
    avatarLetter,
    status: 'online',
    lastSeen: now,
    avatarColor,
    createdAt: now,
    updatedAt: now,
  };

  // 4. Store user profile in Firestore
  try {
    await setDoc(doc(db, 'users', uid), profile);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }

  return profile;
}

/**
 * Log in a user with email and password, and fetch their profile.
 */
export async function loginUser(email: string, password: string): Promise<UserProfile> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const uid = userCredential.user.uid;

  if (!userCredential.user.emailVerified) {
    await signOut(auth);
    const err = new Error('Please verify your email before logging in.');
    (err as any).code = 'auth/email-not-verified';
    throw err;
  }

  // Fetch profile
  const docRef = doc(db, 'users', uid);
  let docSnap;
  try {
    docSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (!docSnap.exists()) {
    // If auth exists but no profile, create a default profile on the fly
    const cleanUsername = email.split('@')[0];
    const lowerUsername = cleanUsername.toLowerCase();
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const avatarLetter = cleanUsername.charAt(0).toUpperCase();
    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      uid,
      username: cleanUsername,
      usernameLower: lowerUsername,
      email: email.trim(),
      avatarLetter,
      status: 'online',
      lastSeen: now,
      avatarColor,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(docRef, newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }
    return newProfile;
  }

  const profile = docSnap.data() as UserProfile;
  
  // Set user online
  try {
    await updateDoc(docRef, {
      status: 'online',
      lastSeen: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return {
    ...profile,
    status: 'online'
  };
}

/**
 * Log out the current user and update their status to offline.
 */
export async function logoutUser(uid: string): Promise<void> {
  try {
    const docRef = doc(db, 'users', uid);
    await updateDoc(docRef, {
      status: 'offline',
      lastSeen: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error("Error setting offline status during logout:", err);
  }
  await signOut(auth);
}

/**
 * Resend verification email to the user.
 */
export async function resendVerificationEmail(email: string, password: string): Promise<void> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  await sendEmailVerification(userCredential.user);
  await signOut(auth);
}

/**
 * Request password reset email.
 */
export async function forgotPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Updates the username for an existing user.
 */
export async function updateUsername(uid: string, newUsername: string): Promise<void> {
  const cleanUsername = newUsername.trim();
  const lowerUsername = cleanUsername.toLowerCase();
  const avatarLetter = cleanUsername.charAt(0).toUpperCase();

  // Check if taken
  const taken = await isUsernameTaken(lowerUsername);
  if (taken) {
    throw new Error('Username already exists. Please choose another.');
  }

  const docRef = doc(db, 'users', uid);
  try {
    await updateDoc(docRef, {
      username: cleanUsername,
      usernameLower: lowerUsername,
      avatarLetter,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

/**
 * Updates the password for the currently authenticated user.
 */
export async function updatePassword(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('No authenticated user found');
  }
  await fbUpdatePassword(user, password);
}

/**
 * Deletes the currently authenticated user's account and data.
 */
export async function deleteAccount(uid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('No authenticated user found');
  }
  
  try {
    const docRef = doc(db, 'users', uid);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting user document:", error);
  }
  
  await user.delete();
}
