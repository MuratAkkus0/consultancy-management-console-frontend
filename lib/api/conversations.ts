import { apiFetch } from "./client";
import type { Conversation, Message, PaginatedResponse } from "@/types/chat";

export async function getConversations(
  page = 1,
  limit = 20
): Promise<PaginatedResponse<Conversation>> {
  return apiFetch<PaginatedResponse<Conversation>>(
    `/api/v1/conversations?page=${page}&limit=${limit}`
  );
}

export async function getConversation(id: string): Promise<Conversation> {
  return apiFetch<Conversation>(`/api/v1/conversations/${id}`);
}

export async function startConversation(
  otherUserId: string
): Promise<Conversation> {
  return apiFetch<Conversation>("/api/v1/conversations", {
    method: "POST",
    body: JSON.stringify({ otherUserId }),
  });
}

export async function getMessages(
  conversationId: string,
  page = 1,
  limit = 20
): Promise<PaginatedResponse<Message>> {
  return apiFetch<PaginatedResponse<Message>>(
    `/api/v1/conversations/${conversationId}/messages?page=${page}&limit=${limit}`
  );
}

export async function sendMessage(
  conversationId: string,
  body: string
): Promise<Message> {
  return apiFetch<Message>(
    `/api/v1/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    }
  );
}

export async function editMessage(
  conversationId: string,
  messageId: string,
  body: string
): Promise<Message> {
  return apiFetch<Message>(
    `/api/v1/conversations/${conversationId}/messages/${messageId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ body }),
    }
  );
}

export async function deleteMessage(
  conversationId: string,
  messageId: string
): Promise<Message> {
  return apiFetch<Message>(
    `/api/v1/conversations/${conversationId}/messages/${messageId}`,
    {
      method: "DELETE",
    }
  );
}
