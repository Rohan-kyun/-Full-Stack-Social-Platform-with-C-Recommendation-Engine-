import { useState, useEffect } from "react";
import Navbar from "../components/layout/Navbar";
import { useNavigate, useLocation, Link } from "react-router-dom";

interface Content {
  content_id: number;
  title: string;
  category: string;
  genre: string;
  description: string;
  average_rating?: number;
}

const DashboardPage = () => {
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sort, setSort] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3000/isLoggedIn`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!data.loggedIn) {
          navigate("/login");
        }
      } catch (error) {
        console.error("Error checking login status:", error);
        navigate("/login");
      }
    };
    checkStatus();
  }, [navigate]);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const category = params.get("category");
        const query = category ? `?category=${encodeURIComponent(category)}` : "";
        const sortQuery = sort ? `${query ? "&" : "?"}sort=${sort}` : "";

        const response = await fetch(
          `http://localhost:3000/displayContent${query}${sortQuery}`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        if (!response.ok) {
          if (response.status === 401) {
            navigate("/login");
            return;
          }
          const errorText = await response.text();
          throw new Error(`Failed to fetch content: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        setContent(data.content || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load content");
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [location.search, sort, navigate]);

  const handleSort = (sortOption: string) => {
    setSort(sortOption);
    setIsFilterOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-mal-blue dark:text-gray-200">
            Latest Content
          </h1>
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

        {loading && (
          <p className="text-center text-gray-600 dark:text-gray-300">Loading content...</p>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 dark:bg-red-900 dark:border-red-700 dark:text-red-200">
            {error}
          </div>
        )}

        {!loading && !error && content.length === 0 && (
          <div className="text-center text-gray-600 dark:text-gray-300 py-8">
            <p>No content available.</p>
            <p className="mt-2">Try adding some content or adjusting your filters.</p>
          </div>
        )}

        {!loading && !error && content.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {content.map((item) => (
              <Link
                key={item.content_id}
                to={`/content/${item.content_id}`}
                state={{ content: item }}
                className="relative rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url(${item.photo})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div className="p-4 relative z-10 text-white">
                  <h2 className="text-xl font-semibold mb-2">{item.title}</h2>
                  <div className="flex gap-2 mb-2">
                    <span className="bg-mal-blue text-white px-2 py-1 rounded text-sm bg-opacity-80">
                      {item.category}
                    </span>
                    <span className="bg-gray-800 px-2 py-1 rounded text-sm bg-opacity-70">
                      {item.genre}
                    </span>
                  </div>
                  <p className="line-clamp-3">{item.description}</p>
                  {typeof item.average_rating === 'string' && !isNaN(item.average_rating) ? (
                    <p>Average Rating: {Number(item.average_rating).toFixed(1)}</p>
                  ) : (
                    // Print the type of the average_rating if it's not a number
                    <p className="text-gray-400">
                      New content available! Check it out.
                    </p>
                  )}
                </div>
                {/* Optional overlay if you want a fallback gradient (can be removed if not needed) */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/70 z-0"></div>
              </Link>
            ))}

          </div>
        )}
      </main>
    </div>
  );
};

export default DashboardPage;
