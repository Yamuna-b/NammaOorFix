import { useNavigate } from 'react-router-dom';

export interface TrendingItem {
  id: string;
  title: string;
  type: string;
  rank: string;
}

interface TrendingSidebarProps {
  trendingIssues: TrendingItem[];
}

export default function TrendingSidebar({ trendingIssues }: TrendingSidebarProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-800 mb-4">Now Trending</h3>
        <div className="space-y-3">
          {trendingIssues.length === 0 ? (
            <p className="text-sm text-gray-500">No trending issues yet.</p>
          ) : (
            <>
              {trendingIssues.slice(0, 2).map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => navigate(`/issue/${issue.id}`)}
                  className="p-3 border-l-4 border-orange-400 bg-orange-50 rounded-r-lg hover:bg-orange-100 cursor-pointer transition-colors"
                >
                  <div className="flex items-start space-x-3">
                    <span className="text-lg font-bold text-orange-600">{issue.rank}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 text-sm line-clamp-2">{issue.title}</p>
                      <p className="text-xs text-orange-600">{issue.type}</p>
                    </div>
                  </div>
                </div>
              ))}

              {trendingIssues.slice(2, 8).map((issue, index) => (
                <div
                  key={issue.id}
                  onClick={() => navigate(`/issue/${issue.id}`)}
                  className="flex items-center space-x-3 p-2 hover:bg-gray-100 cursor-pointer rounded transition-colors"
                >
                  <span className="text-sm font-medium text-gray-500">#{index + 3}</span>
                  <p className="text-sm text-gray-700 truncate">{issue.title}</p>
                </div>
              ))}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/feed')}
          className="w-full mt-4 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:from-orange-600 hover:to-red-600 transition-colors font-medium text-sm cursor-pointer"
        >
          View All Public Issues
        </button>
      </div>
    </div>
  );
}
