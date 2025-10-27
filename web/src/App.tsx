// App.tsx — Root component with routing and layout structure

import { useState, useEffect } from 'react';
import { User } from './types';
import Login from './pages/Login';
import Chat from './pages/Chat';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Bootstrap from localStorage on mount
  useEffect(() => {
    const bootstrapFromLocalStorage = () => {
      try {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const parsedUser: User = JSON.parse(savedUser);
          setUser(parsedUser);
        }
      } catch (err) {
        console.error('Failed to load user from localStorage:', err);
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    bootstrapFromLocalStorage();
  }, []);

  const handleLoggedIn = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return user ? <Chat user={user} /> : <Login onLoggedIn={handleLoggedIn} />;
}

export default App;
