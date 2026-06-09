import React, { useState, useCallback } from 'react';
import Sidebar from './Sidebar';
import KeyList from './KeyList';
import DetailPanel from './DetailPanel';
import { PROVIDER_COLORS } from '../utils/constants';

export default function MainLayout({
  keys,
  selectedKey,
  onSelectKey,
  onCloseDetail,
  onSaveKey,
  onDeleteKey,
  onUpdateKey,
  onCopyKey,
  onOpenSearch,
  onOpenModal,
  onOpenSettings,
  onToggleTheme,
}) {
  const [viewTab, setViewTab] = useState('\u5168\u90E8');
  const [activeGroup, setActiveGroup] = useState(null);

  const handleViewChange = useCallback((tab) => {
    setViewTab(tab);
    setActiveGroup(null);
  }, []);

  const handleGroupFilter = useCallback((groupName) => {
    setActiveGroup(groupName);
  }, []);

  const handleSelectKey = useCallback((keyItem) => {
    onSelectKey(keyItem);
  }, [onSelectKey]);

  const contentTitle = activeGroup
    ? activeGroup
    : viewTab === '\u5168\u90E8'
      ? '\u5168\u90E8 Keys'
      : `\u6309${viewTab}\u5206\u7EC4`;

  return (
    <div className={`main-layout${selectedKey ? ' detail-open' : ''}`}>
      <Sidebar
        keys={keys}
        selectedKey={selectedKey}
        viewTab={viewTab}
        onViewChange={handleViewChange}
        onSelectKey={handleSelectKey}
        onOpenModal={onOpenModal}
        onOpenSettings={onOpenSettings}
        onToggleTheme={onToggleTheme}
        onGroupFilter={handleGroupFilter}
      />
      <main className="content">
        <div className="content-header">
          <div className="content-title">{contentTitle}</div>
          <div className="content-actions">
            <div className="content-search" onClick={onOpenSearch} role="button" tabIndex={0}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input placeholder={'\u641C\u7D22...'} readOnly />
            </div>
          </div>
        </div>
        <KeyList
          keys={keys}
          viewTab={viewTab}
          activeGroup={activeGroup}
          selectedKey={selectedKey}
          onSelectKey={handleSelectKey}
          onCopyKey={onCopyKey}
        />
      </main>
      <DetailPanel
        selectedKey={selectedKey}
        isOpen={!!selectedKey}
        onClose={onCloseDetail}
        onCopyKey={onCopyKey}
        onDeleteKey={onDeleteKey}
        onUpdateKey={onUpdateKey}
      />
    </div>
  );
}
