import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import PaperCard from '../components/PaperCard';
import SearchBar from '../components/SearchBar';
import Filters from '../components/Filters';
import { api } from '../lib/api';

export default function Home() {
  const [papers, setPapers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ year: '', topic: '', minRelevance: '' });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);

  const fetchPapers = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const params = { page, limit: 20, ...filters };
        if (search) params.search = search;
        Object.keys(params).forEach((k) => !params[k] && delete params[k]);

        const result = await api.listPapers(params);
        setPapers(result.data || []);
        setPagination(result.pagination || { page: 1, total: 0, pages: 1 });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [filters, search]
  );

  useEffect(() => {
    fetchPapers(1);
  }, [fetchPapers]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await api.syncLibrary();
      alert(`Synced ${result.synced} papers from Mendeley`);
      fetchPapers(1);
    } catch (err) {
      alert(`Sync failed: ${err.message}`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Layout>
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Research Library</h1>
          <p className="text-sm text-gray-500 mt-1">
            {pagination.total} paper{pagination.total !== 1 ? 's' : ''} in your library
          </p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          {syncing ? 'Syncing...' : '🔄 Sync Mendeley'}
        </button>
      </div>

      <div className="mb-5 flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <SearchBar onSearch={setSearch} placeholder="Search by title, abstract, journal..." />
        </div>
        <Filters filters={filters} onChange={setFilters} />
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-5 animate-pulse">
              <div className="h-4 bg-gray-200 rounded mb-3 w-3/4" />
              <div className="h-3 bg-gray-100 rounded mb-2 w-1/2" />
              <div className="h-3 bg-gray-100 rounded w-full" />
            </div>
          ))}
        </div>
      ) : papers.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-4">📄</p>
          <p className="text-gray-500 text-lg">No papers found</p>
          <p className="text-gray-400 text-sm mt-1">
            Connect your Mendeley account and sync your library to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((paper) => (
            <PaperCard key={paper.id} paper={paper} />
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => fetchPapers(pagination.page - 1)}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-4 py-2 text-sm text-gray-600">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            disabled={pagination.page >= pagination.pages}
            onClick={() => fetchPapers(pagination.page + 1)}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </Layout>
  );
}
