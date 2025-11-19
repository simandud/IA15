import { Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

const Navbar = () => {
  const { user, logout } = useAuthStore();

  return (
    <nav className="bg-card border-b border-border">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/dashboard" className="text-2xl font-bold text-primary">
          Dream Recorder AI
        </Link>
        <div className="flex items-center gap-4">
          <span className="text-sm">Welcome, {user?.firstName}</span>
          <button
            onClick={logout}
            className="px-4 py-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
