
'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from './AuthProvider';

interface Book {
  _id: string;
  title: string;
  author: string;
  isbn?: string;
  publishedYear?: number;
  genre: string;
  availableCopies: number;
  totalCopies: number;
  description?: string;
  coverImage?: string;
  location?: string;
}

interface SearchFilters {
  query: string;
  genre: string;
  author: string;
  availability: string;
  publishedYear: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface AdvancedSearchProps {
  onResultsChange: (books: Book[]) => void;
  onLoadingChange?: (loading: boolean) => void;
  refreshTrigger?: number;
}

export default function AdvancedSearch({ onResultsChange, onLoadingChange, refreshTrigger }: AdvancedSearchProps) {
  const { token } = useAuth();
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    genre: '',
    author: '',
    availability: '',
    publishedYear: '',
    sortBy: 'title',
    sortOrder: 'asc'
  });

  const [genres, setGenres] = useState<string[]>([]);
  const [authors, setAuthors] = useState<string[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [lastSearchParams, setLastSearchParams] = useState<string>('');

  const debounceTimer = useRef<number | null>(null);
  const abortController = useRef<AbortController | null>(null);

  // Memoize filter options fetch
  const fetchFilterOptions = useCallback(async () => {
    try {
      const response = await fetch('/api/books/filters', {
        headers: { 'Authorization': `Bearer ${token}` },
        signal: abortController.current?.signal
      });

      if (response.ok) {
        const data = await response.json();
        const filters = data.data || data;
        setGenres(filters.genres || []);
        setAuthors(filters.authors || []);
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error fetching filter options:', error);
      }
    }
  }, [token]);

  useEffect(() => {
    abortController.current = new AbortController();
    fetchFilterOptions();

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      abortController.current?.abort();
    };
  }, [fetchFilterOptions]);

  // Memoize search parameters to prevent unnecessary API calls
  const searchParamsString = useMemo(() => {
    const params = new URLSearchParams();
    const hasSearchFilters = filters.query || filters.genre || filters.author ||
                            filters.availability || filters.publishedYear;

    if (!hasSearchFilters) {
      if (filters.sortBy === 'title') params.append('sort', 'title');
      if (filters.sortOrder) params.append('order', filters.sortOrder);
      params.append('page', '1');
      params.append('limit', '10');
    } else {
      if (filters.query) params.append('q', filters.query);
      if (filters.genre) params.append('genre', filters.genre);
      if (filters.author) params.append('author', filters.author);
      if (filters.availability) params.append('availability', filters.availability);
      if (filters.publishedYear) params.append('year', filters.publishedYear);
      if (filters.sortBy) params.append('sort', filters.sortBy);
      if (filters.sortOrder) params.append('order', filters.sortOrder);
      params.append('page', '1');
      params.append('limit', '50');
    }

    return params.toString();
  }, [filters]);

  // Memoized search function
  const performSearch = useCallback(async (force = false) => {
    if (isSearching && !force) return;

    // Prevent duplicate searches with same parameters
    if (lastSearchParams === searchParamsString && !force) return;

    try {
      setIsSearching(true);
      onLoadingChange?.(true);

      // Cancel previous request
      if (abortController.current) {
        abortController.current.abort();
      }
      abortController.current = new AbortController();

      const hasSearchFilters = filters.query || filters.genre || filters.author ||
                              filters.availability || filters.publishedYear;
      const endpoint = hasSearchFilters ? '/api/books/search' : '/api/books';

      const response = await fetch(`${endpoint}?${searchParamsString}`, {
        headers: { 'Authorization': `Bearer ${token}` },
        signal: abortController.current.signal
      });

      if (response.ok) {
        const data = await response.json();
        const result = data.data || data;
        const books = result.data || result;
        onResultsChange(books);
        setLastSearchParams(searchParamsString);
      } else {
        onResultsChange([]);
      }
    } catch (error: any) {
      if (error?.name !== 'AbortError') {
        console.error('Error performing search:', error);
        onResultsChange([]);
      }
    } finally {
      setIsSearching(false);
      onLoadingChange?.(false);
    }
  }, [filters, searchParamsString, token, onResultsChange, onLoadingChange, isSearching, lastSearchParams]);

  // Debounced search effect
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = window.setTimeout(() => {
      performSearch();
    }, 500); // Increased debounce time

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [filters, performSearch]);

  // Handle refresh trigger
  useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      performSearch(true); // Force search on refresh
    }
  }, [refreshTrigger, performSearch]);


  const handleFilterChange = (key: keyof SearchFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      genre: '',
      author: '',
      availability: '',
      publishedYear: '',
      sortBy: 'title',
      sortOrder: 'asc'
    });
  };

  const hasActiveFilters = Object.entries(filters).some(([key, value]) =>
    key !== 'sortBy' && key !== 'sortOrder' && value !== ''
  );

  return (
    <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 dark:border-white/10 mb-6">
      {/* Basic Search */}
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search books by title, author, or ISBN..."
            value={filters.query}
            onChange={(e) => handleFilterChange('query', e.target.value)}
            className="w-full px-4 py-3 pl-12 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400"
          />
          <svg className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-300 flex items-center space-x-2"
        >
          <svg className={`w-5 h-5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
          <span>Filters</span>
        </button>
      </div>

      {/* Advanced Filters */}
      {isExpanded && (
        <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Genre Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Genre
              </label>
              <select
                value={filters.genre}
                onChange={(e) => handleFilterChange('genre', e.target.value)}
                className="w-full px-3 py-2 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
              >
                <option value="">All Genres</option>
                {genres.map(genre => (
                  <option key={genre} value={genre}>{genre}</option>
                ))}
              </select>
            </div>

            {/* Author Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Author
              </label>
              <select
                value={filters.author}
                onChange={(e) => handleFilterChange('author', e.target.value)}
                className="w-full px-3 py-2 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
              >
                <option value="">All Authors</option>
                {authors.map(author => (
                  <option key={author} value={author}>{author}</option>
                ))}
              </select>
            </div>

            {/* Availability Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Availability
              </label>
              <select
                value={filters.availability}
                onChange={(e) => handleFilterChange('availability', e.target.value)}
                className="w-full px-3 py-2 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
              >
                <option value="">All Books</option>
                <option value="available">Available Only</option>
                <option value="borrowed">Currently Borrowed</option>
                <option value="low-stock">Low Stock (≤2 copies)</option>
              </select>
            </div>

            {/* Year Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Published Year
              </label>
              <input
                type="number"
                placeholder="e.g., 2020"
                value={filters.publishedYear}
                onChange={(e) => handleFilterChange('publishedYear', e.target.value)}
                className="w-full px-3 py-2 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400"
              />
            </div>
          </div>

          {/* Sort Options */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Sort By
                </label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className="px-3 py-2 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                >
                  <option value="title">Title</option>
                  <option value="author">Author</option>
                  <option value="publishedYear">Year</option>
                  <option value="genre">Genre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Order
                </label>
                <select
                  value={filters.sortOrder}
                  onChange={(e) => handleFilterChange('sortOrder', e.target.value as 'asc' | 'desc')}
                  className="px-3 py-2 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors duration-300"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}