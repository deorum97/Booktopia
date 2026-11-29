export type FriendStatus = 'pending' | 'accepted';

/** `sent` = yo le he añadido; `received` = esa persona me ha añadido a mí. */
export type FriendDirection = 'sent' | 'received';

export interface Friend {
  uid: string;
  displayName: string;
  email: string;
  status: FriendStatus;
  direction: FriendDirection;
}

export interface FriendIdentity {
  uid: string;
  displayName: string;
  email: string;
}
