import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      const response = await api.post('/auth/register', {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        name: formData.name || formData.username,
      });

      if (response.data.status === 'success') {
        login(response.data.data.user, response.data.token);
        navigate('/user-view');
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-red-500 to-yellow-400 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl backdrop-blur-lg bg-white/10 border border-white/20 shadow-lg p-6">
        <h2 className="text-center text-2xl font-bold text-white mb-6">Create your account</h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div role="alert" className="bg-red-900/40 border border-red-300 text-white px-3 py-2 rounded text-sm">
              {error}
            </div>
          )}

          <input
            name="username"
            type="text"
            required
            placeholder="Username"
            className="w-full px-3 py-2 rounded-md bg-white/20 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-yellow-300 sm:text-sm"
            value={formData.username}
            onChange={handleChange}
            disabled={loading}
          />

          <input
            name="email"
            type="email"
            required
            placeholder="Email address"
            className="w-full px-3 py-2 rounded-md bg-white/20 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-yellow-300 sm:text-sm"
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
          />

          <input
            name="name"
            type="text"
            placeholder="Full Name (optional)"
            className="w-full px-3 py-2 rounded-md bg-white/20 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-yellow-300 sm:text-sm"
            value={formData.name}
            onChange={handleChange}
            disabled={loading}
          />

          <input
            name="password"
            type="password"
            required
            placeholder="Password (min. 6 characters)"
            className="w-full px-3 py-2 rounded-md bg-white/20 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-yellow-300 sm:text-sm"
            value={formData.password}
            onChange={handleChange}
            disabled={loading}
          />

          <input
            name="confirmPassword"
            type="password"
            required
            placeholder="Confirm Password"
            className="w-full px-3 py-2 rounded-md bg-white/20 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-yellow-300 sm:text-sm"
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-md bg-gradient-to-r from-red-600 to-amber-500 text-white font-semibold hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating account...' : 'Sign up'}
          </button>

          <p className="text-center text-sm text-white/90">
            Already have an account?{' '}
            <Link to="/login" className="text-yellow-100 underline font-medium">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
