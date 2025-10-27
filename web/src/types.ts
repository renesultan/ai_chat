// types.ts — TypeScript type definitions and interfaces

// Core data models
export interface User {
  id: number;
  username: string;
  createdAt: string;
}

export interface Message {
  id: number;
  fromId: number;
  toId: number;
  text: string;
  createdAt: string;
}

export interface TempMessage {
  tempId: string;
  fromId: number;
  toId: number;
  text: string;
  inProgress: boolean;
}

// Union type for rendering messages
export type MessageLike = Message | TempMessage;

// Type guards
export function isMessage(msg: MessageLike): msg is Message {
  return 'id' in msg;
}

export function isTempMessage(msg: MessageLike): msg is TempMessage {
  return 'tempId' in msg;
}
