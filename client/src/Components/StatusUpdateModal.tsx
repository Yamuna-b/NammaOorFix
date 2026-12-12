import React, { useState, useEffect } from 'react';
import { DEPARTMENTS, STATUSES } from '../utils/issueHelpers';
import type { Issue, IssueStatus } from '../types';

interface StatusUpdateModalProps {
  issue: Issue | null;
  onClose: () => void;
  onSubmit: (issueId: string, payload: { status: IssueStatus; assignedDepartment: string; note: string }) => Promise<void>;
}

export default function StatusUpdateModal({ issue, onClose, onSubmit }: StatusUpdateModalProps) {
  const [status, setStatus] = useState<IssueStatus>('Reported');
  const [assignedDepartment, setAssignedDepartment] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (issue) {
      setStatus(issue.status);
      setAssignedDepartment(issue.assignedDepartment || '');
      setNote('');
    }
  }, [issue]);

  if (!issue) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(issue._id, { status, assignedDepartment, note });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Update Issue Status</h3>
        <div className="mb-4 text-sm text-gray-600 space-y-1">
          <p><strong>Issue:</strong> {issue.title}</p>
          <p><strong>Current Status:</strong> {issue.status}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as IssueStatus)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <select
              value={assignedDepartment}
              onChange={(e) => setAssignedDepartment(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Select Department</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Official Note</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Add an official update for citizens..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Updating...' : 'Save Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
