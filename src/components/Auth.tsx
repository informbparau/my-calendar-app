import React, { useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, User, onAuthStateChanged } from 'firebase/auth';
import firebaseConfig from '../firebaseConfig';

// Inițializează Firebase o singură dată
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

interface AuthProps {
  onAuthChange: (user: User | null) => void;
}

const Auth: React.FC<AuthProps> = ({ onAuthChange }) => {
  const [user, setUser] = useState<User | null>(null);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      onAuthChange(firebaseUser);
    });
    return () => unsubscribe();
  }, [onAuthChange]);

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      setUser(result.user);
      onAuthChange(result.user);
    } catch (error) {
      alert('Eroare la autentificare!');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    onAuthChange(null);
  };

  return (
    <div style={{ marginBottom: 20 }}>
      {user ? (
        <>
          <div>Bun venit, {user.displayName || user.email}!</div>
          <button onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <button onClick={handleLogin}>Login cu Google</button>
      )}
    </div>
  );
};

export default Auth;
