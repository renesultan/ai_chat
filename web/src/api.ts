// api.ts — HTTP client for REST API calls to backend

import type { User, Message } from './types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `API error: ${response.status}`);
  }

  return response.json();
}

export async function register(username: string): Promise<User> {
  return apiFetch<User>('/register', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export async function listUsers(): Promise<User[]> {
  return apiFetch<User[]>('/users');
}

export async function getHistory(
  u1: number,
  u2: number,
  limit: number = 50
): Promise<Message[]> {
  const params = new URLSearchParams({
    u1: u1.toString(),
    u2: u2.toString(),
    limit: limit.toString(),
  });
  return apiFetch<Message[]>(`/history?${params}`);
}

export async function send(
  fromId: number,
  toId: number,
  text: string
): Promise<Message> {
  return apiFetch<Message>('/send', {
    method: 'POST',
    body: JSON.stringify({ fromId, toId, text }),
  });
}
