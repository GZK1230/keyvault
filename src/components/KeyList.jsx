import React, { useState, useCallback, useMemo } from 'react';
import { PROVIDER_COLORS, PROVIDER_DATA, maskKey, formatDate } from '../utils/constants';

// Look up provider icon from PROVIDER_DATA by display name
function getProviderIcon(providerName) {
  const p = PROVIDER_DATA.find(d => d.name === providerName || d.id === providerName?.toLowerCase());
  return p?.icon || null;
}

function QuickCopyButton({ keyValue, onCopyKey }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback((e) => {
    e.stopPropagation();
    onCopyKey(keyValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [keyValue, onCopyKey]);

  return (
    <button
      className={`key-card-quick-copy${copied ? ' copied' : ''}`}
      onClick={handleCopy}
      title={'\u590D\u5236 Key'}
    >
      {copied ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      )}
      <span className={`quick-copy-tip${copied ? ' show' : ''}`}>{'\u5DF2\u590D\u5236'}</span>
    </button>
  );
}

function getEnvClass(env) {
  if (env === 'Production') return 'env-prod';
  if (env === 'Development') return 'env-dev';
  return '';
}

export default function KeyList({ keys, viewTab, activeGroup, selectedKey, onSelectKey, onCopyKey }) {
  const groupedKeys = useMemo(() => {
    const groups = {};
    if (viewTab === '\u5168\u90E8' || viewTab === '\u670D\u52A1') {
      keys.forEach(k => {
        const g = k.provider;
        if (!groups[g]) groups[g] = [];
        groups[g].push(k);
      });
    } else if (viewTab === '\u9879\u76EE') {
      keys.forEach(k => {
        const proj = k.project || '\u672A\u5206\u7EC4';
        if (!groups[proj]) groups[proj] = [];
        groups[proj].push(k);
      });
    } else if (viewTab === '\u73AF\u5883') {
      keys.forEach(k => {
        const env = k.env || '\u672A\u8BBE\u7F6E';
        if (!groups[env]) groups[env] = [];
        groups[env].push(k);
      });
    }
    return groups;
  }, [keys, viewTab]);

  // Filter based on active group
  const filteredGroups = useMemo(() => {
    if (!activeGroup) return groupedKeys;
    const filtered = {};
    for (const [name, groupKeys] of Object.entries(groupedKeys)) {
      if (name === activeGroup) {
        filtered[name] = groupKeys;
      }
    }
    return filtered;
  }, [groupedKeys, activeGroup]);

  if (keys.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <div className="empty-title">{'\u8FD8\u6CA1\u6709 API Key'}</div>
        <div className="empty-desc">{'\u6DFB\u52A0\u4F60\u7684\u7B2C\u4E00\u4E2A API Key\uFF0C\u5F00\u59CB\u5B89\u5168\u7BA1\u7406'}</div>
      </div>
    );
  }

  // Show empty state if filtered group has no results
  const totalFiltered = Object.values(filteredGroups).reduce((sum, arr) => sum + arr.length, 0);
  if (activeGroup && totalFiltered === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
        </div>
        <div className="empty-title">{'\u6CA1\u6709\u627E\u5230\u5BF9\u5E94\u7684 Key'}</div>
        <div className="empty-desc">{'\u5F53\u524D\u5206\u7EC4\u4E0B\u6CA1\u6709 API Key'}</div>
      </div>
    );
  }

  return (
    <div className="key-list">
      {Object.entries(filteredGroups).map(([groupName, groupKeys]) => (
        <div key={groupName} className="key-group">
          <div className="key-group-title">{groupName}</div>
          <div className="key-cards">
            {groupKeys.map(k => {
              const iconColor = PROVIDER_COLORS[k.provider] || '#86868b';
              const providerIcon = getProviderIcon(k.provider);
              const isSelected = selectedKey && selectedKey.id === k.id;
              return (
                <div
                  key={k.id}
                  className={`key-card${isSelected ? ' selected' : ''}`}
                  onClick={() => onSelectKey(k)}
                >
                  <div
                    className="key-card-icon"
                    style={{ background: providerIcon ? `${iconColor}15` : iconColor }}
                  >
                    {providerIcon ? (
                      <img src={providerIcon} alt={k.provider} className="key-card-icon-img" draggable={false} />
                    ) : (
                      k.provider.charAt(0)
                    )}
                  </div>
                  <div className="key-card-info">
                    <div className="key-card-name">{k.name}</div>
                    <div className="key-card-value">{maskKey(k.key)}</div>
                    <div className="key-card-tags">
                      {k.tags.map(t => (
                        <span key={t} className="key-tag">{t}</span>
                      ))}
                      {k.env && (
                        <span className={`key-tag ${getEnvClass(k.env)}`}>{k.env}</span>
                      )}
                    </div>
                  </div>
                  <div className="key-card-meta">
                    <span className={`key-card-status ${k.status}`} />
                    <span className="key-card-date">{formatDate(k.created)}</span>
                  </div>
                  <QuickCopyButton keyValue={k.key} onCopyKey={onCopyKey} />
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
