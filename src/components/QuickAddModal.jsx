import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { PROVIDER_DATA, TAG_OPTIONS } from '../utils/constants';
import { generateId } from '../utils/tauri';

export default function QuickAddModal({ isOpen, onClose, onSave, preFillKey, existingKeys = [] }) {
  const [step, setStep] = useState('provider'); // 'provider' | 'form'
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [customProviderName, setCustomProviderName] = useState('');
  const [providerSearch, setProviderSearch] = useState('');
  const [name, setName] = useState('');
  const [keyValue, setKeyValue] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [project, setProject] = useState('');
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [comboboxPanelStyle, setComboboxPanelStyle] = useState({});
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [saving, setSaving] = useState(false);

  // Collect existing projects
  const existingProjects = useMemo(() => {
    const projects = new Set();
    existingKeys.forEach(k => {
      if (k.project && k.project.trim()) {
        projects.add(k.project.trim());
      }
    });
    return Array.from(projects).sort();
  }, [existingKeys]);

  // Filter projects by current input
  const filteredProjects = useMemo(() => {
    if (!project.trim()) return existingProjects;
    const q = project.toLowerCase();
    return existingProjects.filter(p => p.toLowerCase().includes(q));
  }, [existingProjects, project]);

  const searchInputRef = useRef(null);
  const nameInputRef = useRef(null);
  const saveBtnRef = useRef(null);
  const projectComboRef = useRef(null);

  const isCustom = selectedProvider?.id === 'custom';

  // Reset form on open
  useEffect(() => {
    if (isOpen) {
      setStep('provider');
      setSelectedProvider(null);
      setCustomProviderName('');
      setProviderSearch('');
      setName('');
      setKeyValue(preFillKey || '');
      setSelectedTags([]);
      setProject('');
      setProjectDropdownOpen(false);
      setSaving(false);
    }
  }, [isOpen, preFillKey]);

  // Click-outside and scroll to close project combobox
  useEffect(() => {
    if (!projectDropdownOpen) return;
    const handleClickOutside = (e) => {
      if (projectComboRef.current && !projectComboRef.current.contains(e.target)) {
        setProjectDropdownOpen(false);
      }
    };
    const handleScroll = () => {
      setProjectDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    // Close on any scroll within the modal
    const modal = projectComboRef.current?.closest('.qa-step');
    if (modal) modal.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (modal) modal.removeEventListener('scroll', handleScroll);
    };
  }, [projectDropdownOpen]);

  // Calculate fixed position for combobox panel (smart placement)
  const openCombobox = useCallback(() => {
    if (projectComboRef.current) {
      const wrap = projectComboRef.current.querySelector('.qa-combobox-input-wrap');
      if (wrap) {
        const rect = wrap.getBoundingClientRect();
        const viewportH = window.innerHeight;
        const gap = 8;
        const panelMaxH = 220;
        const spaceBelow = viewportH - rect.bottom - gap - 12; // 12px safe margin
        const spaceAbove = rect.top - gap - 12;

        // Decide: open below or above
        if (spaceBelow >= Math.min(panelMaxH, 120)) {
          // Enough space below
          setComboboxPanelStyle({
            top: rect.bottom + gap + 'px',
            left: rect.left + 'px',
            width: rect.width + 'px',
            maxHeight: Math.min(panelMaxH, spaceBelow) + 'px',
          });
        } else if (spaceAbove >= Math.min(panelMaxH, 120)) {
          // Open above
          setComboboxPanelStyle({
            bottom: (viewportH - rect.top + gap) + 'px',
            left: rect.left + 'px',
            width: rect.width + 'px',
            maxHeight: Math.min(panelMaxH, spaceAbove) + 'px',
          });
        } else {
          // Fallback: center in viewport with max available height
          const maxAvail = Math.max(spaceBelow, spaceAbove, 100);
          setComboboxPanelStyle({
            top: spaceAbove > spaceBelow ? (gap + 12) + 'px' : 'auto',
            bottom: spaceBelow >= spaceAbove ? (gap + 12) + 'px' : 'auto',
            left: rect.left + 'px',
            width: rect.width + 'px',
            maxHeight: maxAvail + 'px',
          });
        }
      }
    }
    setProjectDropdownOpen(true);
  }, []);

  // Auto-focus
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      if (step === 'provider') {
        searchInputRef.current?.focus();
      } else {
        nameInputRef.current?.focus();
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [isOpen, step]);

  // Auto-select provider if pre-filled
  useEffect(() => {
    if (isOpen && preFillKey?.provider) {
      const provider = PROVIDER_DATA.find(p => p.name === preFillKey.provider);
      if (provider) {
        setSelectedProvider(provider);
        setStep('form');
      }
    }
  }, [isOpen, preFillKey]);

  // Filter providers by search query
  const filteredProviders = useMemo(() => {
    if (!providerSearch.trim()) return PROVIDER_DATA;
    const q = providerSearch.toLowerCase();
    return PROVIDER_DATA.filter(
      p => p.name.toLowerCase().includes(q) || p.id.includes(q)
    );
  }, [providerSearch]);

  const handleProviderSelect = useCallback((p) => {
    setSelectedProvider(p);
    setStep('form');
  }, []);

  const handleOpenApiKeyPage = useCallback(() => {
    if (!selectedProvider?.apiUrl) return;
    window.open(selectedProvider.apiUrl, '_blank', 'noopener');
  }, [selectedProvider]);

  const handleBack = useCallback(() => {
    setStep('provider');
    setProviderSearch('');
  }, []);

  const toggleTag = useCallback((tag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  }, []);

  // For custom provider, require customProviderName and keyValue
  // Name is optional but recommended
  const isValid = isCustom
    ? customProviderName.trim().length > 0 && keyValue.trim().length > 0
    : keyValue.trim().length > 0;

  const handleSave = useCallback(() => {
    if (!isValid || saving) return;
    setSaving(true);

    const btn = saveBtnRef.current;
    if (btn) {
      btn.textContent = '\u2713 \u5df2\u4fdd\u5b58';
      btn.style.background = 'var(--success)';

      // Particle burst effect
      const rect = btn.getBoundingClientRect();
      const appWindow = btn.closest('.app-window');
      if (appWindow) {
        const appRect = appWindow.getBoundingClientRect();
        const container = document.createElement('div');
        container.className = 'particles';
        container.style.left = (rect.left - appRect.left + rect.width / 2) + 'px';
        container.style.top = (rect.top - appRect.top + rect.height / 2) + 'px';

        for (let i = 0; i < 6; i++) {
          const p = document.createElement('div');
          p.className = 'particle';
          const angle = (Math.PI * 2 / 6) * i;
          const dist = 30 + Math.random() * 20;
          p.style.setProperty('--px', Math.cos(angle) * dist + 'px');
          p.style.setProperty('--py', Math.sin(angle) * dist + 'px');
          p.style.animationDelay = (i * 30) + 'ms';
          container.appendChild(p);
        }

        appWindow.appendChild(container);
        setTimeout(() => container.remove(), 800);
      }
    }

    const providerName = isCustom
      ? customProviderName.trim()
      : (selectedProvider ? selectedProvider.name : '\u5176\u4ed6');

    const keyData = {
      id: generateId(),
      name: name.trim(),
      key: keyValue.trim(),
      provider: providerName,
      project: project.trim(),
      tags: selectedTags,
      env: selectedTags.includes('\u751f\u4ea7') ? 'Production'
        : selectedTags.includes('\u5f00\u53d1') ? 'Development'
        : selectedTags.includes('\u6d4b\u8bd5') ? 'Staging'
        : '',
      created: Date.now(),
      expires: null,
      status: 'valid',
      note: '',
    };

    setTimeout(() => {
      onSave(keyData);
      onClose();
      if (btn) {
        btn.textContent = '\u4fdd\u5b58';
        btn.style.background = '';
      }
    }, 800);
  }, [name, keyValue, selectedProvider, customProviderName, isCustom, selectedTags, project, isValid, saving, onSave, onClose]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      if (step === 'form') {
        handleBack();
      } else {
        onClose();
      }
    }
  }, [onClose, step, handleBack]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  return (
    <div className={`modal-backdrop${isOpen ? ' active' : ''}`}>
      <div className="modal qa-modal">

        {/* ── Shared header ── */}
        <div className="qa-header">
          <button
            className={`qa-back-btn${step === 'form' ? ' visible' : ''}`}
            onClick={handleBack}
            tabIndex={step === 'form' ? 0 : -1}
            aria-label={'\u8fd4\u56de'}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M12.5 15L7.5 10L12.5 5"
                stroke="currentColor" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round"
              />
            </svg>
          </button>
          <div className="qa-title">
            {step === 'provider' ? '\u9009\u62e9\u670d\u52a1\u5546' : '\u6dfb\u52a0 API Key'}
          </div>
          <button className="qa-close-btn" onClick={onClose} aria-label={'\u5173\u95ed'}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M13.5 4.5L4.5 13.5M4.5 4.5L13.5 13.5"
                stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* ── Step 1: Provider selection ── */}
        <div className={`qa-step qa-step-provider${step === 'provider' ? ' active' : ''}`}>
          <div className="qa-search-wrap">
            <svg className="qa-search-icon" width="15" height="15" viewBox="0 0 15 15" fill="none">
              <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M10.5 10.5L13.5 13.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <input
              ref={searchInputRef}
              className="qa-search-input"
              placeholder={'\u641c\u7d22\u670d\u52a1\u5546\u2026'}
              value={providerSearch}
              onChange={e => setProviderSearch(e.target.value)}
            />
            {providerSearch && (
              <button
                className="qa-search-clear"
                onClick={() => setProviderSearch('')}
                aria-label={'\u6e05\u9664'}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="6" fill="currentColor" opacity="0.15" />
                  <path d="M9 5L5 9M5 5L9 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>

          <div className="qa-provider-grid">
            {filteredProviders.map(p => (
              <button
                key={p.id}
                className={`qa-provider-card${selectedProvider?.id === p.id ? ' selected' : ''}${p.id === 'custom' ? ' custom' : ''}`}
                onClick={() => handleProviderSelect(p)}
              >
                <div
                  className={`qa-provider-icon${p.id === 'custom' ? ' custom-icon' : ''}`}
                  style={p.id !== 'custom' ? { background: `linear-gradient(135deg, ${p.color}18, ${p.color}08)` } : undefined}
                >
                  <img
                    src={p.icon}
                    alt={p.name}
                    className="qa-provider-img"
                    draggable={false}
                  />
                </div>
                <span className="qa-provider-name">{p.name}</span>
              </button>
            ))}
            {filteredProviders.length === 0 && (
              <div className="qa-provider-empty">{'\u672a\u627e\u5230\u5339\u914d\u7684\u670d\u52a1\u5546'}</div>
            )}
          </div>
        </div>

        {/* ── Step 2: Key details form ── */}
        <div className={`qa-step qa-step-form${step === 'form' ? ' active' : ''}`}>

          {/* Selected provider badge + Get API Key link */}
          {selectedProvider && !isCustom && (
            <div className="qa-selected-provider">
              <div className="qa-sp-icon" style={{ background: `linear-gradient(135deg, ${selectedProvider.color}18, ${selectedProvider.color}08)` }}>
                <img src={selectedProvider.icon} alt={selectedProvider.name} className="qa-sp-img" />
              </div>
              <span className="qa-sp-name">{selectedProvider.name}</span>
              {selectedProvider.apiUrl && (
                <button className="qa-getkey-link" onClick={handleOpenApiKeyPage}>
                  {'\u83b7\u53d6 API Key'}
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M3.5 8.5L8.5 3.5M8.5 3.5H4.5M8.5 3.5V7.5"
                      stroke="currentColor" strokeWidth="1.3"
                      strokeLinecap="round" strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
            </div>
          )}

          {/* Custom provider name */}
          {isCustom && (
            <div className="qa-field">
              <label className="qa-label">{'\u670d\u52a1\u5546\u540d\u79f0'}</label>
              <input
                className="qa-input"
                placeholder={'\u8f93\u5165\u670d\u52a1\u5546\u540d\u79f0\uff0c\u4f8b\u5982\uff1aMy API'}
                value={customProviderName}
                onChange={e => setCustomProviderName(e.target.value)}
              />
            </div>
          )}

          {/* Name */}
          <div className="qa-field">
            <label className="qa-label">{'\u540d\u79f0'}</label>
            <input
              ref={nameInputRef}
              className="qa-input"
              placeholder={
                selectedProvider && !isCustom
                  ? `\u4f8b\u5982\uff1a\u6211\u7684 ${selectedProvider.name} Key`
                  : '\u4f8b\u5982\uff1a\u9879\u76ee\u7528 API Key'
              }
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          {/* Key value */}
          <div className="qa-field">
            <label className="qa-label">Key {'\u503c'}</label>
            <input
              className="qa-input qa-input-mono"
              placeholder={`${selectedProvider?.keyPrefix || 'sk-'}...`}
              value={keyValue}
              onChange={e => setKeyValue(e.target.value)}
            />
          </div>

          {/* Tags */}
          <div className="qa-field">
            <label className="qa-label">{'\u6807\u7b7e'}</label>
            {TAG_OPTIONS.length > 5 ? (
              <div className="qa-tag-selector" style={{ position: 'relative' }}>
                <button
                  className="qa-tag-dropdown-btn"
                  onClick={(e) => { e.stopPropagation(); setShowTagDropdown(!showTagDropdown); }}
                  onBlur={() => setTimeout(() => setShowTagDropdown(false), 150)}
                >
                  <span className="qa-tag-dropdown-text">
                    {selectedTags.length > 0 
                      ? `已选择 ${selectedTags.length} 个标签` 
                      : '选择标签...'}
                  </span>
                  <svg className="qa-tag-dropdown-arrow" width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {showTagDropdown && (
                  <div className="qa-tag-dropdown">
                    {TAG_OPTIONS.map(tag => (
                      <div
                        key={tag}
                        className={`qa-tag-option${selectedTags.includes(tag) ? ' selected' : ''}`}
                        onClick={() => toggleTag(tag)}
                      >
                        <div className="qa-tag-option-check">
                          {selectedTags.includes(tag) && (
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                              <polyline points="3 7.5 5.5 10 11 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>
                        <span className="qa-tag-option-text">{tag}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="qa-tags">
                {TAG_OPTIONS.map(tag => (
                  <span
                    key={tag}
                    className={`qa-tag${selectedTags.includes(tag) ? ' selected' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Project — Combobox */}
          <div className="qa-field">
            <label className="qa-label">{'\u9879\u76ee'}</label>
            <div className="qa-combobox" ref={projectComboRef}>
              <div className="qa-combobox-input-wrap">
                <input
                  className="qa-input qa-combobox-input"
                  placeholder={'\u9009\u62e9\u6216\u8f93\u5165\u9879\u76ee\u540d\u79f0\uff08\u53ef\u9009\uff09'}
                  value={project}
                  onChange={e => { setProject(e.target.value); openCombobox(); }}
                  onFocus={openCombobox}
                />
                <button
                  type="button"
                  className={`qa-combobox-arrow${projectDropdownOpen ? ' open' : ''}`}
                  onClick={() => {
                    if (projectDropdownOpen) {
                      setProjectDropdownOpen(false);
                    } else {
                      openCombobox();
                    }
                  }}
                  tabIndex={-1}
                  aria-label="展开项目列表"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              {projectDropdownOpen && existingProjects.length > 0 && createPortal(
                <div className="qa-combobox-panel" style={comboboxPanelStyle}>
                  {filteredProjects.length > 0 ? (
                    filteredProjects.map(p => (
                      <div
                        key={p}
                        className={`qa-combobox-option${project === p ? ' selected' : ''}`}
                        onClick={() => { setProject(p); setProjectDropdownOpen(false); }}
                      >
                        <span className="qa-combobox-dot" />
                        <span className="qa-combobox-text">{p}</span>
                        {project === p && (
                          <svg className="qa-combobox-check" width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <polyline points="3 7.5 5.5 10 11 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="qa-combobox-empty">{'\u65e0\u5339\u914d\u9879\u76ee\uff0c\u76f4\u63a5\u8f93\u5165\u5373\u53ef\u65b0\u5efa'}</div>
                  )}
                </div>,
                document.body
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="qa-actions">
            <button className="qa-btn qa-btn-secondary" onClick={onClose}>
              {'\u53d6\u6d88'}
            </button>
            <button
              ref={saveBtnRef}
              className="qa-btn qa-btn-primary"
              onClick={handleSave}
              style={!isValid ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
            >
              {'\u4fdd\u5b58'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
