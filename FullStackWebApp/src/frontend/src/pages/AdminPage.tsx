import { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import { useNavigate } from 'react-router-dom';

const AdminPage = () => {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    genre: ''
  });
  const [contentList, setContentList] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3000/isLoggedIn`, {
          credentials: "include",
        });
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
    const checkAdmin = async () => {
      try {
        const res = await fetch('http://localhost:3000/isLoggedIn', { credentials: 'include' });
        const data = await res.json();
        if (!data.loggedIn || data.username !== 'admin') {
          setError('Unauthorized: Admins only');
        } else {
          setUsername(data.username);
        }
      } catch {
        setError('Failed to check admin status');
      } finally {
        setLoading(false);
      }
    };
    checkAdmin();
  }, []);

  useEffect(() => {
    if (!error) {
      fetchContentList();
    }
  }, [error]);

  const fetchContentList = async () => {
    try {
      const res = await fetch('http://localhost:3000/displayContent', { credentials: 'include' });
      const data = await res.json();
      setContentList(data.content || []);
    } catch {
      setError('Failed to fetch content list');
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch('http://localhost:3000/admin/addContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add content');
      setSuccess('Content added successfully!');
      setForm({ title: '', description: '', category: '', genre: '' });
      fetchContentList();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (content_id) => {
    if (!window.confirm('Are you sure you want to delete this content?')) return;
    try {
      const res = await fetch(`http://localhost:3000/admin/deleteContent/${content_id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete content');
      setSuccess('Content deleted successfully!');
      fetchContentList();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-4 text-red-500">Admin Page</h1>
        <p className="text-red-500">{error}</p>
      </main>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-800">
      <Navbar />
      <main className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-4">Admin Panel</h1>
        <p className="mb-6 text-gray-600 dark:text-gray-300">Welcome, <span className="font-semibold">{username}</span>. Use this panel to manage the site.</p>

        <section className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Add New Content</h2>
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-700 p-6 rounded-lg shadow-md max-w-lg">
            <div className="mb-4">
              <label className="block font-semibold mb-1 dark:text-gray-200">Title</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                className="w-full border p-2 rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block font-semibold mb-1 dark:text-gray-200">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className="w-full border p-2 rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block font-semibold mb-1 dark:text-gray-200">Category</label>
              <input
                type="text"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full border p-2 rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                required
                placeholder="e.g. Movie, TV Show, Book"
              />
            </div>
            <div className="mb-4">
              <label className="block font-semibold mb-1 dark:text-gray-200">Genre</label>
              <input
                type="text"
                name="genre"
                value={form.genre}
                onChange={handleChange}
                className="w-full border p-2 rounded dark:bg-gray-600 dark:text-white dark:border-gray-500"
                required
                placeholder="e.g. Drama, Comedy"
              />
            </div>
            <button
              type="submit"
              className="bg-mal-blue text-white px-6 py-2 rounded hover:bg-mal-blue-dark transition-colors"
            >
              Add Content
            </button>
            {success && <p className="mt-4 text-green-600">{success}</p>}
            {error && <p className="mt-4 text-red-600">{error}</p>}
          </form>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-4">All Content</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white dark:bg-gray-700 rounded-lg shadow-md">
              <thead>
                <tr>
                  <th className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">ID</th>
                  <th className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">Title</th>
                  <th className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">Category</th>
                  <th className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">Genre</th>
                  <th className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">Actions</th>
                </tr>
              </thead>
              <tbody>
                {contentList.map((item) => (
                  <tr key={item.content_id}>
                    <td className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">{item.content_id}</td>
                    <td className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">{item.title}</td>
                    <td className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">{item.category}</td>
                    <td className="py-2 px-4 border-b dark:border-gray-600 dark:text-gray-200">{item.genre}</td>
                    <td className="py-2 px-4 border-b dark:border-gray-600">
                      <button
                        className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                        onClick={() => handleDelete(item.content_id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {contentList.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-4 text-gray-400 dark:text-gray-300">
                      No content available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
};

export default AdminPage;