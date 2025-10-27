// Thread.tsx — Component displaying message thread/conversation

import { useState, useEffect, useRef } from 'react';
import { User, Message, TempMessage, MessageLike } from '../types';
import { getHistory, send } from '../api';
import { WSClient } from '../ws';
import MessageBubble from './MessageBubble';
import Composer from './Composer';

interface ThreadProps {
  me: User;
  peer: User;
}

export default function Thread({ me, peer }: ThreadProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [pendingBot, setPendingBot] = useState<TempMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const wsClientRef = useRef<WSClient | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, pendingBot]);

  // Load history and connect WebSocket
  useEffect(() => {
    const loadHistoryAndConnect = async () => {
      setLoading(true);
      setError(null);
      setMessages([]);
      setPendingBot(null);

      try {
        // Load message history
        const history = await getHistory(me.id, peer.id);
        setMessages(history);

        // Connect WebSocket
        const ws = new WSClient();
        wsClientRef.current = ws;

        // Handle new messages
        ws.onMessage('message:new', (payload: Message) => {
          // Validate payload
          if (!payload || !payload.id) {
            console.warn('[Thread] Received invalid message:new payload:', payload);
            return;
          }

          // If we have a pending bot message with the same tempId, replace it
          setPendingBot((current) => {
            if (current && payload.fromId === peer.id) {
              return null; // Clear pending message
            }
            return current;
          });

          setMessages((prev) => {
            // Avoid duplicates
            if (prev.some((m) => m && m.id === payload.id)) {
              return prev;
            }
            return [...prev, payload];
          });
        });

        // Handle streaming messages
        ws.onMessage('message:stream', (payload: { tempId: string; delta: string; fromId: number; toId: number }) => {
          // Validate payload
          if (!payload || !payload.tempId || payload.delta === undefined) {
            console.warn('[Thread] Received invalid message:stream payload:', payload);
            return;
          }

          setPendingBot((current) => {
            if (!current || current.tempId !== payload.tempId) {
              // New streaming message
              return {
                tempId: payload.tempId,
                fromId: payload.fromId,
                toId: payload.toId,
                text: payload.delta,
                inProgress: true,
              };
            } else {
              // Append to existing streaming message
              return {
                ...current,
                text: current.text + payload.delta,
              };
            }
          });
        });

        ws.connect(me.id, peer.id);
      } catch (err) {
        console.error('Failed to load history or connect:', err);
        setError(err instanceof Error ? err.message : 'Failed to load chat');
      } finally {
        setLoading(false);
      }
    };

    loadHistoryAndConnect();

    // Cleanup on unmount or peer change
    return () => {
      if (wsClientRef.current) {
        wsClientRef.current.disconnect();
        wsClientRef.current = null;
      }
    };
  }, [me.id, peer.id]);

  const handleSend = async (text: string) => {
    try {
      await send(me.id, peer.id, text);
      // Message will arrive via WebSocket
    } catch (err) {
      console.error('Failed to send message:', err);
      throw err;
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-500">Loading messages...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  // Combine regular messages and pending bot message
  const allMessages: MessageLike[] = [
    ...messages,
    ...(pendingBot ? [pendingBot] : []),
  ];

  return (
    <div className="flex-1 flex flex-col h-screen">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
            {peer.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{peer.username}</h3>
            <p className="text-xs text-gray-500">
              {peer.username === 'bot' ? 'AI Assistant' : 'User'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {allMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            No messages yet. Start the conversation!
          </div>
        ) : (
          allMessages.map((msg, idx) => (
            <MessageBubble
              key={'id' in msg ? msg.id : `${msg.tempId}-${idx}`}
              msg={msg}
              meId={me.id}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <Composer onSend={handleSend} />
    </div>
  );
}
