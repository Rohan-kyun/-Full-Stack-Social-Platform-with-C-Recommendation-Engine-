import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import { SunIcon, MoonIcon } from './icons';

const Navbar = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('all');

  useEffect(() => {
    // Check login status
    const checkLoginStatus = async () => {
      try {
        const response = await fetch('http://localhost:3000/isLoggedIn', {
          method: 'GET',
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          const profileRes = await fetch(
            `http://localhost:3000/getUserProfile?username=${data.username}`,
            { credentials: 'include' }
          );
          const profileData = await profileRes.json();
          setProfilePicture(profileData.profile_picture);
          setIsLoggedIn(true);
          setUsername(data.username);
        }
      } catch (error) {
        console.error('Error checking login status:', error);
        setIsLoggedIn(false);
      }
    };

    // Check localStorage for saved theme
    const savedTheme = localStorage.getItem('theme') || 
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setDarkMode(savedTheme === 'dark');
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');

    checkLoginStatus();
  }, []);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', darkMode ? 'light' : 'dark');
  };

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}&type=${searchType}`);
    }
  };

  return (
    <header className="w-full">
      <div className="flex items-center justify-between bg-white p-2 shadow-sm dark:bg-gray-800 dark:text-white">
        <Link to="/" className="text-2xl font-bold text-mal-blue dark:text-white">
          ListiT
        </Link>

        <div className="flex gap-2 items-center">
          {isLoggedIn ? (
            <div className="flex items-center gap-4">
              <Link to={`/profile/${username}`} className="text-mal-blue font-medium dark:text-white">
                Welcome, {username}!
              </Link>
              {isLoggedIn && (
                <Zoom>
                  <img
                    src={profilePicture || '/default.jpg'}
                    alt="Profile"
                    className="w-10 h-10 rounded-full cursor-pointer ml-4 border-2 border-white hover:border-blue-500 transition-all dark:border-gray-800"
                    onClick={() => navigate(`/profile/${username}`)}
                  />
                </Zoom>
              )}
              <button
                onClick={async () => {
                  try {
                    await fetch('http://localhost:3000/logout', {
                      method: 'GET',
                      credentials: 'include',
                    });
                    setIsLoggedIn(false);
                    setUsername('');
                    setProfilePicture('');
                    navigate('/login');
                  } catch (error) {
                    console.error('Error logging out:', error);
                  }
                }}
                className="rounded border border-mal-blue px-4 py-1 text-mal-blue hover:bg-mal-blue hover:text-white transition-colors dark:border-white dark:text-white dark:hover:bg-gray-700"
              >
                Logout
              </button>
              <button
                className="rounded border border-mal-blue px-4 py-1 text-mal-blue hover:bg-mal-blue hover:text-white transition-colors dark:border-white dark:text-white dark:hover:bg-gray-700"
                onClick={() => {
                  navigate('/messages');
                }}
              >
                Messages
              </button>
              <button 
                onClick={toggleDarkMode}
                className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                {darkMode ? (
                  <SunIcon className="w-6 h-6" />
                ) : (
                  <MoonIcon className="w-6 h-6" />
                )}
              </button>
            </div>
          ) : (
            <>
              <a
                href="/login"
                className="rounded border border-mal-blue px-4 py-1 text-mal-blue hover:bg-mal-blue hover:text-white transition-colors dark:border-white dark:text-white dark:hover:bg-gray-700"
              >
                Login
              </a>
              <a
                href="/signup"
                className="rounded bg-mal-blue px-4 py-1 text-white hover:bg-mal-blue-dark transition-colors dark:bg-gray-700 dark:hover:bg-gray-600"
              >
                Sign Up
              </a>
              <button 
                onClick={toggleDarkMode}
                className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                {darkMode ? (
                  <SunIcon className="w-6 h-6" />
                ) : (
                  <MoonIcon className="w-6 h-6" />
                )}
              </button>
            </>
          )}
        </div>
      </div>

      <nav className="bg-mal-blue dark:bg-gray-800 text-white dark:text-gray-100">
        <div className="container mx-auto flex items-center">
          <div className="flex space-x-1">
            <Link to="/dashboard?category=Movie" className="px-4 py-2 hover:bg-mal-blue-dark dark:hover:bg-gray-700">
              Movie
            </Link>
            <Link to="/dashboard?category=TV+Show" className="px-4 py-2 hover:bg-mal-blue-dark dark:hover:bg-gray-700">
              TV Show
            </Link>
            <Link to="/dashboard?category=Book" className="px-4 py-2 hover:bg-mal-blue-dark dark:hover:bg-gray-700">
              Book
            </Link>
            <Link to="/dashboard?category=Music" className="px-4 py-2 hover:bg-mal-blue-dark dark:hover:bg-gray-700">
              Music
            </Link>
            <Link to="/dashboard?category=Game" className="px-4 py-2 hover:bg-mal-blue-dark dark:hover:bg-gray-700">
              Game
            </Link>
            <Link to="/discover" className="px-4 py-2 hover:bg-mal-blue-dark dark:hover:bg-gray-700">
              Discover
            </Link>
            {username === "admin" && (
              <Link to="/admin" className="px-4 py-2 hover:bg-mal-blue-dark text-yellow-300 font-bold dark:hover:bg-gray-700">
                Admin Panel
              </Link>
            )}
          </div>

          <div className="ml-auto flex items-center">
            <form onSubmit={handleSearch} className="flex items-center">
              <select
                className="h-[26px] rounded-l border border-r-0 border-gray-300 bg-white px-1 text-xs text-gray-700 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
              >
                <option value="all">All</option>
                <option value="Movie">Movies</option>
                <option value="TV Show">TV Shows</option>
                <option value="Book">Books</option>
                <option value="Music">Music</option>
                <option value="Game">Games</option>
                <option value="People">People</option>
                <option value="Discussions">Discussions</option>
                <option value="Comments">Comments</option>
              </select>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search People or Content..."
                className="h-[26px] w-48 border border-gray-300 px-2 text-xs text-gray-700 dark:bg-gray-700 dark:text-white dark:border-gray-600"
              />
              <button
                type="submit"
                className="h-[26px] rounded-r bg-gray-200 px-2 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3 w-3 text-gray-700 dark:text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;