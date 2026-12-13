import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatRelativeTime,
  PRIORITY_COLORS,
  severityToPriority,
  STATUS_COLORS,
} from '../utils/issueHelpers';
import type { Issue } from '../types';
import '../styles/location.css';

interface IssueCardProps {
  issue: Issue;
  isLocal?: boolean;
}

export default function IssueCard({ issue, isLocal = false }: IssueCardProps) {
  const { user } = useAuth();
  const [upvotes, setUpvotes] = useState(issue.upvotes?.length || 0);
  const [downvotes, setDownvotes] = useState(issue.downvotes?.length || 0);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState(issue.comments || []);
  const [commentError, setCommentError] = useState('');
  const [commentPosting, setCommentPosting] = useState(false);
  const [acknowledged, setAcknowledged] = useState(Boolean(issue.acknowledged));
  const [status, setStatus] = useState(issue.status);

  const priorityLabel = issue.priority || severityToPriority(issue.severity);

  const handleAcknowledge = async () => {
    try {
      await api.post(`/issues/${issue._id}/acknowledge`, {});
      setAcknowledged(true);
      setStatus('Acknowledged');
    } catch (err) {
      console.error('Acknowledgment error:', err);
    }
  };

  const handleVote = async (type: 'upvote' | 'downvote') => {
    try {
      const res = await api.post(`/issues/${issue._id}/${type}`, {});
      const updated = res.data.data;
      setUpvotes(typeof updated?.upvotes === 'number' ? updated.upvotes : 0);
      setDownvotes(typeof updated?.downvotes === 'number' ? updated.downvotes : 0);
    } catch (err) {
      console.error('Vote error:', err);
    }
  };

  const handleComment = async () => {
    if (!comment.trim() || commentPosting) return;
    try {
      setCommentPosting(true);
      setCommentError('');
      const res = await api.post(`/api/complaints/${issue._id}/comments`, { text: comment.trim() });
      setComments([...comments, res.data.data.comment]);
      setComment('');
    } catch (err) {
      console.error('Comment error:', err);
      setCommentError('Could not post your comment. Please try again.');
    } finally {
      setCommentPosting(false);
    }
  };

  const canAcknowledge = (user?.role === 'official' || user?.role === 'admin') && !acknowledged;

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden location-transition ${isLocal ? 'local-issue-border' : ''}`}>
      <div className="p-4">
        <div className="flex justify-between items-start gap-2">
          <div>
            <span className="text-sm font-semibold text-gray-800">
              {issue.reportedBy?.username || issue.reportedBy?.name || 'Anonymous'}
            </span>
            <span className="text-xs text-gray-500 ml-2">
              {formatRelativeTime(issue.createdAt)}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {isLocal && <span className="local-issue-badge">Nearby</span>}
            {canAcknowledge && (
              <button
                type="button"
                onClick={handleAcknowledge}
                className="text-xs px-2.5 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition cursor-pointer"
              >
                Acknowledge
              </button>
            )}
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[status]}`}>
              {status}
            </span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[priorityLabel]}`}>
              {priorityLabel}
            </span>
          </div>
        </div>

        <Link to={`/issue/${issue._id}`} className="block mt-2.5 group">
          <h3 className="text-lg font-bold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-1">
            {issue.title || 'Untitled Issue'}
          </h3>
        </Link>
        <p className="text-sm text-gray-700 mt-1 mb-3 line-clamp-2">
          {issue.description || 'No description provided.'}
        </p>

        <div className="text-xs text-gray-600 grid grid-cols-2 gap-1 mb-3">
          <p><strong>Category:</strong> {issue.category}</p>
          <p><strong>Department:</strong> {issue.assignedDepartment || 'Unassigned'}</p>
          <p><strong>Ward:</strong> {issue.wardNumber || 'N/A'}</p>
          <p className="truncate"><strong>Location:</strong> {issue.location?.address || 'N/A'}</p>
        </div>

        {Array.isArray(issue.images) && issue.images.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            {issue.images.slice(0, 4).map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt={`Issue attachment ${idx + 1}`}
                className="w-full h-24 object-cover rounded-lg border border-gray-200"
              />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleVote('upvote')}
              className="bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer"
            >
              👍 {upvotes}
            </button>
            <button
              type="button"
              onClick={() => handleVote('downvote')}
              className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer"
            >
              👎 {downvotes}
            </button>
          </div>
          <Link to={`/issue/${issue._id}`} className="text-xs font-medium text-red-600 hover:underline">
            View Details & Timeline →
          </Link>
        </div>

        <div className="border-t border-gray-100 pt-2">
          <div className="flex gap-2 mb-2">
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment..."
              aria-label="Write a comment"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleComment(); } }}
              className="min-w-0 flex-1 border border-gray-200 rounded-lg px-2.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
            />
            <button
              type="button"
              onClick={handleComment}
              disabled={!comment.trim() || commentPosting}
              className="shrink-0 bg-slate-900 hover:bg-slate-700 text-white px-4 py-1 rounded-lg text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {commentPosting ? 'Posting…' : 'Send'}
            </button>
          </div>
          {commentError && <p role="alert" className="mb-2 text-xs text-red-600">{commentError}</p>}
          {comments.length > 0 && (
            <ul className="space-y-1 text-xs max-h-20 overflow-y-auto text-gray-700">
              {comments.slice(-3).map((c, i) => (
                <li key={c._id || i} className="pt-1 border-t border-gray-50">
                  <span className="font-semibold">{c.user?.username || c.user?.name || 'Citizen'}:</span>{' '}
                  {c.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
