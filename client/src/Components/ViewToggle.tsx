import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ViewToggle() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canAccessOfficialView = user?.role === 'official' || user?.role === 'admin';
  if (!canAccessOfficialView) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-2">
        <div className="flex space-x-2">
          <button
            type="button"
            onClick={() => navigate('/user-view')}
            className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Citizen View
          </button>
          <button
            type="button"
            onClick={() => navigate('/official-view')}
            className="px-3 py-1.5 bg-purple-600 text-white text-xs font-medium rounded hover:bg-purple-700 transition-colors cursor-pointer"
          >
            Officer View
          </button>
        </div>
      </div>
    </div>
  );
}
