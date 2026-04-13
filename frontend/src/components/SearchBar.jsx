import { useState, useCallback } from 'react';

export default function SearchBar({ onSearch, placeholder = 'Search papers...' }) {
  const [value, setValue] = useState('');

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      onSearch(value.trim());
    },
    [value, onSearch]
  );

  const handleClear = () => {
    setValue('');
    onSearch('');
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex items-center">
      <div className="pointer-events-none absolute left-3 text-gray-400">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-16 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-10 text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>
      )}
      <button
        type="submit"
        className="absolute right-2 bg-indigo-600 text-white text-xs px-2.5 py-1 rounded-md hover:bg-indigo-700 transition-colors"
      >
        Go
      </button>
    </form>
  );
}
