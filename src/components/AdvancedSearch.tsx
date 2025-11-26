import { motion, AnimatePresence } from 'motion/react';
import { Search, X, ArrowRight, Clock, TrendingUp } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { fuzzySearch, getSearchSuggestions, searchableContent, SearchResult } from '../utils/searchIndex';
import * as Icons from 'lucide-react';

interface AdvancedSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (path: string) => void;
}

export function AdvancedSearch({ isOpen, onClose, onNavigate }: AdvancedSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      // Load recent searches from localStorage
      const saved = localStorage.getItem('recentSearches');
      if (saved) {
        setRecentSearches(JSON.parse(saved));
      }
    } else {
      setQuery('');
      setResults([]);
      setShowResults(false);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) {
        const searchResults = fuzzySearch(query, searchableContent);
        setResults(searchResults);
        setShowResults(true);
        
        const searchSuggestions = getSearchSuggestions(query);
        setSuggestions(searchSuggestions);
      } else {
        setResults([]);
        setShowResults(false);
        setSuggestions([]);
      }
      setSelectedIndex(0);
    }, 150); // 150ms debounce

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!showResults || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % results.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + results.length) % results.length);
        break;
      case 'Enter':
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelectResult(results[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        onClose();
        break;
    }
  }, [showResults, results, selectedIndex, onClose]);

  const handleSelectResult = (result: SearchResult) => {
    // Save to recent searches
    const updated = [result.title, ...recentSearches.filter(s => s !== result.title)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));

    // Navigate or execute action
    if (result.path && onNavigate) {
      onNavigate(result.path);
    } else if (result.action) {
      result.action();
    }
    
    onClose();
  };

  const handleSelectSuggestion = (suggestion: string) => {
    setQuery(suggestion);
    inputRef.current?.focus();
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      page: 'cyan',
      community: 'emerald',
      member: 'blue',
      project: 'purple',
      resource: 'orange',
      feature: 'pink',
      event: 'yellow',
    };
    return colors[category as keyof typeof colors] || 'gray';
  };

  const getCategoryIcon = (iconName: string) => {
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent size={20} /> : <Search size={20} />;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[var(--z-modal)]"
          />

          {/* Search Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: "spring", damping: 25 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 w-full max-w-3xl mx-4 z-[var(--z-modal)]"
          >
            <div className="bg-black/95 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
              {/* Search Input */}
              <div className="relative p-6 border-b border-white/5">
                <div className="flex items-center gap-4">
                  <Search size={24} className="text-gray-400 flex-shrink-0" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search pages, communities, projects, resources..."
                    aria-label="Search dashboard"
                    aria-autocomplete="list"
                    aria-controls="search-results"
                    aria-expanded={showResults}
                    className="flex-1 bg-transparent border-none outline-none text-xl text-white placeholder:text-gray-600"
                  />
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    aria-label="Close search"
                    className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors flex-shrink-0"
                  >
                    <X size={20} />
                  </motion.button>
                </div>

                {/* Search Suggestions */}
                {suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {suggestions.map((suggestion, index) => (
                      <motion.button
                        key={suggestion}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        onClick={() => handleSelectSuggestion(suggestion)}
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-sm text-gray-400 hover:text-white transition-all"
                      >
                        {suggestion}
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>

              {/* Results */}
              <div className="max-h-[500px] overflow-y-auto" id="search-results" role="listbox">
                {/* Search Results */}
                {showResults && results.length > 0 && (
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-3 px-2">
                      <TrendingUp size={16} className="text-cyan-400" aria-hidden="true" />
                      <h3 className="text-sm text-gray-400">
                        Top Results ({results.length})
                      </h3>
                    </div>
                    <div className="space-y-1" role="group" aria-label="Search results">
                      {results.map((result, index) => {
                        const color = getCategoryColor(result.category);
                        const isSelected = index === selectedIndex;
                        
                        return (
                          <motion.button
                            key={result.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.03 }}
                            onClick={() => handleSelectResult(result)}
                            onMouseEnter={() => setSelectedIndex(index)}
                            role="option"
                            aria-selected={isSelected}
                            className={`w-full p-4 rounded-xl flex items-start gap-4 transition-all text-left group ${
                              isSelected
                                ? 'bg-cyan-500/10 border border-cyan-500/30'
                                : 'bg-white/5 border border-transparent hover:bg-white/10 hover:border-white/10'
                            }`}
                          >
                            {/* Icon */}
                            <div className={`w-12 h-12 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center flex-shrink-0 ${
                              isSelected ? 'scale-110' : 'group-hover:scale-105'
                            } transition-transform`}>
                              <span className={`text-${color}-400`}>
                                {getCategoryIcon(result.icon)}
                              </span>
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <h4 className="text-base text-white">{result.title}</h4>
                                <span className={`px-2 py-0.5 bg-${color}-500/10 border border-${color}-500/20 rounded-full text-xs text-${color}-400 flex-shrink-0`}>
                                  {result.category}
                                </span>
                              </div>
                              <p className="text-sm text-gray-400 line-clamp-1">{result.description}</p>
                            </div>

                            {/* Arrow */}
                            <ArrowRight
                              size={18}
                              className={`text-gray-600 flex-shrink-0 mt-3 transition-all ${
                                isSelected ? 'translate-x-1 text-cyan-400' : 'group-hover:translate-x-1 group-hover:text-gray-400'
                              }`}
                              aria-hidden="true"
                            />
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* No Results */}
                {showResults && results.length === 0 && query.trim() && (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search size={32} className="text-gray-600" />
                    </div>
                    <h3 className="text-lg mb-2">No results found</h3>
                    <p className="text-sm text-gray-500">
                      Try different keywords or browse recent searches below
                    </p>
                  </div>
                )}

                {/* Recent Searches */}
                {!showResults && recentSearches.length > 0 && (
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3 px-2">
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-gray-400" aria-hidden="true" />
                        <h3 className="text-sm text-gray-400">Recent Searches</h3>
                      </div>
                      <button
                        onClick={clearRecentSearches}
                        className="text-xs text-gray-500 hover:text-gray-400 transition-colors"
                        aria-label="Clear recent searches"
                      >
                        Clear all
                      </button>
                    </div>
                    <div className="space-y-1">
                      {recentSearches.map((search, index) => (
                        <motion.button
                          key={search}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => setQuery(search)}
                          className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-transparent hover:border-white/10 flex items-center gap-3 transition-all text-left"
                        >
                          <Clock size={16} className="text-gray-500" aria-hidden="true" />
                          <span className="text-sm text-gray-300">{search}</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {!showResults && recentSearches.length === 0 && !query && (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search size={32} className="text-cyan-400" />
                    </div>
                    <h3 className="text-lg mb-2">Search the ecosystem</h3>
                    <p className="text-sm text-gray-500 mb-6">
                      Find pages, communities, members, projects, and more
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {['Communities', 'Projects', 'Analytics', 'Blueprint', 'Marketplace'].map((term) => (
                        <button
                          key={term}
                          onClick={() => setQuery(term)}
                          className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm transition-all"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-white/5 bg-black/40">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-2 py-1 bg-white/5 border border-white/10 rounded">↑</kbd>
                      <kbd className="px-2 py-1 bg-white/5 border border-white/10 rounded">↓</kbd>
                      to navigate
                    </span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-2 py-1 bg-white/5 border border-white/10 rounded">↵</kbd>
                      to select
                    </span>
                    <span className="flex items-center gap-1.5">
                      <kbd className="px-2 py-1 bg-white/5 border border-white/10 rounded">esc</kbd>
                      to close
                    </span>
                  </div>
                  <span>{results.length > 0 && `${results.length} results`}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
