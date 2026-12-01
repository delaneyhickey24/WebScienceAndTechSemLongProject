import { createRoot } from 'react-dom/client';
import AuthStatus from './authStatus.jsx';

const root = document.getElementById('auth-root');

if (root) {
  createRoot(root).render(<AuthStatus />);
}