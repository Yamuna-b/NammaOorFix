import { useState } from 'react';

interface AuthorityEntry {
  id: number;
  name: string;
  role: 'admin' | 'official';
}

const OFFICIALS: AuthorityEntry[] = [
  { id: 1, name: 'Commissioner, Madurai Corporation', role: 'admin' },
  { id: 2, name: 'Mayor, Madurai', role: 'official' },
  { id: 3, name: 'Deputy Mayor, Madurai', role: 'official' },
];

const DEPARTMENTS_LIST: AuthorityEntry[] = [
  { id: 11, name: 'Public Health & Sanitation', role: 'official' },
  { id: 12, name: 'Roads & Storm Water (PWD)', role: 'official' },
  { id: 13, name: 'Water Supply & Sewerage', role: 'official' },
  { id: 14, name: 'Street Lighting & Electricity (EB)', role: 'official' },
  { id: 15, name: 'Urban Planning & Parks', role: 'official' },
];

export default function SuggestionsSidebar() {
  const [following, setFollowing] = useState<Set<number>>(new Set());

  const toggleFollow = (id: number) => {
    setFollowing((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-800 mb-4">Municipal Authorities</h3>
        <div className="space-y-3">
          {OFFICIALS.map((official) => (
            <div key={official.id} className="flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {official.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 text-xs truncate">{official.name}</p>
                  <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full ${official.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}`}>
                    {official.role === 'admin' ? 'Admin' : 'Verified'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleFollow(official.id)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium flex-shrink-0 cursor-pointer ${
                  following.has(official.id)
                    ? 'bg-gray-200 text-gray-700'
                    : 'bg-blue-500 text-white hover:bg-blue-600'
                }`}
              >
                {following.has(official.id) ? 'Following' : '+ Follow'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-800 mb-4">Civic Departments</h3>
        <div className="space-y-3">
          {DEPARTMENTS_LIST.map((dept) => (
            <div key={dept.id} className="flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                  {dept.name.charAt(0)}
                </div>
                <p className="font-medium text-gray-800 text-xs truncate">{dept.name}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleFollow(dept.id)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium flex-shrink-0 cursor-pointer ${
                  following.has(dept.id)
                    ? 'bg-gray-200 text-gray-700'
                    : 'bg-blue-500 text-white hover:bg-blue-600'
                }`}
              >
                {following.has(dept.id) ? 'Following' : '+ Follow'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
