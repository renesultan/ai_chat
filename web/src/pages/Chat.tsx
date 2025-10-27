// Chat.tsx — Main chat page component with users and message thread

import { useState, useEffect } from 'react';
import { User } from '../types';
import { listUsers } from '../api';
import UserList from '../components/UserList';
import Thread from '../components/Thread';

interface ChatProps {
  user: User;
}

export default function Chat({ user }: ChatProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [peer, setPeer] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      setError(null);

      try {
        const allUsers = await listUsers();
        setUsers(allUsers);

        // Auto-select bot if available and no peer selected
        if (!peer) {
          const bot = allUsers.find((u) => u.username === 'bot');
          if (bot) {
            setPeer(bot);
          }
        }
      } catch (err) {
        console.error('Failed to load users:', err);
        setError(err instanceof Error ? err.message : 'Failed to load users');
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  const handleSelectPeer = (selectedUser: User) => {
    setPeer(selectedUser);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading users...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden">
      <UserList
        users={users}
        currentUser={user}
        selectedUser={peer}
        onSelect={handleSelectPeer}
      />

      {peer ? (
        <Thread key={peer.id} me={user} peer={peer} />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="text-gray-400 text-6xl mb-4">💬</div>
            <p className="text-gray-600 text-lg">Select a user to start chatting</p>
          </div>
        </div>
      )}
    </div>
  );
}
