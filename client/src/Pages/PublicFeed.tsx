import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { cachedGet } from '../services/queryCache';
import {
  CATEGORIES,
  formatDate,
  PRIORITY_COLORS,
  severityToPriority,
  STATUS_COLORS,
  STATUSES,
} from '../utils/issueHelpers';
import type { Issue, PaginationInfo, Ward } from '../types';

export default function PublicFeed() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    wardNumber: '',
    sort: 'recent',
  });
  const [pagination, setPagination] = useState<PaginationInfo>({ current: 1, pages: 1, total: 0 });
  const [wards, setWards] = useState<Ward[]>([]);

  const fetchIssues = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: String(pagination.current),
        limit: '12',
        sort: filters.sort,
      });
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.wardNumber) queryParams.append('wardNumber', filters.wardNumber);

      const response = await cachedGet(`/api/complaints?${queryParams}`);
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
  }, [filters, pagination.current]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  useEffect(() => {
    cachedGet('/wards')
      .then((res) => {
        if (res.data?.data?.wards) setWards(res.data.data.wards);
      })
      .catch((err) => console.error('Error fetching wards:', err));
  }, []);

  const handleFilterChange = (name: string, value: string) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const handleUpvote = async (issueId: string) => {
    try {
      await api.post(`/issues/${issueId}/upvote`, {});
      fetchIssues();
    } catch (err) {
      console.error('Error upvoting:', err);
    }
  };

  const clearFilters = () => {
    setFilters({ status: '', category: '', wardNumber: '', sort: 'recent' });
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Public Issue Feed</h1>
            <Link to="/report" className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium">
              + Report New Issue
            </Link>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <div className="bg-gray-50 rounded-lg p-4 mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Ward</label>
              <select
                value={filters.wardNumber}
                onChange={(e) => handleFilterChange('wardNumber', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All Wards</option>
                {wards.map((ward) => (
                  <option key={ward._id} value={ward.wardNumber}>
                    Ward {ward.wardNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sort By</label>
              <select
                value={filters.sort}
                onChange={(e) => handleFilterChange('sort', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="recent">Most Recent</option>
                <option value="popular">Most Popular</option>
                <option value="urgent">Most Urgent</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg hover:bg-white text-sm font-medium cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {loading && issues.length === 0 ? (
            <p className="mb-4 text-sm text-gray-500" role="status">Loading issue reports…</p>
          ) : (
            <p className="mb-4 text-sm text-gray-600">
              {loading ? 'Updating results… ' : ''}Showing {issues.length} of {pagination.total} issues
            </p>
          )}

          {loading && issues.length === 0 ? (
            <div className="text-center py-12 text-gray-500">Loading public feed...</div>
          ) : issues.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">No issues found matching your criteria.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {issues.map((issue) => {
                const priorityLabel = issue.priority || severityToPriority(issue.severity);
                return (
                  <div key={issue._id} className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow flex flex-col">
                    <Link to={`/issue/${issue._id}`} className="text-base font-semibold text-gray-900 hover:text-red-600 line-clamp-2 mb-2">
                      {issue.title}
                    </Link>

                    <div className="flex gap-2 mb-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[issue.status]}`}>
                        {issue.status}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_COLORS[priorityLabel]}`}>
                        {priorityLabel}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 mb-2">
                      {issue.category} {issue.assignedDepartment ? `• ${issue.assignedDepartment}` : ''}
                    </p>
                    <p className="text-sm text-gray-700 mb-3 line-clamp-3 flex-1">{issue.description}</p>

                    <div className="flex justify-between items-center text-xs text-gray-500 mb-2">
                      <span>Ward {issue.wardNumber || 'N/A'}</span>
                      <span>{formatDate(issue.createdAt)}</span>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                      <div className="flex gap-3 text-xs text-gray-500">
                        <span>{issue.upvotes?.length || 0} upvotes</span>
                        <span>{issue.comments?.length || 0} comments</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUpvote(issue._id)}
                        className="text-xs px-2.5 py-1 bg-red-50 text-red-700 rounded-md hover:bg-red-100 font-medium cursor-pointer"
                      >
                        👍 Upvote
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-8">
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
