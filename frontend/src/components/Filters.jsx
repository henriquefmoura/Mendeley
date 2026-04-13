export default function Filters({ filters, onChange }) {
  const handleChange = (key, value) => {
    onChange({ ...filters, [key]: value });
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        value={filters.year || ''}
        onChange={(e) => handleChange('year', e.target.value)}
        className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">All Years</option>
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Filter by topic..."
        value={filters.topic || ''}
        onChange={(e) => handleChange('topic', e.target.value)}
        className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44"
      />

      <select
        value={filters.minRelevance || ''}
        onChange={(e) => handleChange('minRelevance', e.target.value)}
        className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">All Relevance</option>
        <option value="7">High (7+)</option>
        <option value="4">Medium (4+)</option>
        <option value="1">Low (1+)</option>
      </select>

      {(filters.year || filters.topic || filters.minRelevance) && (
        <button
          onClick={() => onChange({ year: '', topic: '', minRelevance: '' })}
          className="text-sm text-gray-500 hover:text-gray-700 underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
