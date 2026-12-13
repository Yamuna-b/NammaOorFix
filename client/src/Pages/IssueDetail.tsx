import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { api } from '../services/api';
import { cachedGet } from '../services/queryCache';
import { useAuth } from '../context/AuthContext';
import { ensureLeafletIcons } from '../utils/leafletSetup';
import {
  DEPARTMENTS,
  formatDate,
  PRIORITY_COLORS,
  severityToPriority,
  STATUS_COLORS,
  STATUSES,
} from '../utils/issueHelpers';
import type { Issue, IssueStatus } from '../types';

ensureLeafletIcons();

export default function IssueDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [statusInput, setStatusInput] = useState<IssueStatus>('Reported');
  const [deptInput, setDeptInput] = useState('');
  const [replyNote, setReplyNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const isOfficerOrAdmin = user?.role === 'official' || user?.role === 'admin';

  const fetchIssue = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const response = await cachedGet(`/api/complaints/${id}`);
      if (response.data.success) {
        const loaded: Issue = response.data.data.issue;
        setIssue(loaded);
        setStatusInput(loaded.status);
        setDeptInput(loaded.assignedDepartment || '');
      } else {
        setError(response.data.message || 'Failed to fetch issue details');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIssue();
  }, [fetchIssue]);

  const handleVote = async (type: 'upvote' | 'downvote') => {
    if (!id) return;
    try {
      await api.post(`/issues/${id}/${type}`, {});
      await fetchIssue();
    } catch (err) {
      console.error('Vote failed:', err);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newComment.trim()) return;
    try {
      setSubmittingComment(true);
      const response = await api.post(`/api/complaints/${id}/comments`, { text: newComment.trim() });
      if (response.data.success) {
        setNewComment('');
        await fetchIssue();
      }
    } catch {
      setError('Failed to add comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setUpdatingStatus(true);
      await api.patch(`/api/complaints/${id}/status`, {
        status: statusInput,
        assignedDepartment: deptInput || undefined,
        note: replyNote.trim() || undefined,
      });
      setReplyNote('');
      await fetchIssue();
    } catch {
      setError('Failed to update issue status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading issue details...</div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error || 'Issue not found'}</div>
          <Link to="/feed" className="text-red-600 hover:underline">
            Back to Public Feed
          </Link>
        </div>
      </div>
    );
  }

  const priorityLabel = issue.priority || severityToPriority(issue.severity);
  const timeline = [
    { status: 'Reported', date: issue.createdAt },
    ...(issue.acknowledgedAt ? [{ status: 'Acknowledged', date: issue.acknowledgedAt }] : []),
    ...(issue.status === 'In Progress' ? [{ status: 'In Progress', date: issue.updatedAt || issue.createdAt }] : []),
    ...(issue.resolvedAt || issue.status === 'Resolved'
      ? [{ status: 'Resolved', date: issue.resolvedAt || issue.updatedAt || issue.createdAt }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
              <h1 className="text-2xl font-bold text-gray-900">{issue.title}</h1>
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[issue.status]}`}>
                  {issue.status}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${PRIORITY_COLORS[priorityLabel]}`}>
                  {priorityLabel}
                </span>
              </div>
            </div>

            <div className="text-sm text-gray-600 mb-3">
              Category: <span className="font-medium text-gray-900">{issue.category}</span>
              {issue.assignedDepartment && (
                <>
                  {' '}• Department: <span className="font-medium text-blue-700">{issue.assignedDepartment}</span>
                </>
              )}
            </div>

            <p className="text-gray-700 mb-5 whitespace-pre-line">{issue.description}</p>

            {Array.isArray(issue.images) && issue.images.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                {issue.images.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={`Issue attachment ${idx + 1}`}
                    className="w-full h-52 object-cover rounded-lg border border-gray-200"
                  />
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-xs text-gray-600 pt-4 border-t border-gray-100">
              <div><strong>Reported by:</strong> {issue.reportedBy?.name || 'Citizen'}</div>
              <div><strong>Date:</strong> {formatDate(issue.createdAt)}</div>
              <div><strong>Ward:</strong> {issue.wardNumber || 'N/A'}</div>
              <div><strong>Zone:</strong> {issue.zoneNumber || 'N/A'}</div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4">Status Timeline</h2>
            <div className="space-y-3">
              {timeline.map((item, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <div>
                    <div className="font-medium text-sm text-gray-900">{item.status}</div>
                    <div className="text-xs text-gray-500">{formatDate(item.date)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {issue.location?.lat && issue.location?.lng && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-3">Pinned Location</h2>
              <div className="rounded-lg overflow-hidden border border-gray-300" style={{ height: '280px' }}>
                <MapContainer center={[issue.location.lat, issue.location.lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[issue.location.lat, issue.location.lng]}>
                    <Popup>{issue.location.address}</Popup>
                  </Marker>
                </MapContainer>
              </div>
              <p className="mt-2 text-xs text-gray-600">{issue.location.address}</p>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4">Comments ({issue.comments?.length || 0})</h2>
            <form onSubmit={handleCommentSubmit} className="mb-5">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                rows={3}
              />
              <button
                type="submit"
                disabled={!newComment.trim() || submittingComment}
                className="mt-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {submittingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </form>

            <div className="space-y-4">
              {(!issue.comments || issue.comments.length === 0) ? (
                <p className="text-sm text-gray-500">No comments yet.</p>
              ) : (
                issue.comments.map((comment, idx) => (
                  <div key={comment._id || idx} className="border-b border-gray-100 pb-3">
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-gray-900">{comment.user?.name || 'Citizen'}</span>
                        {comment.user?.role === 'admin' && (
                          <span className="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">Admin</span>
                        )}
                        {comment.user?.role === 'official' && (
                          <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">Officer</span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">{formatDate(comment.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-700">{comment.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4">Community Support</h2>
            <div className="flex gap-3 mb-4">
              <button
                type="button"
                onClick={() => handleVote('upvote')}
                className="flex-1 py-2 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-lg text-sm font-semibold cursor-pointer"
              >
                👍 Upvote ({issue.upvotes?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => handleVote('downvote')}
                className="flex-1 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-sm font-semibold cursor-pointer"
              >
                👎 Downvote ({issue.downvotes?.length || 0})
              </button>
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              <div className="flex justify-between">
                <span>Comments</span>
                <span className="font-medium">{issue.comments?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Official Replies</span>
                <span className="font-medium">{issue.officialReplies?.length || 0}</span>
              </div>
            </div>
          </div>

          {isOfficerOrAdmin && (
            <div className="bg-white rounded-xl shadow-sm border border-blue-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Officer / Admin Action</h2>
              <form onSubmit={handleStatusUpdate} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value as IssueStatus)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Assigned Department</label>
                  <select
                    value={deptInput}
                    onChange={(e) => setDeptInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  >
                    <option value="">Select Department</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Official Note</label>
                  <textarea
                    value={replyNote}
                    onChange={(e) => setReplyNote(e.target.value)}
                    rows={2}
                    placeholder="Add status update or action note..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={updatingStatus}
                  className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 cursor-pointer"
                >
                  {updatingStatus ? 'Updating...' : 'Save Official Update'}
                </button>
              </form>
            </div>
          )}

          {(issue.officialReplies?.length || 0) > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-4">Official Replies</h2>
              <div className="space-y-4">
                {issue.officialReplies.map((reply, idx) => (
                  <div key={reply._id || idx} className="border-l-4 border-blue-500 pl-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium text-xs text-gray-900">
                        {reply.user?.name || 'Official'} {reply.user?.department ? `(${reply.user.department})` : ''}
                      </span>
                      <span className="text-[11px] text-gray-500">{formatDate(reply.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-700">{reply.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-2">
            <Link to="/my-issues" className="block w-full text-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">
              My Issues
            </Link>
            <Link to="/feed" className="block w-full text-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm">
              Public Feed
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
