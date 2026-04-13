import Link from 'next/link';

function RelevanceBadge({ score }) {
  const color =
    score >= 7 ? 'bg-green-100 text-green-800' :
    score >= 4 ? 'bg-yellow-100 text-yellow-800' :
    'bg-gray-100 text-gray-600';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${color}`}>
      ★ {score?.toFixed(1) ?? 'N/A'}
    </span>
  );
}

export default function PaperCard({ paper }) {
  const { id, title, authors, year, journal, abstract, summary } = paper;
  const authorList = Array.isArray(authors)
    ? authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
    : '';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-2">
        <Link href={`/papers/${id}`} className="text-base font-semibold text-gray-900 hover:text-indigo-600 line-clamp-2">
          {title}
        </Link>
        {summary?.relevanceScore != null && (
          <RelevanceBadge score={summary.relevanceScore} />
        )}
      </div>

      {authorList && (
        <p className="text-sm text-gray-600 mb-1">{authorList}</p>
      )}

      <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
        {year && <span>{year}</span>}
        {journal && <span>·</span>}
        {journal && <span className="truncate max-w-[200px]">{journal}</span>}
        {summary ? (
          <span className="ml-auto text-green-600 font-medium">✓ Summarized</span>
        ) : (
          <span className="ml-auto text-gray-400">Not processed</span>
        )}
      </div>

      {summary?.summaryShort ? (
        <p className="text-sm text-gray-700 line-clamp-3">{summary.summaryShort}</p>
      ) : abstract ? (
        <p className="text-sm text-gray-500 line-clamp-3">{abstract}</p>
      ) : null}

      {Array.isArray(summary?.keywords) && summary.keywords.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {summary.keywords.slice(0, 5).map((kw) => (
            <span key={kw} className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
              {kw}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
