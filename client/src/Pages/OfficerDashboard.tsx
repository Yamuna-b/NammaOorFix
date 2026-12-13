import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { cachedGet } from '../services/queryCache';
import { useAuth } from '../context/AuthContext';
import HotspotMap from '../Components/HotspotMap';
import StatusUpdateModal from '../Components/StatusUpdateModal';
import {
  DEPARTMENTS,
  formatDate,
  PRIORITIES,
  PRIORITY_COLORS,
  severityToPriority,
  STATUS_COLORS,
  STATUSES,
} from '../utils/issueHelpers';
import type { HotspotCluster, Issue, IssueStatus } from '../types';

export default function OfficerDashboard() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [clusters, setClusters] = useState<HotspotCluster[]>([]);
  const [mapMode, setMapMode] = useState<'clusters' | 'markers'>('clusters');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const [filters, setFilters] = useState({
    department: user?.department || '',
    status: '',
    priority: '',
    search: '',
  });

  const fetchOfficerData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ limit: '100', sort: 'urgent' });
      if (filters.department) params.append('department', filters.department);
      if (filters.status) params.append('status', filters.status);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.search) params.append('search', filters.search);

      const clusterParams = new URLSearchParams();
      if (filters.department) clusterParams.append('department', filters.department);
      if (filters.status) clusterParams.append('status', filters.status);
      if (filters.priority) clusterParams.append('priority', filters.priority);
      if (filters.search) clusterParams.append('search', filters.search);

      const [issuesRes, clusterRes] = await Promise.all([
        cachedGet(`/api/complaints?${params}`),
        cachedGet(`/issues/clustered?${clusterParams}`),
      ]);

      if (issuesRes.data.success) {
        setIssues(issuesRes.data.data.issues || []);
      }
      if (clusterRes.data.status === 'success') {
        setClusters(clusterRes.data.data.clusters || []);
      }
    } catch {
      setError('Failed to load officer dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchOfficerData();
  }, [fetchOfficerData]);

  const handleStatusSubmit = async (
    issueId: string,
    payload: { status: IssueStatus; assignedDepartment: string; note: string }
  ) => {
    await api.patch(`/api/complaints/${issueId}/status`, payload);
    await fetchOfficerData();
  };

  const openCount = issues.filter((i) => i.status !== 'Resolved').length;
  const urgentCount = issues.filter((i) => i.severity === 'red' || i.priority === 'Urgent').length;
  const resolvedCount = issues.filter((i) => i.status === 'Resolved').length;

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Officer Operations Dashboard</h1>
            <p className="text-sm text-gray-600">
              {user?.department
                ? `Assigned Department: ${user.department} (toggle filter for all departments)`
                : 'Municipal Command View'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMapMode('clusters')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                mapMode === 'clusters' ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-700'
              }`}
            >
              Hotspot Clusters ({clusters.length})
            </button>
            <button
              type="button"
              onClick={() => setMapMode('markers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                mapMode === 'markers' ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-700'
              }`}
            >
              Individual Pins ({issues.length})
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="text-2xl font-bold text-gray-900">{loading ? '—' : issues.length}</div>
            <div className="text-xs text-gray-500">Filtered Issues</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="text-2xl font-bold text-orange-600">{loading ? '—' : openCount}</div>
            <div className="text-xs text-gray-500">Open Backlog</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="text-2xl font-bold text-red-600">{loading ? '—' : urgentCount}</div>
            <div className="text-xs text-gray-500">Urgent Priority</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="text-2xl font-bold text-green-600">{loading ? '—' : resolvedCount}</div>
            <div className="text-xs text-gray-500">Resolved</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Department</label>
              <select
                aria-label="Filter by department"
                value={filters.department}
                onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              >
                <option value="">All Departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select
                aria-label="Filter by status"
                value={filters.status}
                onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              >
                <option value="">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Urgency / Priority</label>
              <select
                aria-label="Filter by urgency"
                value={filters.priority}
                onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              >
                <option value="">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                placeholder="Search title or address..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setFilters({ department: '', status: '', priority: '', search: '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* Hotspot Map */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            <h2 className="text-lg font-semibold text-gray-900">
              {mapMode === 'clusters' ? 'Geospatial Hotspot Clustering Map (K-Means)' : 'Filtered Issue Pins'}
            </h2>
            <span className="text-xs text-gray-500">
              Click any hotspot circle to inspect clustered issues & urgency score
            </span>
          </div>
          <HotspotMap clusters={clusters} issues={issues} mode={mapMode} height="380px" />
        </div>

        {/* Issues Queue Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Issue Resolution Queue</h2>
          {loading ? (
            <p className="text-sm text-gray-500">Loading issues...</p>
          ) : issues.length === 0 ? (
            <p className="text-sm text-gray-500">No issues match the selected filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Issue</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Urgency</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ward</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reported</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {issues.map((issue) => {
                    const priorityLabel = issue.priority || severityToPriority(issue.severity);
                    return (
                      <tr key={issue._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">
                          <Link to={`/issue/${issue._id}`} className="hover:text-red-600">
                            {issue.title}
                          </Link>
                          <div className="text-xs text-gray-500">{issue.category}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-700">{issue.assignedDepartment || 'Unassigned'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_COLORS[priorityLabel]}`}>
                            {priorityLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[issue.status]}`}>
                            {issue.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{issue.wardNumber || 'N/A'}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(issue.createdAt)}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedIssue(issue)}
                            className="text-red-600 hover:text-red-800 font-medium cursor-pointer"
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <StatusUpdateModal
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
        onSubmit={handleStatusSubmit}
      />
    </div>
  );
}
