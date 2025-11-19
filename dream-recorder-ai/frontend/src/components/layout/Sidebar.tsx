import { Link, useLocation } from 'react-router-dom';
import { Home, Book, BarChart3, Users, Calendar, Settings } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();

  const links = [
    { to: '/dashboard', icon: Home, label: 'Dashboard' },
    { to: '/dreams', icon: Book, label: 'My Dreams' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/community', icon: Users, label: 'Community' },
    { to: '/therapy', icon: Calendar, label: 'Therapy' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className="w-64 bg-card border-r border-border min-h-screen p-4">
      <nav className="space-y-2">
        {links.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors ${
              location.pathname === to
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-accent'
            }`}
          >
            <Icon size={20} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
