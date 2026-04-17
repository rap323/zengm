"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface MessageItem {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  body: string;
  readAt?: string | null;
  attachments?: { fileName: string; fileUrl: string }[];
  createdAt: string;
}

interface ThreadDetail {
  id: string;
  subject?: string | null;
  patentId?: string | null;
  messages: MessageItem[];
}

export default function ThreadPage() {
  const { threadId } = useParams();
  const router = useRouter();
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) setUserId(JSON.parse(user).id);
    fetchThread();
  }, [threadId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread?.messages]);

  async function fetchThread() {
    const token = localStorage.getItem("accessToken");
    if (!token) { router.push("/login"); return; }

    try {
      const res = await fetch(`/api/messages/thread/${threadId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { router.push("/login"); return; }
      if (!res.ok) { setError("Thread not found."); return; }
      const data: ThreadDetail = await res.json();
      setThread(data);

      // Determine recipient = the other party in the thread
      const me = JSON.parse(localStorage.getItem("user") || "{}").id;
      const other = data.messages.find((m) => m.senderId !== me || m.recipientId !== me);
      if (other) {
        setRecipientId(other.senderId === me ? other.recipientId : other.senderId);
      }
    } catch {
      setError("Failed to load thread.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;

    const token = localStorage.getItem("accessToken");
    if (!token || !recipientId) return;

    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientId,
          threadId,
          patentId: thread?.patentId,
          body: body.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to send.");
        return;
      }

      setBody("");
      await fetchThread();
    } catch {
      setError("Network error.");
    } finally {
      setSending(false);
    }
  }

  if (loading) return <div className="max-w-2xl mx-auto px-4 py-12 text-center text-gray-500">Loading...</div>;
  if (error || !thread) return <div className="max-w-2xl mx-auto px-4 py-12 text-center text-red-500">{error || "Not found"}</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 flex flex-col" style={{ height: "calc(100vh - 100px)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <Link href="/messages" className="text-brand-600 hover:underline text-sm">←</Link>
        <div>
          <h1 className="text-base font-semibold text-gray-900">
            {thread.subject || "Conversation"}
          </h1>
          {thread.patentId && (
            <Link href={`/patents/${thread.patentId}`} className="text-xs text-brand-600 hover:underline">
              View Patent →
            </Link>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {thread.messages.map((msg) => {
          const isMe = msg.senderId === userId;
          return (
            <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                isMe
                  ? "bg-brand-600 text-white rounded-br-sm"
                  : "bg-white border text-gray-900 rounded-bl-sm"
              }`}>
                {!isMe && (
                  <p className="text-xs font-medium text-brand-600 mb-1">{msg.senderName}</p>
                )}
                <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                <p className={`text-xs mt-1 ${isMe ? "text-brand-200" : "text-gray-400"}`}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Compose */}
      <form onSubmit={handleSend} className="flex gap-2 flex-shrink-0">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 rounded-full border px-4 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="rounded-full bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {sending ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}
