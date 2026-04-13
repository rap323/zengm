"use client";

import { useEffect, useState } from "react";

interface ThreadItem {
  id: string;
  subject?: string | null;
  patentId?: string | null;
  otherPartyName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export default function MessagesPage() {
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const res = await fetch("/api/messages?page=1&pageSize=50", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }
        const data = await res.json();
        setThreads(data.items);
      } catch {
        console.error("Failed to load messages");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-12 text-center text-gray-500">Loading messages...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Messages</h1>

      {threads.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No messages yet. Start a conversation from a patent listing.
        </div>
      ) : (
        <div className="bg-white rounded-xl border divide-y">
          {threads.map((thread) => (
            <a
              key={thread.id}
              href={`/messages/${thread.id}`}
              className="flex items-center justify-between p-4 hover:bg-gray-50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {thread.subject || thread.otherPartyName}
                  </p>
                  {thread.unreadCount > 0 && (
                    <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-xs text-white">
                      {thread.unreadCount}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 truncate">
                  {thread.otherPartyName}: {thread.lastMessage}
                </p>
              </div>
              <p className="text-xs text-gray-400 ml-4 whitespace-nowrap">
                {new Date(thread.lastMessageAt).toLocaleDateString()}
              </p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
