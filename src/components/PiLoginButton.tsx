import React, { useState, useEffect } from 'react';
import { loginWithPi, logoutPi } from '../lib/piAuth';

const readPiUsername = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('pi_username') || localStorage.getItem('pi_username_trusted');
};

export default function PiLoginButton() {
  const [user, setUser] = useState<string | null>(readPiUsername);

  useEffect(() => {
    const syncAuth = () => {
      setUser(readPiUsername());
    };
    syncAuth();
    window.addEventListener('piAuthChanged', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('piAuthChanged', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleLogin = async () => {
    const verified = await loginWithPi({ silent: false });
    if (verified?.username) {
      setUser(verified.username);
    } else {
      console.log('Pi badge sign-in unavailable or dismissed; payment buttons remain usable inside Pi Browser');
    }
  };

  const handleLogout = () => {
    logoutPi();
    setUser(null);
  };

  if (user) {
    return (
      <div className="w-full bg-[#FFD700] text-black text-center py-3 font-black text-sm flex items-center justify-center gap-2">
        <span>✅ Signed in as @{user}</span>
        <button type="button" onClick={handleLogout} className="ml-2 underline text-xs cursor-pointer">
          Logout
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogin}
      className="w-full bg-[#FFD700] hover:bg-yellow-400 text-black font-black uppercase text-sm tracking-widest py-3.5 px-4 cursor-pointer transition active:scale-[0.99]"
    >
      Sign in with Pi
    </button>
  );
}
