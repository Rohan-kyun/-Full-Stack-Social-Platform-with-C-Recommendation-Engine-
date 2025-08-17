import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';

interface Content {
  content_id: number;
  title: string;
  description: string;
  category: string;
  genre: string;
}

interface Rating {
  username: string;
  rating: number;
  review_text: string;
}

interface List {
  list_name: string;
}

interface Thread {
  thread_id: number;
  title: string;
  body: string;
  created_by: string;
  created_at: string;
}

const ContentDetailPage = () => {
  const { contentId } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState<Content | null>(null);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [selectedList, setSelectedList] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(10);
  const [review, setReview] = useState('');
  const [threads, setThreads] = useState<Thread[]>([]);
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3000/isLoggedIn`, { credentials: "include" });
        const data = await res.json();
        if (data.loggedIn === false) {
          navigate("/login");
        }
      } catch (error) {
        console.error("Error checking login status:", error);
      }
    };
    checkStatus();
  }, [navigate]);

  useEffect(() => {
    const fetchContentData = async () => {
      try {
        const contentRes = await fetch(`http://localhost:3000/displayContent`, {
          credentials: 'include'
        });
        const contentData = await contentRes.json();
        const foundContent = contentData.content.find(
          (c: Content) => c.content_id.toString() === contentId
        );
        
        if (!foundContent) throw new Error('Content not found');
        setContent(foundContent);

        const ratingsRes = await fetch(`http://localhost:3000/getRatings?content_id=${contentId}`, {
          credentials: 'include'
        });
        const ratingsData = await ratingsRes.json();
        setRatings(ratingsData.ratings || []);

        const listsRes = await fetch(`http://localhost:3000/getUserLists`, {
          credentials: 'include'
        });
        const listsData = await listsRes.json();
        setLists(listsData.lists || []);

        const threadsRes = await fetch(
          `http://localhost:3000/displayThreads?content_id=${contentId}`,
          { credentials: 'include' }
        );
        const threadsData = await threadsRes.json();
        setThreads(threadsData.threads || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load content');
      } finally {
        setLoading(false);
      }
    };

    fetchContentData();
  }, [contentId]);

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3000/createDiscussionThread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_id: contentId,
          title: newThreadTitle,
          body: body
        }),
        credentials: 'include'
      });

      const responseData = await response.json();
      
      if (!response.ok) {
        if (response.status === 409) {
          navigate(`/thread/${responseData.thread_id}`);
          return;
        }
        throw new Error(responseData.message || 'Failed to create thread');
      }

      navigate(`/thread/${responseData.thread_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thread creation failed');
    }
  };

  const handleRateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3000/rateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_id: contentId,
          rating,
          review_text: review
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to submit rating');
      navigate(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rating submission failed');
    }
  };

  const handleAddToList = async () => {
    if (!selectedList) return;
    
    try {
      const response = await fetch('http://localhost:3000/addToList', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          list_name: selectedList,
          content_id: contentId
        }),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to add to list');
      alert('Added to list successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'List addition failed');
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        <Link to="/dashboard" className="text-mal-blue hover:underline mb-4 block">
          &larr; Back to Dashboard
        </Link>
        
        {content && (
          <div className="bg-white dark:bg-gray-700 rounded-lg shadow-sm p-6 mb-6">
            {/* Content Photo */}
            {content.photo && (
              <img
                src={content.photo}
                alt={content.title}
                className="w-full max-h-72 object-cover rounded-lg mb-4"
              />
            )}
  
            <h1 className="text-3xl font-bold mb-4 dark:text-gray-200">{content.title}</h1>
            <div className="flex gap-2 mb-4">
              <span className="bg-mal-blue text-white px-3 py-1 rounded-full text-sm">
                {content.category}
              </span>
              <span className="bg-gray-200 dark:bg-gray-600 px-3 py-1 rounded-full text-sm dark:text-gray-200">
                {content.genre}
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-6">{content.description}</p>
  
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4 dark:text-gray-200">Ratings & Reviews</h2>
              <div className="mb-6">
                <h3 className="text-lg mb-2 dark:text-gray-200">
                  Average Rating: {
                    ratings.length > 0
                      ? (
                          ratings.reduce((acc, curr) => acc + parseFloat(curr.rating), 0) / ratings.length
                        ).toFixed(1)
                      : "N/A"
                  }/10
                </h3>
                <div className="space-y-4">
                  {ratings.map((rating, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                      <div className="flex justify-between mb-2">
                        <span className="font-medium dark:text-gray-200">{rating.username}</span>
                        <span className="text-mal-blue">★ {rating.rating}</span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300">{rating.review_text}</p>
                    </div>
                  ))}
                </div>
              </div>
  
              <form onSubmit={handleRateContent} className="max-w-md">
                <div className="mb-4">
                  <label className="block mb-2 dark:text-gray-200">Your Rating:</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="p-2 border rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                  >
                    {[1,2,3,4,5,6,7,8,9,10].map((num) => (
                      <option key={num} value={num}>{num} Stars</option>
                    ))}
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block mb-2 dark:text-gray-200">Review:</label>
                  <textarea
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    className="w-full p-2 border rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                    rows={4}
                  />
                </div>
                <button
                  type="submit"
                  className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                >
                  Submit Rating
                </button>
              </form>
            </section>
  
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4 dark:text-gray-200">Add to List</h2>
              <div className="flex gap-4">
                <select
                  value={selectedList}
                  onChange={(e) => setSelectedList(e.target.value)}
                  className="p-2 border rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                >
                  <option value="">Select a List</option>
                  {lists.map((list) => (
                    <option key={list.list_name} value={list.list_name}>
                      {list.list_name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAddToList}
                  className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark"
                  disabled={!selectedList}
                >
                  Add to List
                </button>
              </div>
            </section>
  
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4 dark:text-gray-200">Create New Discussion Thread</h2>
              <form onSubmit={handleCreateThread} className="flex gap-4">
                <input
                  type="text"
                  value={newThreadTitle}
                  onChange={(e) => setNewThreadTitle(e.target.value)}
                  placeholder="Enter thread title"
                  className="flex-1 p-2 border rounded focus:outline-none focus:ring-1 focus:ring-mal-blue dark:bg-gray-600 dark:text-white dark:border-gray-500"
                  required
                />
                <input
                  type="text"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Thread body"
                  className="flex-1 p-2 border rounded focus:outline-none focus:ring-1 focus:ring-mal-blue dark:bg-gray-600 dark:text-white dark:border-gray-500"
                  required
                />
                <button
                  type="submit"
                  className="bg-mal-blue text-white px-4 py-2 rounded hover:bg-mal-blue-dark transition-colors"
                >
                  Create Thread
                </button>
              </form>
            </section>
  
            <section className="mb-8">
              <h2 className="text-2xl font-bold mb-6 text-mal-blue dark:text-gray-200">Discussion Threads</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {threads.map((thread) => (
                  <Link
                    key={thread.thread_id}
                    to={`/thread/${thread.thread_id}`}
                    className="bg-white dark:bg-gray-700 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow"
                  >
                    <h3 className="text-lg font-semibold mb-2 dark:text-gray-200">{thread.title}</h3>
                    <p className="text-gray-600 dark:text-gray-300">{thread.body}</p>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-300 mt-2">
                      <span className="mr-2">Created by:</span>
                      <span className="font-medium text-mal-blue">{thread.created_by}</span>
                    </div>
                    <div className="text-xs text-gray-400 dark:text-gray-300 mt-2">
                      {new Date(thread.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
  
};

export default ContentDetailPage;