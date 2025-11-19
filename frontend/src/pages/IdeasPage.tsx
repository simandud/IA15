import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchIdeas } from '@/store/slices/ideasSlice';
import { MagnifyingGlassIcon, HeartIcon, ChatBubbleLeftIcon, EyeIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { format } from 'date-fns';

const CATEGORIES = [
  'All',
  'Climate Change',
  'Education',
  'Healthcare',
  'Technology',
  'Social Justice',
  'Sustainability',
  'Innovation',
  'Business',
  'Arts & Culture',
];

const IdeasPage = () => {
  const dispatch = useAppDispatch();
  const { ideas, loading, pagination } = useAppSelector((state) => state.ideas);
  const { user } = useAppSelector((state) => state.auth);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');

  useEffect(() => {
    const params: any = {
      page: 1,
      limit: 12,
      sortBy,
      order: 'desc',
    };

    if (search) params.search = search;
    if (category !== 'All') params.category = category.replace(' ', '_').toUpperCase();

    dispatch(fetchIdeas(params));
  }, [dispatch, search, category, sortBy]);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4">Explore Ideas</h1>
          <p className="text-gray-600 text-lg">
            Discover innovative solutions to global problems from students worldwide
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search ideas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input pl-10"
                />
              </div>
            </div>

            {/* Sort */}
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input"
              >
                <option value="createdAt">Latest</option>
                <option value="likeCount">Most Liked</option>
                <option value="viewCount">Most Viewed</option>
                <option value="commentCount">Most Discussed</option>
              </select>
            </div>
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-2 mt-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  category === cat
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Ideas Grid */}
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-gray-600">Loading ideas...</p>
          </div>
        ) : ideas.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-600 text-lg">No ideas found. Try adjusting your filters.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ideas.map((idea) => (
                <Link
                  key={idea.id}
                  to={`/ideas/${idea.slug}`}
                  className="card group hover:shadow-lg transition-all"
                >
                  {/* Cover Image */}
                  {idea.coverImage && (
                    <img
                      src={idea.coverImage}
                      alt={idea.title}
                      className="w-full h-48 object-cover rounded-lg mb-4"
                    />
                  )}

                  {/* Category & Premium Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="badge badge-primary">
                      {idea.category.replace('_', ' ')}
                    </span>
                    {idea.isPremium && (
                      <span className="badge badge-warning">Premium</span>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="text-xl font-semibold mb-2 group-hover:text-primary-600 transition">
                    {idea.title}
                  </h3>

                  {/* Description */}
                  <p className="text-gray-600 mb-4 line-clamp-2">
                    {idea.description}
                  </p>

                  {/* Author */}
                  <div className="flex items-center mb-4">
                    {idea.author.avatar ? (
                      <img
                        src={idea.author.avatar}
                        alt={idea.author.username}
                        className="w-8 h-8 rounded-full mr-2"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center mr-2">
                        <span className="text-primary-600 font-medium text-sm">
                          {idea.author.firstName[0]}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium">
                        {idea.author.firstName} {idea.author.lastName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {idea.author.university}
                      </p>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center space-x-4 text-sm text-gray-500 pt-4 border-t">
                    <div className="flex items-center">
                      <HeartIcon className="h-4 w-4 mr-1" />
                      {idea.likeCount}
                    </div>
                    <div className="flex items-center">
                      <ChatBubbleLeftIcon className="h-4 w-4 mr-1" />
                      {idea.commentCount}
                    </div>
                    <div className="flex items-center">
                      <EyeIcon className="h-4 w-4 mr-1" />
                      {idea.viewCount}
                    </div>
                    <div className="ml-auto text-xs">
                      {format(new Date(idea.createdAt), 'MMM d, yyyy')}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <div className="flex space-x-2">
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => dispatch(fetchIdeas({ page, limit: 12 }))}
                      className={`px-4 py-2 rounded-lg ${
                        pagination.page === page
                          ? 'bg-primary-600 text-white'
                          : 'bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default IdeasPage;
