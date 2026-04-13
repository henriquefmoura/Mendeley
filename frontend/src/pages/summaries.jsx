import { useState, useEffect } from 'react';
import Link from 'next/link';
import Layout from '../components/Layout';
import { api } from '../lib/api';

export default function Summaries() {
  const [summaries, setSummaries] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummaries = async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.listSummaries({ page, limit: 20 });
      setSummaries(result.data || []);
      setPagination(result.pagination || { page: 1, total: 0, pages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummaries(1);
  }, []);

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">AI Summaries</h1>
        <p className="text-sm text-gray-500 mt-1">
          {pagination.total} paper{pagination.total !== 1 ? 's' : ''} processed
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-5 animate-pulse">
              <div className="h-4 bg-gray-200 rounded mb-3 w-2/3" />
              <div className="h-3 bg-gray-100 rounded w-full" />
            </div>
          ))}
        </div>
      ) : summaries.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-4">🤖</p>
          <p className="text-gray-500 text-lg">No summaries yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Open a paper and click "Generate AI Summary" to get started.
          </p>
          <Link href="/" className="mt-4 inline-block text-indigo-600 hover:underline text-sm">
            Browse papers →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {summaries.map((summary) => (
            <SummaryRow key={summary.id} summary={summary} />
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => fetchSummaries(pagination.page - 1)}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-4 py-2 text-sm text-gray-600">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            disabled={pagination.page >= pagination.pages}
            onClick={() => fetchSummaries(pagination.page + 1)}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </Layout>
  );
}

function SummaryRow({ summary }) {
  const { paper, relevanceScore, summaryShort, keywords, researchProblem } = summary;

  return (
    <Link href={`/papers/${paper?.id}`}>
      <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h2 className="text-base font-semibold text-gray-900 line-clamp-1">
            {paper?.title || 'Unknown Paper'}
          </h2>
          {relevanceScore != null && (
            <span className="shrink-0 bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded font-medium">
              ★ {relevanceScore.toFixed(1)}
            </span>
          )}
        </div>

        <div className="text-xs text-gray-400 mb-3">
          {paper?.year && <span>{paper.year}</span>}
          {paper?.year && paper?.journal && <span> · </span>}
          {paper?.journal && <span>{paper.journal}</span>}
        </div>

        <p className="text-sm text-gray-600 line-clamp-2">
          {summaryShort || researchProblem || 'No summary text available'}
        </p>

        {Array.isArray(keywords) && keywords.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {keywords.slice(0, 4).map((kw) => (
              <span key={kw} className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
