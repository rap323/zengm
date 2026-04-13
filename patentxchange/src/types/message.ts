export interface MessageThreadSummary {
  id: string;
  subject?: string | null;
  patentId?: string | null;
  patentTitle?: string | null;
  otherPartyName: string;
  lastMessage: string;
  lastMessageAt: Date;
  unreadCount: number;
}

export interface MessageDetail {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  body: string;
  readAt?: Date | null;
  attachments?: {
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }[];
  createdAt: Date;
}

export interface SendMessageInput {
  recipientId: string;
  patentId?: string;
  threadId?: string;       // omit to create new thread
  subject?: string;        // required if no threadId
  body: string;
  attachments?: {
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }[];
}
