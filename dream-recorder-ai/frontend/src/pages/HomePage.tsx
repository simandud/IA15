import { Link } from 'react-router-dom';
import { Sparkles, Brain, Video, Users } from 'lucide-react';

const HomePage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700">
      <nav className="container mx-auto px-4 py-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Dream Recorder AI</h1>
        <div className="space-x-4">
          <Link to="/login" className="text-white hover:text-gray-200">
            Login
          </Link>
          <Link
            to="/register"
            className="px-6 py-2 bg-white text-purple-600 rounded-full font-semibold hover:bg-gray-100"
          >
            Get Started
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-20 text-center text-white">
        <h2 className="text-6xl font-bold mb-6 animate-fade-in">
          Unlock the Power of Your Dreams
        </h2>
        <p className="text-2xl mb-12 text-gray-200 max-w-3xl mx-auto">
          Record, analyze, and visualize your dreams with AI-powered insights
        </p>
        <Link
          to="/register"
          className="px-8 py-4 bg-white text-purple-600 rounded-full text-xl font-semibold hover:bg-gray-100 inline-block"
        >
          Start Your Journey
        </Link>

        <div className="grid md:grid-cols-4 gap-8 mt-20">
          <FeatureCard
            icon={<Sparkles size={40} />}
            title="AI Analysis"
            description="Get deep psychological insights into your dreams"
          />
          <FeatureCard
            icon={<Brain size={40} />}
            title="Pattern Recognition"
            description="Discover recurring themes and symbols"
          />
          <FeatureCard
            icon={<Video size={40} />}
            title="Video Generation"
            description="Transform dreams into stunning videos"
          />
          <FeatureCard
            icon={<Users size={40} />}
            title="Community"
            description="Share and explore with other dreamers"
          />
        </div>
      </div>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: any) => (
  <div className="bg-white/10 backdrop-blur-lg p-6 rounded-2xl">
    <div className="mb-4">{icon}</div>
    <h3 className="text-xl font-bold mb-2">{title}</h3>
    <p className="text-gray-200">{description}</p>
  </div>
);

export default HomePage;
