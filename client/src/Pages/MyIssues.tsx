import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { cachedGet } from '../services/queryCache';
import {
  formatDate,
  PRIORITY_COLORS,
  severityToPriority,
  STATUS_COLORS,
  STATUSES,
} from '../utils/issueHelpers';
import type { Issue, PaginationInfo } from '../types';

export default function MyIssues() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [pagination, setPagination] = useState<PaginationInfo>({ current: 1, pages: 1, total: 0 });

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        setLoading(true);
        const queryParams = new URLSearchParams({
          page: String(pagination.current),
          limit: '10',
        });
        if (filter !== 'all') queryParams.append('status', filter);

        const response = await cachedGet(`/api/complaints/my?${queryParams}`);
        if (response.data.success) {
          setIssues(response.data.data.issues);
          setPagination(response.data.data.pagination);
        } else {
          setError(response.data.message || 'Failed to fetch issues');
        }
      } catch {
        setError('Network error. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchIssues();
  }, [filter, pagination.current]);

  const handleFilterClick = (nextFilter: string) => {
    setFilter(nextFilter);
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  if (loading && issues.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading your issues...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <h1 className="text-2xl font-bold text-gray-900">My Reported Issues</h1>
            <Link to="/report" className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium">
              + Report New Issue
            </Link>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-2 mb-6">
            {['all', ...STATUSES].map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => handleFilterClick(statusKey)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  filter === statusKey
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {statusKey === 'all' ? `All (${pagination.total})` : statusKey}
              </button>
            ))}
          </div>

          {issues.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">
                {filter === 'all'
                  ? "You haven't reported any issues yet."
                  : `No issues with status "${filter}" found.`}
              </p>
              <Link to="/report" className="inline-block px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium">
                Report Your First Issue
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {issues.map((issue) => {
                const priorityLabel = issue.priority || severityToPriority(issue.severity);
                return (
                  <div key={issue._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                    <div className="flex justify-between items-start gap-3 mb-2">
                      <div className="min-w-0">
                        <Link to={`/issue/${issue._id}`} className="text-lg font-semibold text-gray-900 hover:text-red-600">
                          {issue.title}
                        </Link>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {issue.category} {issue.assignedDepartment ? `• ${issue.assignedDepartment}` : ''}
                        </p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[issue.status]}`}>
                          {issue.status}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${PRIORITY_COLORS[priorityLabel]}`}>
                          {priorityLabel}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-gray-700 mb-3 line-clamp-2">{issue.description}</p>

                    <div className="flex flex-wrap justify-between items-center text-xs text-gray-500 gap-2">
                      <span>Ward {issue.wardNumber || 'N/A'} • {issue.location?.address?.split(',')[0] || 'Madurai'}</span>
                      <span>{formatDate(issue.createdAt)}</span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                      <div className="flex gap-4">
                        <span>{issue.upvotes?.length || 0} upvotes</span>
                        <span>{issue.comments?.length || 0} comments</span>
                        {(issue.officialReplies?.length || 0) > 0 && (
                          <span className="text-blue-600 font-medium">{issue.officialReplies.length} official replies</span>
                        )}
                      </div>
                      <Link to={`/issue/${issue._id}`} className="text-red-600 font-medium hover:underline">
                        Track Status →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setPagination((p) => ({ ...p, current: p.current - 1 }))}
                disabled={pagination.current === 1}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {pagination.current} of {pagination.pages}
              </span>
              <button
                type="button"
                onClick={() => setPagination((p) => ({ ...p, current: p.current + 1 }))}
                disabled={pagination.current === pagination.pages}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
