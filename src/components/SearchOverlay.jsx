import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { PROVIDER_COLORS, PROVIDER_DATA } from '../utils/constants';

// Look up provider icon from PROVIDER_DATA by display name
function getProviderIcon(providerName) {
  const p = PROVIDER_DATA.find(d => d.name === providerName || d.id === providerName?.toLowerCase());
  return p?.icon || null;
}

export default function SearchOverlay({ isOpen, keys, onClose, onSelect, onCopyKey, onSelectProvider }) {
  const [query, setQuery] = useState('');
  const [focusIdx, setFocusIdx] = useState(-1);
  const [resultsVisible, setResultsVisible] = useState(false);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);

  // Get unique providers from keys
  const providers = useMemo(() => {
    const seen = new Set();
    const providerList = [];
    keys.forEach(k => {
      if (!seen.has(k.provider)) {
        seen.add(k.provider);
        const providerData = PROVIDER_DATA.find(p => p.name === k.provider);
        providerList.push({
          name: k.provider,
          icon: providerData?.icon,
          color: PROVIDER_COLORS[k.provider] || '#86868b',
          count: keys.filter(key => key.provider === k.provider).length,
          type: 'provider'
        });
      }
    });
    return providerList;
  }, [keys]);

  // Filter results - prioritize providers first
  const results = useMemo(() => {
    if (query.length === 0) {
      return keys;
    }
    const q = query.toLowerCase();
    
    // Search providers
    const matchingProviders = providers.filter(p => 
      p.name.toLowerCase().includes(q)
    );
    
    // Search keys
    const matchingKeys = keys.filter(k => {
      return (
        k.name.toLowerCase().includes(q) ||
        k.provider.toLowerCase().includes(q) ||
        k.key.toLowerCase().includes(q) ||
        (k.tags?.some(t => t.toLowerCase().includes(q)))
      );
    });

    // Combine results - providers first, then keys
    return [
      ...matchingProviders.map(p => ({ ...p, isProvider: true })),
      ...matchingKeys.map(k => ({ ...k, isProvider: false }))
    ];
  }, [query, providers, keys]);

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setFocusIdx(-1);
      setResultsVisible(false);
      setTimeout(() => {
        inputRef.current?.focus();
        setResultsVisible(true);
      }, 50);
    }
  }, [isOpen]);

  // Update focus idx when results change
  useEffect(() => {
    if (results.length > 0) {
      setFocusIdx(0);
    } else {
      setFocusIdx(-1);
    }
  }, [query]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (results.length > 0) {
          setFocusIdx(prev => (prev + 1) % results.length);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (results.length > 0) {
          setFocusIdx(prev => (prev - 1 + results.length) % results.length);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (focusIdx >= 0 && focusIdx < results.length) {
          const item = results[focusIdx];
          if (item.isProvider) {
            if (onSelectProvider) {
              onSelectProvider(item.name);
            }
          } else {
            onCopyKey(item.key);
          }
          onClose();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, focusIdx, onCopyKey, onClose, onSelectProvider]);

  // Scroll focused into view
  useEffect(() => {
    if (!isOpen) return;
    const focused = resultsRef.current?.querySelector('.search-result.focused');
    if (focused) {
      focused.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [focusIdx, isOpen]);

  const handleResultClick = useCallback((item) => {
    if (item.isProvider) {
      if (onSelectProvider) {
        onSelectProvider(item.name);
      }
    } else {
      onSelect(item);
    }
    onClose();
  }, [onSelect, onSelectProvider, onClose]);

  const handleMouseEnter = useCallback((idx) => {
    setFocusIdx(idx);
  }, []);

  if (!isOpen) return null;

  return (
    <div className={`search-overlay${isOpen ? ' active' : ''}`}>
      <div className="search-backdrop" onClick={onClose} />
      <div className="search-box">
        <div className="search-input-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            className="search-input"
            placeholder={'搜索提供商或 API Key...'}
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <div className="search-results" ref={resultsRef}>
          {results.map((item, i) => {
            if (item.isProvider) {
              return (
                <div
                  key={`provider-${item.name}`}
                  className={`search-result search-result-provider${resultsVisible ? ' visible' : ''}${i === focusIdx ? ' focused' : ''}`}
                  style={{ transitionDelay: `${i * 40}ms` }}
                  onClick={() => handleResultClick(item)}
                  onMouseEnter={() => handleMouseEnter(i)}
                >
                  <div className="search-result-icon" style={{ background: `${item.color}15` }}>
                    {item.icon ? (
                      <img src={item.icon} alt={item.name} className="search-result-icon-img" />
                    ) : (
                      <span style={{ color: item.color }}>{item.name.charAt(0)}</span>
                    )}
                  </div>
                  <div className="search-result-info">
                    <div className="search-result-name">{item.name}</div>
                    <div className="search-result-meta">提供商 - {item.count} 个 API Key</div>
                  </div>
                  <span className="search-result-action">添加 Key</span>
                </div>
              );
            } else {
              const color = PROVIDER_COLORS[item.provider] || '#86868b';
              const icon = getProviderIcon(item.provider);
              const maskedKey = item.key.substring(0, 8) + '\u2022\u2022\u2022\u2022\u2022\u2022' + item.key.slice(-4);
              return (
                <div
                  key={item.id}
                  className={`search-result${resultsVisible ? ' visible' : ''}${i === focusIdx ? ' focused' : ''}`}
                  style={{ transitionDelay: `${i * 40}ms` }}
                  onClick={() => handleResultClick(item)}
                  onMouseEnter={() => handleMouseEnter(i)}
                >
                  <div className="search-result-icon" style={{ background: icon ? `${color}15` : color }}>
                    {icon ? (
                      <img src={icon} alt={item.provider} className="search-result-icon-img" />
                    ) : (
                      item.provider.charAt(0)
                    )}
                  </div>
                  <div className="search-result-info">
                    <div className="search-result-name">{item.name}</div>
                    <div className="search-result-key">{maskedKey}</div>
                  </div>
                  <span className="search-result-copy-hint">{'\u21B5'} 复制</span>
                  <div className="search-result-hint">{item.provider}</div>
                </div>
              );
            }
          })}
        </div>
        <div className="search-footer">
          <div className="search-footer-keys">
            <span className="kbd">{'\u2191'}</span>
            <span className="kbd">{'\u2193'}</span>
            {' 选择 '}
            <span className="kbd" style={{ marginLeft: '4px' }}>{'\u21B5'}</span>
            {' 复制 '}
            <span className="kbd" style={{ marginLeft: '4px' }}>Esc</span>
            {' 关闭'}
          </div>
          <span>{'共 '}{results.length}{' 个结果'}</span>
        </div>
      </div>
    </div>
  );
}