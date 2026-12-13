import { useState, useEffect } from 'react';
import SuggestionsSidebar from './SuggestionsSidebar';
import TrendingSidebar, { type TrendingItem } from './TrendingSidebar';
import MainContent from './MainContent';
import Footer from './Footer';
import ViewToggle from './ViewToggle';
import { cachedGet } from '../services/queryCache';
import type { Issue } from '../types';

export default function NammaOorFixLayout() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [trendingIssues, setTrendingIssues] = useState<TrendingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIssuesData = async () => {
      try {
        setLoading(true);
        const response = await cachedGet('/api/complaints?limit=20');
        if (response.data.success) {
          const allIssues: Issue[] = response.data.data.issues || [];
          setIssues(allIssues);
          setTrendingIssues(
            allIssues.slice(0, 10).map((issue, index) => ({
              id: issue._id,
              title: issue.title,
              type: issue.severity === 'red' ? 'Urgent' : 'Active Issue',
              rank: `#${index + 1}`,
            }))
          );
        }
      } catch (error) {
        console.error('Error fetching issues:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchIssuesData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-64 flex-shrink-0 order-2 lg:order-1">
            <SuggestionsSidebar />
          </div>

          <div className="flex-1 min-w-0 order-1 lg:order-2">
            <MainContent issues={issues} loading={loading} />
          </div>

          <div className="w-full lg:w-80 flex-shrink-0 order-3">
            <TrendingSidebar trendingIssues={trendingIssues} />
          </div>
        </div>
      </div>

      <Footer />
      <ViewToggle />
    </div>
  );
}
