import { Link } from 'react-router-dom';
import {
  LightBulbIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  SparklesIcon,
  RocketLaunchIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline';

const HomePage = () => {
  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-600 text-white py-20 md:py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Share Ideas. Solve Problems. Change the World.
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-primary-100">
              The world's premier platform for students to share innovative solutions to global challenges
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn bg-white text-primary-600 hover:bg-gray-100 text-lg px-8 py-3">
                Get Started Free
              </Link>
              <Link to="/ideas" className="btn border-2 border-white text-white hover:bg-white hover:text-primary-600 text-lg px-8 py-3">
                Explore Ideas
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-primary-600 mb-2">10,000+</div>
              <div className="text-gray-600">Innovative Ideas</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary-600 mb-2">50,000+</div>
              <div className="text-gray-600">Students Worldwide</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary-600 mb-2">$2M+</div>
              <div className="text-gray-600">Crowdfunded</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary-600 mb-2">150+</div>
              <div className="text-gray-600">Countries</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything You Need to Bring Ideas to Life
            </h2>
            <p className="text-xl text-gray-600">
              A comprehensive platform built for student innovators
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card text-center">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <LightBulbIcon className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Share Your Ideas</h3>
              <p className="text-gray-600">
                Post your innovative solutions to global problems and get feedback from a community of changemakers.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <UserGroupIcon className="h-8 w-8 text-secondary-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Find Collaborators</h3>
              <p className="text-gray-600">
                Connect with like-minded students, join teams, and work together to make your ideas reality.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CurrencyDollarIcon className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Get Funded</h3>
              <p className="text-gray-600">
                Crowdsource support for your projects and access consulting services to bring your ideas to life.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <SparklesIcon className="h-8 w-8 text-yellow-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Premium Content</h3>
              <p className="text-gray-600">
                Access exclusive ideas and insights from top innovators with our premium subscription.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <RocketLaunchIcon className="h-8 w-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Launch Projects</h3>
              <p className="text-gray-600">
                Partner with organizations and get professional consulting to turn your ideas into real ventures.
              </p>
            </div>

            <div className="card text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AcademicCapIcon className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Learn & Grow</h3>
              <p className="text-gray-600">
                Develop skills, gain experience, and build your portfolio through real-world problem-solving.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Solve Global Challenges
            </h2>
            <p className="text-xl text-gray-600">
              Ideas across multiple categories making real impact
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { name: 'Climate Change', color: 'green' },
              { name: 'Education', color: 'blue' },
              { name: 'Healthcare', color: 'red' },
              { name: 'Technology', color: 'purple' },
              { name: 'Social Justice', color: 'yellow' },
              { name: 'Sustainability', color: 'teal' },
              { name: 'Innovation', color: 'indigo' },
              { name: 'Business', color: 'orange' },
              { name: 'Arts & Culture', color: 'pink' },
              { name: 'Other', color: 'gray' },
            ].map((category) => (
              <Link
                key={category.name}
                to={`/ideas?category=${category.name}`}
                className={`bg-${category.color}-50 hover:bg-${category.color}-100 border border-${category.color}-200 rounded-lg p-4 text-center transition`}
              >
                <span className={`font-medium text-${category.color}-700`}>{category.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-secondary-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Share Your Innovative Ideas?
          </h2>
          <p className="text-xl mb-8 text-primary-100">
            Join thousands of students making a difference worldwide
          </p>
          <Link to="/register" className="btn bg-white text-primary-600 hover:bg-gray-100 text-lg px-8 py-3">
            Join IdeaSphere Today
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
