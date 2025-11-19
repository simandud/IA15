import React from 'react';

const HomePage = () => {
  return (
    <div>
      <div className="text-center py-20">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Welcome to IdeaSphere
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          The World's Premier Marketplace for Ideas
        </p>
        <div className="flex gap-4 justify-center">
          <button className="btn-primary text-lg px-8 py-3">
            Explore Ideas
          </button>
          <button className="btn-secondary text-lg px-8 py-3">
            Sell Your Idea
          </button>
        </div>
      </div>

      {/* Featured Ideas Section */}
      <div className="mt-16">
        <h2 className="text-3xl font-bold mb-8">Featured Ideas</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Idea cards would be mapped here */}
          <div className="card">
            <h3 className="font-bold text-lg mb-2">Sample Idea</h3>
            <p className="text-gray-600">This is a placeholder for idea content.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
