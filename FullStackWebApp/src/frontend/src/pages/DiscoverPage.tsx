import { useState, useEffect } from "react";
import Navbar from "../components/layout/Navbar";
import { Link, useNavigate } from "react-router-dom";

interface User {
  username: string;
  bio: string;
  profile_picture?: string;
}

interface Thread {
  thread_id: number;
  title: string;
  body: string;
  created_by: string;
  created_at: string;
  interaction_count?: number; // optional: for sorting
  last_activity?: string;     // optional: for sorting
}

const DiscoverPage = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentUser, setCurrentUser] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3000/isLoggedIn`, { credentials: "include" });
        const data = await res.json();
        if (!data.loggedIn) {
          navigate("/login");
        } else {
          setCurrentUser(data.username);
        }
      } catch {
        setError("Failed to check login status");
      }
    };
    checkStatus();
  }, [navigate]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch("http://localhost:3000/friendsOfFriends", { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch users");
        const data = await res.json();
        setUsers(data.users || []);
      } catch (err) {
        setError("Failed to fetch users");
      }
    };
    if (currentUser) {
      fetchUsers();
    }
  }, [currentUser]);

  useEffect(() => {
    const fetchThreads = async () => {
      try {
        const res = await fetch("http://localhost:3000/threads", { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch threads");
        const data = await res.json();
        // Sort by interaction_count (desc), then by last_activity/created_at (desc)
        const sorted = (data.threads || []).sort((a: Thread, b: Thread) => {
          if (b.interaction_count !== undefined && a.interaction_count !== undefined) {
            return b.interaction_count - a.interaction_count;
          }
          if (b.last_activity && a.last_activity) {
            return new Date(b.last_activity).getTime() - new Date(a.last_activity).getTime();
          }
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
        setThreads(sorted);
      } catch (err) {
        setError("Failed to fetch threads");
      } finally {
        setLoading(false);
      }
    };
    fetchThreads();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-4 dark:text-gray-200">Discover</h1>
        <div className="flex flex-col md:flex-row gap-8">
          {/* Left: Threads */}
          <section className="flex-1">
            <h2 className="text-2xl font-bold mb-6 dark:text-gray-200">Trending Threads</h2>
            <div className="space-y-4">
              {threads.map((thread) => (
                <Link
                  key={thread.thread_id}
                  to={`/thread/${thread.thread_id}`}
                  className="block p-4 bg-white dark:bg-gray-700 rounded-lg shadow hover:shadow-md transition"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-bold text-lg dark:text-gray-200">{thread.title}</div>
                      <div className="text-gray-500 dark:text-gray-300 text-sm">{thread.body.slice(0, 80)}...</div>
                    </div>
                    {thread.interaction_count !== undefined && (
                      <div className="ml-4 text-sm text-mal-blue font-semibold">
                        {thread.interaction_count} interactions
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-400 mt-2">
                    By {thread.created_by} • {new Date(thread.created_at).toLocaleString()}
                  </div>
                </Link>
              ))}
            </div>
          </section>
          {/* Right: People you may know */}
          <aside className="w-full md:w-80 flex-shrink-0">
            <h2 className="text-2xl font-bold mb-6 dark:text-gray-200">People you may know</h2>
            <div className="overflow-x-auto">
              <div className="flex flex-col space-y-6">
                {users.map((user) => (
                  user.username !== currentUser && (
                    <div
                      key={user.username}
                      className="flex-shrink-0 w-full p-4 bg-white dark:bg-gray-700 rounded-lg shadow hover:shadow-md transition"
                    >
                      <img
                        src={user.profile_picture || "https://ui-avatars.com/api/?name=" + user.username}
                        alt={user.username}
                        className="w-14 h-14 rounded-full object-cover mr-4 border"
                      />
                      <div>
                        <div className="font-bold text-lg dark:text-gray-200">{user.username}</div>
                        <div className="text-gray-500 dark:text-gray-300 text-sm">{user.bio}</div>
                        <Link
                          to={`/profile/${user.username}`}
                          className="mt-2 inline-block px-3 py-1 bg-mal-blue text-white text-xs rounded hover:bg-mal-blue-dark"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  )
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default DiscoverPage;
