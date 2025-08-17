import { useState } from 'react';
import { Link } from 'react-router-dom';

const LoginForm = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:3000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: username, password }),
        credentials: 'include',
      });

      const result = await response.json();

      if (response.ok) {
        window.location.href = '/dashboard';
      } else {
        setError(result.message || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Error logging in:', err);
      setError('Failed to connect to server');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
      <div className="mx-auto max-w-xl p-6 bg-white dark:bg-gray-800 rounded shadow-sm">
        <h2 className="text-2xl font-semibold text-center mb-6 dark:text-gray-200">Login to ListiT</h2>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="username" className="block mb-1 text-sm font-medium dark:text-gray-300">
              Email
            </label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-mal-blue dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600"
              required
            />
          </div>

          <div className="mb-4">
            <div className="flex justify-between mb-1">
              <label htmlFor="password" className="block text-sm font-medium dark:text-gray-300">
                Password
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  id="showPassword"
                  checked={showPassword}
                  onChange={() => setShowPassword(!showPassword)}
                  className="h-3 w-3"
                />
                <label htmlFor="showPassword" className="text-xs text-gray-600 dark:text-gray-300">
                  Show Password
                </label>
              </div>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-mal-blue dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600"
              required
            />
          </div>

          {error && <div className="mb-4 text-red-500 dark:text-red-400 text-sm">{error}</div>}

          <button
            type="submit"
            className="w-full py-2 bg-mal-blue text-white rounded hover:bg-mal-darkblue transition-colors"
          >
            Login
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-300">Don't have an account yet?</p>
          <Link
            to="/signup"
            className="block w-full py-2 mt-2 border border-mal-blue text-mal-blue hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors rounded"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;