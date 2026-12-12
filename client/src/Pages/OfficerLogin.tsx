import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../types';

export default function OfficerLogin() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/login', formData);
      const loggedUser: User = response.data.data.user;
      if (loggedUser.role === 'admin' || (loggedUser.role === 'official' && loggedUser.isVerified)) {
        login(loggedUser, response.data.token);
        navigate('/official-view');
      } else {
        setError('Access denied. Verified officer credentials required.');
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message || 'Officer login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center text-white">
          <h1 className="text-3xl font-bold">Officer Portal</h1>
          <p className="mt-1 text-blue-100">NammaOorFix Department Sign In</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="officer-email" className="block text-sm font-medium text-gray-700">
                Department Email
              </label>
              <input
                id="officer-email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="eb@nammaoorfix.gov.in"
              />
            </div>
            <div>
              <label htmlFor="officer-password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                id="officer-password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div role="alert" className="bg-red-50 border border-red-300 text-red-700 px-3 py-2 rounded text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In as Officer'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm">
            <Link to="/login" className="text-blue-600 hover:underline">
              Back to Citizen Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
