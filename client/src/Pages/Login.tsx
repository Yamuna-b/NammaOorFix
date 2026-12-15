import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useAuth, getDefaultRouteForRole } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../types';

interface DemoAccount {
  label: string;
  department: string;
  email: string;
  password: string;
  accent: string;
  initials: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: 'Citizen', department: 'Report and track issues', email: 'anya@example.com', password: 'Password123', accent: 'bg-emerald-50 text-emerald-900 border-emerald-200', initials: 'C' },
  { label: 'EB Officer', department: 'Electricity', email: 'eb@nammaoorfix.gov.in', password: 'Password123', accent: 'bg-blue-50 text-blue-900 border-blue-200', initials: 'EB' },
  { label: 'Corporation Officer', department: 'Madurai Corporation', email: 'corp@nammaoorfix.gov.in', password: 'Password123', accent: 'bg-amber-50 text-amber-900 border-amber-200', initials: 'MC' },
  { label: 'PWD Officer', department: 'Roads & Highways', email: 'pwd@nammaoorfix.gov.in', password: 'Password123', accent: 'bg-orange-50 text-orange-900 border-orange-200', initials: 'PWD' },
  { label: 'Water Officer', department: 'Water Supply', email: 'water@nammaoorfix.gov.in', password: 'Password123', accent: 'bg-cyan-50 text-cyan-900 border-cyan-200', initials: 'WS' },
  { label: 'Health Officer', department: 'Public Health', email: 'health@nammaoorfix.gov.in', password: 'Password123', accent: 'bg-rose-50 text-rose-900 border-rose-200', initials: 'H' },
  { label: 'System Admin', department: 'Platform administration', email: 'admin@nammaoorfix.gov.in', password: 'Admin123', accent: 'bg-violet-50 text-violet-900 border-violet-200', initials: 'A' },
];

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleDemoClick = (email: string, password: string) => {
    setFormData({ email, password });
    setError('');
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
      setError(axiosErr.response?.data?.message || 'Login failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:grid lg:place-items-center lg:py-12">
      <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 lg:grid lg:grid-cols-[.9fr_1.1fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-slate-950 p-7 text-white sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-red-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative">
            <div className="mb-12 flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-red-600 text-lg font-black shadow-lg shadow-red-950/30">N</div>
              <div className="text-lg font-bold tracking-tight">Namma<span className="text-red-400">Oor</span>Fix</div>
            </div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[.22em] text-red-300">Madurai • Civic response</p>
            <h1 className="max-w-lg text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Better streets start with being heard.</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-300 sm:text-base">Report local problems, follow every update, and see city teams respond in one shared place.</p>
          </div>
          <div className="relative mt-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
            <div><p className="text-xl font-bold">01</p><p className="mt-1 text-xs text-slate-400">Report an issue</p></div>
            <div><p className="text-xl font-bold">02</p><p className="mt-1 text-xs text-slate-400">Track progress</p></div>
            <div><p className="text-xl font-bold">03</p><p className="mt-1 text-xs text-slate-400">See it resolved</p></div>
          </div>
        </section>

        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mx-auto max-w-xl">
            <div className="mb-7">
              <p className="text-sm font-semibold text-red-600">Welcome back</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Sign in to your account</h2>
              <p className="mt-2 text-sm text-slate-500">Use your account or choose a role below to preview the app.</p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email address</label>
                <input id="login-email" name="email" type="email" autoComplete="username" required placeholder="you@example.com" className="w-full px-3.5 py-2.5 text-sm" value={formData.email} onChange={handleChange} disabled={loading} />
              </div>
              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <input id="login-password" name="password" type="password" autoComplete="current-password" required placeholder="Enter your password" className="w-full px-3.5 py-2.5 text-sm" value={formData.password} onChange={handleChange} disabled={loading} />
              </div>
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-red-600 py-3 text-sm font-semibold text-white shadow-md shadow-red-600/15 hover:bg-red-700 disabled:cursor-wait disabled:opacity-60">
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
              <p className="text-center text-sm text-slate-500">New to NammaOorFix? <Link to="/register" className="font-semibold text-red-600 hover:text-red-700">Create an account</Link></p>
            </form>

            <div className="mt-7 border-t border-slate-100 pt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">Explore a role</h3>
                <span className="text-xs text-slate-500">Select a card to fill sign-in</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button key={account.email} type="button" onClick={() => handleDemoClick(account.email, account.password)} className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${account.accent}`}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/80 text-xs font-bold">{account.initials}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{account.label}</span>
                      <span className="block truncate text-xs text-slate-700">{account.department}</span>
                    </span>
                    <span aria-hidden="true" className="text-sm text-slate-700 transition group-hover:translate-x-0.5">→</span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-center text-xs text-slate-600">Demo accounts are for previewing the citizen, department, and admin workflows.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
