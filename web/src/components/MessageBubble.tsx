// MessageBubble.tsx — Component for rendering individual message bubble

import { MessageLike, isMessage } from '../types';
import { formatMessageTime } from '../lib/time';

interface MessageBubbleProps {
  msg: MessageLike;
  meId: number;
}

export default function MessageBubble({ msg, meId }: MessageBubbleProps) {
  const isMine = msg.fromId === meId;
  const timestamp = isMessage(msg) ? msg.createdAt : new Date().toISOString();
  const inProgress = !isMessage(msg) && msg.inProgress;

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
          isMine
            ? 'bg-blue-500 text-white rounded-br-sm'
            : 'bg-gray-200 text-gray-900 rounded-bl-sm'
        }`}
      >
        <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
        <div
          className={`text-xs mt-1 ${
            isMine ? 'text-blue-100' : 'text-gray-500'
          }`}
        >
          {formatMessageTime(timestamp)}
          {inProgress && (
            <span className="ml-2 animate-pulse">...</span>
          )}
        </div>
      </div>
    </div>
  );
}
