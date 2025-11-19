import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold mb-4">404</h1>
        <p className="text-xl mb-8">Page not found</p>
        <Link to="/" className="px-6 py-3 bg-primary text-primary-foreground rounded-lg">
          Go Home
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
