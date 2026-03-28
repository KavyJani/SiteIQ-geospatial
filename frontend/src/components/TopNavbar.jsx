import React, { useState, useContext, useRef, useEffect } from "react";
import { Search, Map, Sun, Moon, X } from "lucide-react";
import axios from "axios";
import { ThemeContext } from "@/App";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function TopNavbar({ onSearch }) {
  const { isDark, toggle } = useContext(ThemeContext);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const doSearch = async (q) => {
    if (q.length < 3) { setResults([]); setShowResults(false); return; }
    setIsSearching(true);
    try {
      const res = await axios.get(`${API}/geocode?q=${encodeURIComponent(q)}`);
      setResults(res.data);
      setShowResults(true);
    } catch { setResults([]); }
    finally { setIsSearching(false); }
  };

  const handleInput = (e) => {
    const v = e.target.value;
    setQuery(v);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(v), 400);
  };

  const handleSelect = (result) => {
    onSearch(result);
    setQuery(result.display_name.split(",")[0]);
    setShowResults(false);
  };

  const handleClear = () => { setQuery(""); setResults([]); setShowResults(false); inputRef.current?.focus(); };

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowResults(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-4xl px-4">
      <div className="glass-panel bg-background/90 border border-border/50 rounded-2xl shadow-xl px-4 py-3 flex items-center gap-4">
        {/* Logo & Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="https://static.prod-images.emergentagent.com/jobs/222e8c67-1c78-471c-a2b5-69f514b8a032/images/49bab97a186f196c98d868c51a495abc235bff35c6d0a6a0aca23c7c5b56c38a.png"
            alt="SiteIQ Logo" className="w-7 h-7 object-contain"
          />
          <span className="font-semibold text-base tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            Site<span className="text-blue-500">IQ</span>
          </span>
        </div>

        <div className="w-px h-5 bg-border" />

        {/* Search bar */}
        <div className="flex-1 relative" ref={dropdownRef}>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border/40 focus-within:border-blue-500/60 focus-within:bg-background transition-all">
            {isSearching ? (
              <div className="w-4 h-4 rounded-full border-2 border-muted-foreground border-t-blue-500 animate-spin" />
            ) : (
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            )}
            <input
              ref={inputRef}
              data-testid="search-input"
              type="text"
              placeholder="Search any location..."
              value={query}
              onChange={handleInput}
              onFocus={() => results.length > 0 && setShowResults(true)}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70 font-medium"
            />
            {query && (
              <button onClick={handleClear} data-testid="search-clear-btn" className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Search results dropdown */}
          {showResults && results.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 glass-panel bg-background/95 border border-border/50 rounded-xl shadow-xl overflow-hidden z-50 animate-fade-slide">
              {results.map((r, i) => (
                <button
                  key={i}
                  data-testid={`search-result-${i}`}
                  onClick={() => handleSelect(r)}
                  className="w-full px-3 py-2.5 text-left hover:bg-muted/60 transition-colors border-b border-border/30 last:border-0 flex items-center gap-2"
                >
                  <Map className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span className="text-sm truncate">{r.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          data-testid="theme-toggle-btn"
          onClick={toggle}
          className="p-2 rounded-xl hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-all"
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
        </button>
      </div>
    </div>
  );
}
