import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { cachedGet } from '../services/queryCache';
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
import type { Department, HotspotCluster, Issue, IssueStatus, User } from '../types';

export default function AdminDashboard() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [clusters, setClusters] = useState<HotspotCluster[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [mapMode, setMapMode] = useState<'clusters' | 'markers'>('clusters');
  const [activeTab, setActiveTab] = useState<'issues' | 'users'>('issues');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const [filters, setFilters] = useState({
    department: '',
    status: '',
    priority: '',
    search: '',
  });

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ limit: '100' });
      if (filters.department) params.append('department', filters.department);
      if (filters.status) params.append('status', filters.status);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.search) params.append('search', filters.search);

      const clusterParams = new URLSearchParams();
      if (filters.department) clusterParams.append('department', filters.department);
      if (filters.status) clusterParams.append('status', filters.status);
      if (filters.priority) clusterParams.append('priority', filters.priority);
      if (filters.search) clusterParams.append('search', filters.search);

      const [issuesRes, clustersRes, usersRes] = await Promise.all([
        cachedGet(`/api/complaints?${params}`),
        cachedGet(`/issues/clustered?${clusterParams}`),
        cachedGet('/admin/users'),
      ]);

      if (issuesRes.data.success) setIssues(issuesRes.data.data.issues || []);
      if (clustersRes.data.status === 'success') setClusters(clustersRes.data.data.clusters || []);
      if (usersRes.data.status === 'success') setUsers(usersRes.data.data.users || []);
    } catch {
      setError('Failed to fetch admin dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleStatusSubmit = async (
    issueId: string,
    payload: { status: IssueStatus; assignedDepartment: string; note: string }
  ) => {
    await api.patch(`/api/complaints/${issueId}/status`, payload);
    await fetchDashboardData();
  };

  const handleVerifyOfficial = async (userId: string, department: Department) => {
    try {
      await api.post(`/admin/users/${userId}/verify`, { department, role: 'official' });
      await fetchDashboardData();
    } catch {
      setError('Failed to verify officer.');
    }
  };

  const openIssues = issues.filter((i) => i.status !== 'Resolved').length;
  const resolvedIssues = issues.filter((i) => i.status === 'Resolved').length;

  return (
    <div className="min-h-screen bg-gray-100 py-6 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('issues')}
              className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === 'issues' ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-700'
              }`}
            >
              Issues & Hotspots
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                activeTab === 'users' ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-700'
              }`}
            >
              Users & Officers ({loading ? '…' : users.length})
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="text-2xl font-bold text-gray-900">{loading ? '—' : issues.length}</div>
            <div className="text-xs text-gray-500">Total Issues</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="text-2xl font-bold text-orange-600">{loading ? '—' : openIssues}</div>
            <div className="text-xs text-gray-500">Open Issues</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="text-2xl font-bold text-green-600">{loading ? '—' : resolvedIssues}</div>
            <div className="text-xs text-gray-500">Resolved Issues</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="text-2xl font-bold text-purple-600">{loading ? '—' : users.length}</div>
            <div className="text-xs text-gray-500">Total Users</div>
          </div>
        </div>

        {activeTab === 'issues' ? (
          <>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={filters.department}
                onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg"
              >
                <option value="">All Departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={filters.status}
                onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg"
              >
                <option value="">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={filters.priority}
                onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg"
              >
                <option value="">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Search issues..."
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => setFilters({ department: '', status: '', priority: '', search: '' })}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 cursor-pointer"
              >
                Clear Filters
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-lg font-semibold text-gray-900">Hotspot Clustering Map</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMapMode('clusters')}
                    className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                      mapMode === 'clusters' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    Clusters ({loading ? '…' : clusters.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode('markers')}
                    className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                      mapMode === 'markers' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    Markers ({loading ? '…' : issues.length})
                  </button>
                </div>
              </div>
              <HotspotMap clusters={clusters} issues={issues} mode={mapMode} height="340px" />
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-4">Issues Management</h2>
              {loading ? (
                <p className="text-sm text-gray-500">Loading...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Issue</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ward</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {issues.map((issue) => {
                        const priorityLabel = issue.priority || severityToPriority(issue.severity);
                        return (
                          <tr key={issue._id}>
                            <td className="px-4 py-3 font-medium">
                              <Link to={`/issue/${issue._id}`} className="text-gray-900 hover:text-red-600">
                                {issue.title}
                              </Link>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{issue.assignedDepartment || 'Unassigned'}</td>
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
          </>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4">Users & Department Verification</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Verified</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                      <td className="px-4 py-3 text-gray-600">{u.email}</td>
                      <td className="px-4 py-3 capitalize">{u.role}</td>
                      <td className="px-4 py-3 text-gray-600">{u.department || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.isVerified ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                          {u.isVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.role !== 'admin' && !u.isVerified && (
                          <button
                            type="button"
                            onClick={() => handleVerifyOfficial(u._id, 'Madurai Corp')}
                            className="text-xs px-2.5 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                          >
                            Promote & Verify Officer
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <StatusUpdateModal
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
        onSubmit={handleStatusSubmit}
      />
    </div>
  );
}
