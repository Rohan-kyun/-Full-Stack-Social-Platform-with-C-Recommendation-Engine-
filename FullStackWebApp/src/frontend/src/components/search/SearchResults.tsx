import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../layout/Navbar';

// Define interfaces based on database schema
interface Content {
  content_id: number;
  title: string;
  description?: string;
  category: 'Movie' | 'TV Show' | 'Book' | 'Music' | 'Game';
  genre?: string;
  average_rating?: number;
}

interface User {
  username: string;
  profile_picture?: string;
  bio?: string;
}

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const filter = searchParams.get('type') || 'all';
  const sort = searchParams.get('sort') || '';

  const [results, setResults] = useState<{
    content: Content[];
    people: User[];
  }>({
    content: [],
    people: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  useEffect(() => {
    const fetchSearchResults = async () => {
      if (!query) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch('http://localhost:3000/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            query: {
              people: filter === 'all' || filter === 'People' ? query : '',
              content: filter === 'all' || ['Movie', 'TV Show', 'Book', 'Music', 'Game'].includes(filter) ? query : '',
              content_filter: { 
                categories: filter !== 'all' && filter !== 'People' ? [filter] : [],
                sort
              },
            },
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to fetch search results');
        }

        const data = await response.json();
        setResults({
          content: data.results.content || [],
          people: data.results.people || []
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchSearchResults();
  }, [query, filter, sort]);

  const handleSort = (sortOption: string) => {
    setSearchParams({ q: query, type: filter, sort: sortOption });
    setIsFilterOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navbar />
        <div className="container mx-auto p-4">
          <h1 className="text-2xl font-bold mb-6 dark:text-gray-200">Search Results for "{query}"</h1>
          <div className="flex justify-center items-center min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-mal-blue"></div>
            <p className="ml-2 text-gray-600 dark:text-gray-300">Searching...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navbar />
        <div className="container mx-auto p-4">
          <h1 className="text-2xl font-bold mb-6 dark:text-gray-200">Search Results for "{query}"</h1>
          <div className="text-center text-red-500 dark:text-red-400 py-8">
            <p>Error: {error}</p>
            <p className="mt-2 text-gray-600 dark:text-gray-300">Please try again later.</p>
          </div>
        </div>
      </div>
    );
  }

  if (results.content.length === 0 && results.people.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navbar />
        <div className="container mx-auto p-4">
          <h1 className="text-2xl font-bold mb-6 dark:text-gray-200">No results found for "{query}"</h1> 
          <p className="text-gray-600 dark:text-gray-300">Try a different search term or filter.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      <main className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-mal-blue dark:text-gray-200">Search Results for "{query}"</h1>
          <div className="relative">
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 text-mal-blue dark:text-gray-200"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707v3.586a1 1 0 01-.293.707l-2 2A1 1 0 0110 20v-5.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filter
            </button>
            {isFilterOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg z-10">
                <div className="py-1">
                  <button
                    onClick={() => handleSort('high-to-low')}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Rating: High to Low
                  </button>
                  <button
                    onClick={() => handleSort('low-to-high')}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Rating: Low to High
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* People results */}
        {results.people.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 dark:text-gray-200">People</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.people.map((person) => (
                <Link
                  to={`/profile/${person.username}`}
                  key={person.username}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow flex items-center"
                >
                  <div className="w-12 h-12 rounded-full bg-mal-blue text-white flex items-center justify-center mr-4">
                    {person.profile_picture ? (
                      <img 
                        src={person.profile_picture} 
                        alt={person.username} 
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <span className="text-xl font-bold">
                        {person.username.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-mal-blue dark:text-gray-200">{person.username}</h3>
                    {person.bio && <p className="text-gray-600 dark:text-gray-300 line-clamp-2">{person.bio}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Content results */}
        {results.content.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4 dark:text-gray-200">Content</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.content.map((item) => (
                <Link
                  to={`/content/${item.content_id}`}
                  key={item.content_id}
                  state={{ content: item }}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url(${item.photo})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <div>
                    <h2 className="text-xl font-semibold mb-2 dark:text-gray-200">{item.title}</h2>
                    <div className="flex gap-2 mb-2">
                      <span className="bg-mal-blue text-white px-2 py-1 rounded text-sm">
                        {item.category}
                      </span>
                      {item.genre && (
                        <span className="bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded text-sm dark:text-gray-200">
                          {item.genre}
                        </span>
                      )}
                    </div>
                    {/* Wrap description and rating in a fragment */}
                    <>
                      <p className="text-gray-600 dark:text-gray-300 line-clamp-3">{item.description}</p>
                      {item.average_rating && typeof item.average_rating === 'number' ? (
  <p className="text-gray-600 dark:text-gray-300">
    Average Rating: {item.average_rating.toFixed(1)}
  </p>
) : (
  <p className="text-gray-600 dark:text-gray-300">Average Rating: N/A</p>
)}
                    </>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SearchResults;