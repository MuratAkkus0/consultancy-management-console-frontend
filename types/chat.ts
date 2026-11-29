export interface ChatUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface Conversation {
  id: string;
  type: string;
  userAId: string;
  userBId: string;
  courseId?: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  participant1?: ChatUser;
  participant2?: ChatUser;
  lastMessage?: {
    id: string;
    body: string;
    senderId: string;
    createdAt: string;
  } | null;
}

export function getOtherUserId(c: Conversation, currentUserId: string): string | undefined {
  if (c.userAId === currentUserId) return c.userBId;
  if (c.userBId === currentUserId) return c.userAId;
  return undefined;
}

export function getOtherUser(c: Conversation, currentUserId: string): ChatUser | undefined {
  if (c.participant1?.id === currentUserId) return c.participant2;
  if (c.participant2?.id === currentUserId) return c.participant1;
  return undefined;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  sender?: ChatUser;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number };
}
