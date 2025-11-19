import { useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '@/store';
import { fetchIdeas } from '@/store/slices/ideasSlice';
import { Link } from 'react-router-dom';
import { PlusIcon, LightBulbIcon, HeartIcon, EyeIcon } from '@heroicons/react/24/outline';

const DashboardPage = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { ideas } = useAppSelector((state) => state.ideas);

  useEffect(() => {
    if (user) {
      dispatch(fetchIdeas({ authorId: user.id }));
    }
  }, [dispatch, user]);

  const myIdeas = ideas.filter((idea) => idea.author.id === user?.id);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-primary-600 to-secondary-600 rounded-xl p-8 text-white mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-primary-100 mb-6">
            Ready to share your next innovative idea?
          </p>
          <Link to="/create-idea" className="btn bg-white text-primary-600 hover:bg-gray-100">
            <PlusIcon className="h-5 w-5 mr-2 inline" />
            Create New Idea
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Ideas</p>
                <p className="text-3xl font-bold text-primary-600">{myIdeas.length}</p>
              </div>
              <LightBulbIcon className="h-12 w-12 text-primary-200" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Likes</p>
                <p className="text-3xl font-bold text-red-600">
                  {myIdeas.reduce((sum, idea) => sum + idea.likeCount, 0)}
                </p>
              </div>
              <HeartIcon className="h-12 w-12 text-red-200" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Views</p>
                <p className="text-3xl font-bold text-blue-600">
                  {myIdeas.reduce((sum, idea) => sum + idea.viewCount, 0)}
                </p>
              </div>
              <EyeIcon className="h-12 w-12 text-blue-200" />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Subscription</p>
                <p className="text-2xl font-bold text-purple-600">{user?.subscriptionTier}</p>
              </div>
              <div className="h-12 w-12 bg-purple-200 rounded-full" />
            </div>
          </div>
        </div>

        {/* My Ideas */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-2xl font-bold mb-6">My Ideas</h2>

          {myIdeas.length === 0 ? (
            <div className="text-center py-12">
              <LightBulbIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">You haven't created any ideas yet.</p>
              <Link to="/create-idea" className="btn btn-primary">
                Create Your First Idea
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myIdeas.map((idea) => (
                <Link
                  key={idea.id}
                  to={`/ideas/${idea.slug}`}
                  className="block p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="text-lg font-semibold">{idea.title}</h3>
                        <span className={`badge ${idea.status === 'PUBLISHED' ? 'badge-success' : 'badge-warning'}`}>
                          {idea.status}
                        </span>
                        {idea.isPremium && <span className="badge badge-warning">Premium</span>}
                      </div>
                      <p className="text-gray-600 mb-2">{idea.description}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>{idea.likeCount} likes</span>
                        <span>{idea.commentCount} comments</span>
                        <span>{idea.viewCount} views</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
