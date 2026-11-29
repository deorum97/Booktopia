import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Friend, FriendIdentity } from '@/types/friend';

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado todavía.');
  return db;
}

export function friendEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

/** Nickname sin la arroba y sin espacios; 3 a 20 letras, números, punto, guion o guion bajo. */
export const NICKNAME_PATTERN = /^[a-zA-Z0-9._-]{3,20}$/;

export function cleanNickname(value: string): string {
  return value.trim().replace(/^@+/, '');
}

/** Clave del índice: los nicknames no distinguen mayúsculas. */
export function nicknameKey(nickname: string): string {
  return cleanNickname(nickname).toLowerCase();
}

function friendsCollection(userId: string) {
  return collection(requireDb(), 'users', userId, 'friends');
}

function friendDoc(userId: string, friendUid: string) {
  return doc(requireDb(), 'users', userId, 'friends', friendUid);
}

function mapFriend(uid: string, data: Record<string, unknown>): Friend {
  return {
    uid,
    displayName: String(data.displayName ?? '') || 'Lector',
    email: String(data.email ?? ''),
    status: data.status === 'accepted' ? 'accepted' : 'pending',
    direction: data.direction === 'sent' ? 'sent' : 'received',
  };
}

/** Índice email → uid para poder encontrar a alguien por su dirección. */
export async function registerInDirectory(identity: FriendIdentity): Promise<void> {
  await setDoc(
    doc(requireDb(), 'userDirectory', friendEmailKey(identity.email)),
    {
      uid: identity.uid,
      displayName: identity.displayName,
      email: friendEmailKey(identity.email),
    },
    { merge: true }
  );
}

export async function findUserByEmail(
  email: string
): Promise<{ uid: string; displayName: string } | null> {
  const snapshot = await getDoc(doc(requireDb(), 'userDirectory', friendEmailKey(email)));
  if (!snapshot.exists()) return null;

  const data = snapshot.data();
  return {
    uid: String(data.uid ?? ''),
    displayName: String(data.displayName ?? ''),
  };
}

export async function findUserByNickname(
  nickname: string
): Promise<{ uid: string; displayName: string } | null> {
  const key = nicknameKey(nickname);
  if (!key) return null;

  const snapshot = await getDoc(doc(requireDb(), 'nicknames', key));
  if (!snapshot.exists()) return null;

  const data = snapshot.data();
  return {
    uid: String(data.uid ?? ''),
    displayName: String(data.nickname ?? '') || nickname,
  };
}

/**
 * Reserva el nickname en el índice (único para todos) y libera el anterior.
 * Usa una transacción para no pisar el de otra persona.
 */
export async function claimNickname(uid: string, nickname: string): Promise<void> {
  const database = requireDb();
  const clean = cleanNickname(nickname);
  const key = nicknameKey(clean);

  await runTransaction(database, async (transaction) => {
    const nicknameRef = doc(database, 'nicknames', key);
    const profileRef = doc(database, 'users', uid);

    const taken = await transaction.get(nicknameRef);
    if (taken.exists() && String(taken.data().uid ?? '') !== uid) {
      throw new Error('Ese nickname ya está cogido. Prueba con otro.');
    }

    const profile = await transaction.get(profileRef);
    const previous = profile.exists() ? String(profile.data().nickname ?? '') : '';

    transaction.set(nicknameRef, { uid, nickname: clean });
    transaction.set(profileRef, { nickname: clean, displayName: clean }, { merge: true });

    if (previous && nicknameKey(previous) !== key) {
      transaction.delete(doc(database, 'nicknames', nicknameKey(previous)));
    }
  });
}

/** Crea las dos mitades de la solicitud: la mía (enviada) y la suya (pendiente de aceptar). */
export async function sendFriendRequest(me: FriendIdentity, target: FriendIdentity): Promise<void> {
  const now = serverTimestamp();

  await setDoc(friendDoc(me.uid, target.uid), {
    status: 'pending',
    direction: 'sent',
    displayName: target.displayName,
    email: friendEmailKey(target.email),
    createdAt: now,
  });

  await setDoc(friendDoc(target.uid, me.uid), {
    status: 'pending',
    direction: 'received',
    displayName: me.displayName,
    email: friendEmailKey(me.email),
    createdAt: now,
  });
}

export async function respondToFriendRequest(
  meUid: string,
  friendUid: string,
  accept: boolean
): Promise<void> {
  if (!accept) {
    await removeFriend(meUid, friendUid);
    return;
  }

  await updateDoc(friendDoc(meUid, friendUid), {
    status: 'accepted',
    acceptedAt: serverTimestamp(),
  });
  await updateDoc(friendDoc(friendUid, meUid), {
    status: 'accepted',
    acceptedAt: serverTimestamp(),
  });
}

export async function removeFriend(meUid: string, friendUid: string): Promise<void> {
  await deleteDoc(friendDoc(meUid, friendUid));
  await deleteDoc(friendDoc(friendUid, meUid));
}

export function subscribeToFriends(
  userId: string,
  onChange: (friends: Friend[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    friendsCollection(userId),
    (snapshot) => {
      onChange(snapshot.docs.map((document) => mapFriend(document.id, document.data())));
    },
    (error) => onError?.(error)
  );
}
