import React, { useState, useCallback, useEffect, useRef } from 'react';
import { maskKey, formatDate } from '../utils/constants';

const ENV_OPTIONS = [
  { value: '', label: '\u65E0', desc: '\u4E0D\u8BBE\u7F6E\u73AF\u5883' },
  { value: 'Development', label: 'Development', desc: '\u5F00\u53D1\u73AF\u5883' },
  { value: 'Staging', label: 'Staging', desc: '\u6D4B\u8BD5\u73AF\u5883' },
  { value: 'Production', label: 'Production', desc: '\u751F\u4EA7\u73AF\u5883' },
];

function getEnvClass(env) {
  if (env === 'Production') return 'env-prod';
  if (env === 'Development') return 'env-dev';
  return '';
}

function getEnvLabel(env) {
  const opt = ENV_OPTIONS.find(o => o.value === env);
  return opt ? opt.label : env || '\u65E0';
}

/* ─── Inline Editable Text Field ─── */
function EditableText({ value, placeholder, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const [justSaved, setJustSaved] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(value || '');
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = useCallback(() => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed !== (value || '')) {
      onSave(trimmed);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 800);
    }
  }, [draft, value, onSave]);

  const cancel = useCallback(() => {
    setDraft(value || '');
    setEditing(false);
  }, [value]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { cancel(); }
  }, [commit, cancel]);

  if (editing) {
    return (
      <div className="detail-editable-inline">
        <input
          ref={inputRef}
          className="detail-inline-input"
          value={draft}
          placeholder={placeholder}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKeyDown}
        />
      </div>
    );
  }

  return (
    <div
      className={`detail-editable-text${!value ? ' empty' : ''}${justSaved ? ' just-saved' : ''}`}
      onClick={() => setEditing(true)}
      title={'\u70B9\u51FB\u7F16\u8F91'}
    >
      <span>{value || placeholder}</span>
      <svg className="detail-edit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
      {justSaved && (
        <svg className="detail-saved-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      )}
    </div>
  );
}

/* ─── Inline Editable Select ─── */
function EditableSelect({ value, options, onSave }) {
  const [open, setOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const handleSelect = useCallback((val) => {
    setOpen(false);
    if (val !== (value || '')) {
      onSave(val);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 800);
    }
  }, [value, onSave]);

  const currentLabel = getEnvLabel(value);
  const currentClass = getEnvClass(value);

  return (
    <div className={`detail-editable-select${justSaved ? ' just-saved-wrap' : ''}`}>
      <div
        className={`detail-editable-text${!value ? ' empty' : ''}${open ? ' open' : ''}${justSaved ? ' just-saved' : ''}`}
        onClick={() => setOpen(!open)}
        title={'\u70B9\u51FB\u7F16\u8F91'}
      >
        {value ? (
          <span className={`key-tag ${currentClass}`}>{currentLabel}</span>
        ) : (
          <span>{'\u8BBE\u7F6E\u73AF\u5883'}</span>
        )}
        <svg className={`detail-edit-icon detail-select-arrow${open ? ' open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
        {justSaved && (
          <svg className="detail-saved-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </div>
      {open && (
        <div className="detail-inline-options">
          {options.map(opt => (
            <div
              key={opt.value || '__none__'}
              className={`detail-inline-option${opt.value === (value || '') ? ' active' : ''}`}
              onClick={() => handleSelect(opt.value)}
            >
              <span className="detail-option-label">{opt.label}</span>
              <span className="detail-option-desc">{opt.desc}</span>
              {opt.value === (value || '') && (
                <svg className="detail-option-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========== Main DetailPanel ========== */
export default function DetailPanel({ selectedKey, isOpen, onClose, onCopyKey, onDeleteKey, onUpdateKey }) {
  const [keyVisible, setKeyVisible] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [copyBtnText, setCopyBtnText] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const charsRef = useRef(null);

  // Reset state when selected key changes
  useEffect(() => {
    setKeyVisible(false);
    setCopyFeedback(false);
    setCopyBtnText(null);
    setDeleteConfirm(false);
  }, [selectedKey?.id]);

  // Toggle key status (active/inactive)
  const handleToggleStatus = useCallback(() => {
    if (!selectedKey || !onUpdateKey) return;
    const newStatus = selectedKey.status === 'disabled' ? 'valid' : 'disabled';
    onUpdateKey(selectedKey.id, { status: newStatus });
  }, [selectedKey, onUpdateKey]);

  const maskedDisplay = useCallback(() => {
    if (!selectedKey) return '';
    return selectedKey.key.substring(0, 6) + '\u2022'.repeat(20) + selectedKey.key.slice(-4);
  }, [selectedKey]);

  const handleToggleVisibility = useCallback(() => {
    if (!selectedKey) return;
    const newVisible = !keyVisible;
    setKeyVisible(newVisible);

    const chars = charsRef.current?.querySelectorAll('.detail-key-char');
    if (!chars) return;

    const display = newVisible
      ? selectedKey.key
      : selectedKey.key.substring(0, 6) + '\u2022'.repeat(20) + selectedKey.key.slice(-4);

    chars.forEach((el, i) => {
      setTimeout(() => {
        el.classList.add('flipping');
        setTimeout(() => {
          el.textContent = display[i] || '';
          el.classList.remove('flipping');
        }, 75);
      }, i * 25);
    });
  }, [keyVisible, selectedKey]);

  const handleCopy = useCallback(() => {
    if (!selectedKey) return;
    onCopyKey(selectedKey.key);
    setCopyFeedback(true);
    setCopyBtnText('\u5DF2\u590D\u5236');
    setTimeout(() => {
      setCopyFeedback(false);
      setCopyBtnText(null);
    }, 2000);
  }, [selectedKey, onCopyKey]);

  const handleDeleteClick = useCallback(() => {
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }
    if (selectedKey && onDeleteKey) {
      onDeleteKey(selectedKey.id);
    }
  }, [deleteConfirm, selectedKey, onDeleteKey]);

  useEffect(() => {
    if (deleteConfirm) {
      const timer = setTimeout(() => setDeleteConfirm(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [deleteConfirm]);

  const handleProjectSave = useCallback((newProject) => {
    if (selectedKey && onUpdateKey) {
      onUpdateKey(selectedKey.id, { project: newProject });
    }
  }, [selectedKey, onUpdateKey]);

  const handleEnvSave = useCallback((newEnv) => {
    if (selectedKey && onUpdateKey) {
      onUpdateKey(selectedKey.id, { env: newEnv });
    }
  }, [selectedKey, onUpdateKey]);

  const handleNameSave = useCallback((newName) => {
    if (selectedKey && onUpdateKey && newName) {
      onUpdateKey(selectedKey.id, { name: newName });
    }
  }, [selectedKey, onUpdateKey]);

  const handleNoteSave = useCallback((newNote) => {
    if (selectedKey && onUpdateKey) {
      onUpdateKey(selectedKey.id, { note: newNote });
    }
  }, [selectedKey, onUpdateKey]);

  const renderKeyChars = useCallback((str) => {
    return str.split('').map((c, i) => (
      <span key={i} className="detail-key-char" style={{ animationDelay: `${i * 20}ms` }}>
        {c}
      </span>
    ));
  }, []);

  const displayKey = keyVisible
    ? selectedKey?.key
    : maskedDisplay();

  return (
    <div className={`detail-panel${isOpen ? ' open' : ''}`}>
      <button className="detail-close" onClick={onClose}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      {selectedKey && (
        <div>
          <div className="detail-field">
            <div className="detail-label">{'\u540D\u79F0'}</div>
            <EditableText
              value={selectedKey.name}
              placeholder={'\u8BBE\u7F6E\u540D\u79F0'}
              onSave={handleNameSave}
            />
          </div>

          <div className="detail-field">
            <div className="detail-label">Key {'\u503C'}</div>
            <div className="detail-value-mono">
              <div className="detail-key-chars" ref={charsRef}>
                {renderKeyChars(displayKey)}
              </div>
              <button className="detail-eye-btn" onClick={handleToggleVisibility}>
                {keyVisible ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-label">服务商</div>
            <div className="detail-value">{selectedKey.provider}</div>
          </div>

          {/* ── Status Toggle ── */}
          <div className="detail-field">
            <div className="detail-label">状态</div>
            <div className="detail-status-toggle" onClick={handleToggleStatus}>
              <span className={`detail-status-indicator ${selectedKey.status}`} />
              <span className="detail-status-text">
                {selectedKey.status === 'disabled' ? '已停用' : 
                 selectedKey.status === 'expired' ? '已过期' : 
                 selectedKey.status === 'expiring' ? '即将过期' : '启用中'}
              </span>
              <div className={`detail-toggle-switch${selectedKey.status !== 'disabled' ? ' on' : ''}`}>
                <div className="detail-toggle-knob" />
              </div>
            </div>
          </div>

          {/* ── Editable: Project ── */}
          <div className="detail-field">
            <div className="detail-label">{'\u9879\u76EE'}</div>
            <EditableText
              value={selectedKey.project}
              placeholder={'\u8BBE\u7F6E\u9879\u76EE\u540D\u79F0'}
              onSave={handleProjectSave}
            />
          </div>

          {/* ── Editable: Environment ── */}
          <div className="detail-field">
            <div className="detail-label">{'\u73AF\u5883'}</div>
            <EditableSelect
              value={selectedKey.env}
              options={ENV_OPTIONS}
              onSave={handleEnvSave}
            />
          </div>

          <div className="detail-field">
            <div className="detail-label">{'\u521B\u5EFA\u65F6\u95F4'}</div>
            <div className="detail-value" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatDate(selectedKey.created)}
            </div>
          </div>

          {selectedKey.expires != null && (
            <div className="detail-field">
              <div className="detail-label">{'\u8FC7\u671F\u65F6\u95F4'}</div>
              <div
                className="detail-value"
                style={{
                  fontVariantNumeric: 'tabular-nums',
                  color: selectedKey.status === 'expired'
                    ? 'var(--danger)'
                    : selectedKey.status === 'expiring'
                      ? 'var(--warning)'
                      : undefined,
                }}
              >
                {formatDate(selectedKey.expires)}
                {selectedKey.status === 'expired' && ' \uFF08\u5DF2\u8FC7\u671F\uFF09'}
                {selectedKey.status === 'expiring' && ' \uFF08\u5373\u5C06\u8FC7\u671F\uFF09'}
              </div>
            </div>
          )}

          <div className="detail-field">
            <div className="detail-label">{'\u5907\u6CE8'}</div>
            <EditableText
              value={selectedKey.note}
              placeholder={'\u6DFB\u52A0\u5907\u6CE8'}
              onSave={handleNoteSave}
            />
          </div>

          <div className="detail-field" style={{ marginTop: '24px' }}>
            <button
              className="detail-copy-btn"
              onClick={handleCopy}
              style={copyBtnText ? { background: 'var(--success)' } : undefined}
            >
              {copyBtnText ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
              {copyBtnText || '\u590D\u5236 Key'}
              <span className={`copy-feedback${copyFeedback ? ' show' : ''}`}>
                {'\u5DF2\u590D\u5236\uFF0C30 \u79D2\u540E\u81EA\u52A8\u6E05\u9664'}
              </span>
            </button>
          </div>

          {/* Delete button */}
          <div className="detail-field" style={{ marginTop: '12px' }}>
            <button
              className={`detail-delete-btn${deleteConfirm ? ' confirm' : ''}`}
              onClick={handleDeleteClick}
            >
              {deleteConfirm ? (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  {'\u786E\u8BA4\u5220\u9664\uFF1F\u518D\u6B21\u70B9\u51FB\u786E\u8BA4'}
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  {'\u5220\u9664 Key'}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
