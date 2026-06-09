import React, { useState, useCallback, useMemo } from 'react';
import { PROVIDER_COLORS, PROVIDER_DATA } from '../utils/constants';
import { useTheme } from '../contexts/ThemeContext';

// Look up provider icon from PROVIDER_DATA by display name
function getProviderIcon(providerName) {
  const p = PROVIDER_DATA.find(d => d.name === providerName || d.id === providerName?.toLowerCase());
  return p?.icon || null;
}

// Simple icons for non-provider groups
function GroupIcon({ type }) {
  if (type === 'project') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (type === 'env') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    </svg>
  );
}

export default function Sidebar({
  keys,
  selectedKey,
  viewTab,
  onViewChange,
  onSelectKey,
  onOpenModal,
  onOpenSettings,
  onToggleTheme,
  onGroupFilter,
}) {
  const { theme } = useTheme();
  const [openGroups, setOpenGroups] = useState({});
  const [activeGroup, setActiveGroup] = useState(null);

  const toggleGroup = useCallback((name) => {
    setOpenGroups(prev => {
      const next = { ...prev, [name]: !prev[name] };
      return next;
    });
    // Set this group as active filter, or clear if already active
    setActiveGroup(prev => {
      const next = prev === name ? null : name;
      if (onGroupFilter) onGroupFilter(next);
      return next;
    });
  }, [onGroupFilter]);

  const clearFilter = useCallback(() => {
    setActiveGroup(null);
    if (onGroupFilter) onGroupFilter(null);
  }, [onGroupFilter]);

  // Reset active group when view tab changes
  React.useEffect(() => {
    setActiveGroup(null);
    if (onGroupFilter) onGroupFilter(null);
  }, [viewTab]);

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

  const healthStats = useMemo(() => {
    const valid = keys.filter(k => k.status === 'valid').length;
    const expiring = keys.filter(k => k.status === 'expiring').length;
    const expired = keys.filter(k => k.status === 'expired').length;
    return { valid, expiring, expired };
  }, [keys]);

  const viewTabs = ['\u5168\u90E8', '\u670D\u52A1', '\u9879\u76EE', '\u73AF\u5883'];

  const isDark = theme === 'dark';

  // Determine icon type for group header
  const getGroupIconType = () => {
    if (viewTab === '\u9879\u76EE') return 'project';
    if (viewTab === '\u73AF\u5883') return 'env';
    return 'provider';
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">{'\u5206\u7EC4'}</span>
        <button className="sidebar-add-btn" onClick={onOpenModal} title={'\u6DFB\u52A0 Key'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      <div className="view-tabs">
        {viewTabs.map(tab => (
          <button
            key={tab}
            className={`view-tab${viewTab === tab ? ' active' : ''}`}
            onClick={() => { onViewChange(tab); clearFilter(); }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="sidebar-groups">
        {Object.entries(groupedKeys).map(([name, groupKeys], idx) => {
          const isOpen = openGroups[name] !== false;
          const isActive = activeGroup === name;
          const color = PROVIDER_COLORS[name] || '#86868b';
          const providerIcon = getProviderIcon(name);
          const iconType = getGroupIconType();
          return (
            <div key={name} className={`sidebar-group${isOpen ? ' open' : ''}${isActive ? ' active-group' : ''}`}>
              <div
                className={`sidebar-group-header${isActive ? ' active' : ''}`}
                onClick={() => toggleGroup(name)}
              >
                <svg className="sidebar-group-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M9 18l6-6-6-6" />
                </svg>
                <div
                  className="sidebar-group-icon"
                  style={{ background: `${color}20`, color }}
                >
                  {providerIcon ? (
                    <img src={providerIcon} alt={name} className="sidebar-group-img" draggable={false} />
                  ) : (
                    <GroupIcon type={iconType} />
                  )}
                </div>
                <span className="sidebar-group-name">{name}</span>
                <span className="sidebar-group-count">{groupKeys.length}</span>
              </div>
              <div className="sidebar-group-items">
                {groupKeys.map(k => (
                  <div
                    key={k.id}
                    className={`sidebar-item${selectedKey && selectedKey.id === k.id ? ' active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); onSelectKey(k); }}
                  >
                    <span
                      className="sidebar-item-dot"
                      style={{
                        background: k.status === 'valid'
                          ? 'var(--success)'
                          : k.status === 'expiring'
                            ? 'var(--warning)'
                            : 'var(--danger)',
                      }}
                    />
                    {k.name}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <div className="health-summary">
          <span className={`health-dot ${healthStats.expired > 0 ? 'red' : 'green'}`} />
          <span>{healthStats.valid} {'\u4E2A\u6709\u6548'}</span>
          {healthStats.expiring > 0 && (
            <>
              <span className="health-dot yellow" style={{ marginLeft: '2px' }} />
              <span>{healthStats.expiring} {'\u5373\u5C06\u8FC7\u671F'}</span>
            </>
          )}
        </div>
        <button className="sidebar-settings-btn" onClick={onOpenSettings} title={'\u8BBE\u7F6E'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
        <button className="theme-toggle" onClick={onToggleTheme} title={'\u5207\u6362\u4E3B\u9898'}>
          {isDark ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          )}
        </button>
      </div>
    </aside>
  );
}
