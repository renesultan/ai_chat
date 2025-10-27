// UserList.tsx — Component displaying list of online users

import { User } from '../types';

interface UserListProps {
  users: User[];
  currentUser: User;
  selectedUser: User | null;
  onSelect: (user: User) => void;
}

export default function UserList({
  users,
  currentUser,
  selectedUser,
  onSelect,
}: UserListProps) {
  return (
    <div className="w-80 border-r border-gray-200 bg-gray-50 overflow-y-auto">
      <div className="p-4 border-b border-gray-200 bg-white">
        <h2 className="text-xl font-bold text-gray-900">Chats</h2>
        <p className="text-sm text-gray-500">Logged in as {currentUser.username}</p>
      </div>
      <div className="divide-y divide-gray-200">
        {users
          .filter((u) => u.id !== currentUser.id)
          .map((user) => (
            <button
              key={user.id}
              onClick={() => onSelect(user)}
              className={`w-full text-left p-4 hover:bg-gray-100 transition-colors ${
                selectedUser?.id === user.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{user.username}</p>
                  <p className="text-xs text-gray-500">
                    {user.username === 'bot' ? 'AI Assistant' : 'User'}
                  </p>
                </div>
              </div>
            </button>
          ))}
      </div>
    </div>
  );
}
