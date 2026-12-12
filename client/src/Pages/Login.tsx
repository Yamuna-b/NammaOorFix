import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useAuth, getDefaultRouteForRole } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../types';

interface DemoAccount {
  label: string;
  email: string;
  password: string;
  bg: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: 'Citizen User', email: 'anya@example.com', password: 'Password123', bg: 'bg-green-500/20 hover:bg-green-500/30' },
  { label: 'EB Support Officer', email: 'eb@nammaoorfix.gov.in', password: 'Password123', bg: 'bg-blue-500/20 hover:bg-blue-500/30' },
  { label: 'Madurai Corp Officer', email: 'corp@nammaoorfix.gov.in', password: 'Password123', bg: 'bg-amber-500/20 hover:bg-amber-500/30' },
  { label: 'System Admin', email: 'admin@nammaoorfix.gov.in', password: 'Admin123', bg: 'bg-purple-500/20 hover:bg-purple-500/30' },
];

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleDemoClick = (email: string, password: string) => {
    setFormData({ email, password });
    if (error) setError('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', formData);
      if (response.data.status === 'success') {
        const loggedUser: User = response.data.data.user;
        login(loggedUser, response.data.token);
        navigate(getDefaultRouteForRole(loggedUser));
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(
        axiosErr.response?.data?.message ||
          'Login failed. Please check your credentials and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-red-500 to-yellow-400 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl backdrop-blur-lg bg-white/10 border border-white/20 shadow-lg p-6">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">NammaOorFix</h1>
          <p className="text-sm text-white/85 mt-1">Sign in to report or manage civic issues</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div role="alert" className="bg-red-900/40 border border-red-300 text-white px-3 py-2 rounded text-sm">
              {error}
            </div>
          )}

          <div>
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
          </div>

          <div>
            <input
              name="password"
              type="password"
              required
              placeholder="Password"
              className="w-full px-3 py-2 rounded-md bg-white/20 border border-white/30 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-yellow-300 sm:text-sm"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-md bg-gradient-to-r from-red-600 to-amber-500 text-white font-semibold hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="text-center text-sm text-white/90">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-yellow-100 underline font-medium">
              Sign up
            </Link>
          </p>

          <div className="mt-4 pt-3 border-t border-white/20 text-xs text-white bg-black/20 rounded-lg p-3 space-y-2">
            <p className="font-semibold text-yellow-200 uppercase tracking-wider text-[10px] text-center">
              Quick Demo Logins
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => handleDemoClick(account.email, account.password)}
                  className={`p-2 rounded text-left border border-white/15 transition cursor-pointer text-white flex flex-col justify-between ${account.bg}`}
                >
                  <span className="font-semibold text-[11px] text-yellow-100">{account.label}</span>
                  <span className="text-[10px] opacity-80 truncate">{account.email}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-center text-white/70">Click a role card to autofill credentials</p>
          </div>
        </form>
      </div>
    </div>
  );
}
