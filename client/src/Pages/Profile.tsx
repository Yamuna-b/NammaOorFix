import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { STATUS_COLORS } from '../utils/issueHelpers';
import type { Issue } from '../types';

interface ProfileData {
  name: string;
  username: string;
  email: string;
  role: string;
  department?: string | null;
  bio: string;
  avatar: string;
  issues: number;
  issuesList: Issue[];
}

export default function Profile() {
  const { user: authUser, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');

  const [profile, setProfile] = useState<ProfileData>({
    name: authUser?.name || 'User',
    username: authUser?.username || 'user',
    email: authUser?.email || '',
    role: authUser?.role || 'user',
    department: authUser?.department || null,
    bio: '',
    avatar: '',
    issues: 0,
    issuesList: [],
  });

  const [editData, setEditData] = useState({ name: '', username: '', bio: '' });

  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=ef4444&color=fff`;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/user/me');
        const data = res.data;
        setProfile({
          name: data.name || '',
          username: data.username || '',
          email: data.email || '',
          role: data.role || 'user',
          department: data.department || null,
          bio: data.bio || '',
          avatar: data.avatar || '',
          issues: data.issues || 0,
          issuesList: data.issuesList || [],
        });
        setEditData({
          name: data.name || '',
          username: data.username || '',
          bio: data.bio || '',
        });
        setAvatarPreview(data.avatar || '');
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('name', editData.name);
      formData.append('username', editData.username);
      formData.append('bio', editData.bio);
      if (avatarFile) formData.append('avatar', avatarFile);

      const res = await api.put('/user/update', formData);
      const updated = res.data;
      setProfile((prev) => ({
        ...prev,
        name: updated.name,
        username: updated.username,
        bio: updated.bio || '',
        avatar: updated.avatar || prev.avatar,
      }));
      if (authUser) {
        updateUser({
          ...authUser,
          name: updated.name,
          username: updated.username,
          bio: updated.bio,
          avatar: updated.avatar,
        });
      }
      setIsEditing(false);
    } catch {
      alert('Error saving profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <main className="max-w-4xl mx-auto">
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-red-500 to-yellow-400 relative">
            <div className="absolute -bottom-14 left-6">
              <img
                className="h-28 w-28 rounded-full border-4 border-white object-cover shadow-md bg-white"
                src={avatarPreview || defaultAvatar}
                alt="Profile avatar"
              />
            </div>
          </div>

          <div className="pt-16 px-6 pb-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              {!isEditing ? (
                <>
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize">
                        {profile.role}
                        {profile.department ? ` • ${profile.department}` : ''}
                      </span>
                    </div>
                    <p className="text-red-600 text-sm">@{profile.username} • {profile.email}</p>
                    {profile.bio && <p className="mt-3 text-gray-700 text-sm max-w-xl">{profile.bio}</p>}
                  </div>
                  {!loading && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="px-5 py-2 rounded-lg font-medium text-sm bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Edit Profile
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full space-y-3">
                  <input
                    className="border border-gray-300 rounded-lg px-3 py-2 w-full text-sm"
                    placeholder="Name"
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  />
                  <input
                    className="border border-gray-300 rounded-lg px-3 py-2 w-full text-sm"
                    placeholder="Username"
                    value={editData.username}
                    onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                  />
                  <textarea
                    className="border border-gray-300 rounded-lg px-3 py-2 w-full text-sm"
                    placeholder="Short bio..."
                    rows={3}
                    value={editData.bio}
                    onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                  />
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Profile Picture</label>
                    <input type="file" accept="image/*" onChange={handleAvatarChange} className="text-sm" />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-5 py-2 rounded-lg bg-gray-200 text-gray-800 text-sm font-medium hover:bg-gray-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Reported Issues ({profile.issues})
                </h2>
                <Link to="/report" className="text-sm font-medium text-red-600 hover:underline">
                  + Report New Issue
                </Link>
              </div>

              {loading ? (
                <p className="text-sm text-gray-500 animate-pulse">Loading issues...</p>
              ) : profile.issuesList.length === 0 ? (
                <p className="text-sm text-gray-500">You have not reported any issues yet.</p>
              ) : (
                <div className="space-y-3">
                  {profile.issuesList.map((issue) => (
                    <Link
                      key={issue._id}
                      to={`/issue/${issue._id}`}
                      className="block border border-gray-200 rounded-lg p-4 hover:shadow-sm transition"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-semibold text-gray-900 hover:text-red-600">{issue.title}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[issue.status]}`}>
                          {issue.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">{issue.description}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
