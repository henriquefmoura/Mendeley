import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Layout from '../../components/Layout';
import { api } from '../../lib/api';

function SummarySection({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-700 mb-1">{label}</h3>
      <p className="text-sm text-gray-600 leading-relaxed">{value}</p>
    </div>
  );
}

export default function PaperDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.getPaper(id)
      .then(setPaper)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleProcess = async () => {
    setProcessing(true);
    try {
      const result = await api.processPaper(id);
      setPaper((prev) => ({ ...prev, summary: result.summary, processedAt: new Date() }));
    } catch (err) {
      alert(`Processing failed: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse max-w-3xl mx-auto">
          <div className="h-6 bg-gray-200 rounded mb-4 w-2/3" />
          <div className="h-4 bg-gray-100 rounded mb-2 w-1/3" />
          <div className="h-40 bg-gray-100 rounded mt-6" />
        </div>
      </Layout>
    );
  }

  if (error || !paper) {
    return (
      <Layout>
        <div className="text-center py-16">
          <p className="text-red-500">{error || 'Paper not found'}</p>
          <Link href="/" className="mt-4 inline-block text-indigo-600 hover:underline">
            ← Back to library
          </Link>
        </div>
      </Layout>
    );
  }

  const authors = Array.isArray(paper.authors)
    ? paper.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
    : '';

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="text-sm text-indigo-600 hover:underline mb-4 inline-block">
          ← Back to library
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-3 leading-tight">{paper.title}</h1>

          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-4">
            {authors && <span>{authors}</span>}
            {paper.year && <span>· {paper.year}</span>}
            {paper.journal && <span>· {paper.journal}</span>}
            {paper.summary?.relevanceScore != null && (
              <span className="ml-auto bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded font-medium">
                ★ {paper.summary.relevanceScore.toFixed(1)} relevance
              </span>
            )}
          </div>

          {Array.isArray(paper.tags) && paper.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {paper.tags.map((tag) => (
                <span key={tag} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {paper.abstract && (
            <div>
              <h2 className="text-sm font-semibold text-gray-700 mb-1">Abstract</h2>
              <p className="text-sm text-gray-600 leading-relaxed">{paper.abstract}</p>
            </div>
          )}
        </div>

        {paper.summary ? (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-gray-900">🤖 AI Summary</h2>
              {paper.processedAt && (
                <span className="text-xs text-gray-400">
                  Processed {new Date(paper.processedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            {paper.summary.summaryShort && (
              <div className="bg-indigo-50 rounded-lg p-4 mb-5">
                <p className="text-sm text-indigo-900 leading-relaxed">{paper.summary.summaryShort}</p>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-5">
              <SummarySection label="Research Problem" value={paper.summary.researchProblem} />
              <SummarySection label="Objective" value={paper.summary.objective} />
              <SummarySection label="Methodology" value={paper.summary.methodology} />
              <SummarySection label="Data Used" value={paper.summary.dataUsed} />
              <SummarySection label="Key Findings" value={paper.summary.keyFindings} />
              <SummarySection label="Limitations" value={paper.summary.limitations} />
            </div>

            {paper.summary.contributions && (
              <div className="mt-5 pt-5 border-t border-gray-100">
                <SummarySection label="Contributions" value={paper.summary.contributions} />
              </div>
            )}

            {paper.summary.summaryDetailed && (
              <div className="mt-5 pt-5 border-t border-gray-100">
                <SummarySection label="Detailed Summary" value={paper.summary.summaryDetailed} />
              </div>
            )}

            {Array.isArray(paper.summary.keywords) && paper.summary.keywords.length > 0 && (
              <div className="mt-5 pt-5 border-t border-gray-100">
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Keywords</h3>
                <div className="flex flex-wrap gap-1.5">
                  {paper.summary.keywords.map((kw) => (
                    <span key={kw} className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
            <p className="text-gray-500 mb-4">This paper hasn't been processed with AI yet.</p>
            <button
              onClick={handleProcess}
              disabled={processing}
              className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {processing ? '⏳ Processing...' : '🤖 Generate AI Summary'}
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
