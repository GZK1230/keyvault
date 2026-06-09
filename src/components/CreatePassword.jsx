import React, { useState, useCallback, useMemo } from 'react';
import { createVault } from '../utils/tauri';

export default function CreatePassword({ onSuccess }) {
  const [pwd1, setPwd1] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [error, setError] = useState('');

  const strength = useMemo(() => {
    let score = 0;
    if (pwd1.length >= 6) score++;
    if (pwd1.length >= 10) score++;
    if (/[a-z]/.test(pwd1) && /[A-Z]/.test(pwd1)) score++;
    if (/\d/.test(pwd1)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd1)) score++;

    const levels = [
      { w: '0%', c: '', t: '' },
      { w: '20%', c: 'var(--danger)', t: '\u975E\u5E38\u5F31' },
      { w: '40%', c: 'var(--warning)', t: '\u8F83\u5F31' },
      { w: '60%', c: 'var(--warning)', t: '\u4E00\u822C' },
      { w: '80%', c: 'var(--success)', t: '\u8F83\u5F3A' },
      { w: '100%', c: 'var(--success)', t: '\u975E\u5E38\u5B89\u5168' },
    ];
    return levels[score];
  }, [pwd1]);

  const matchError = pwd2.length > 0 && pwd1 !== pwd2;
  const isValid = pwd1.length >= 6 && pwd1 === pwd2;

  const handleSubmit = useCallback(async () => {
    if (!isValid) return;
    setError('');
    try {
      await createVault(pwd1);
      onSuccess();
    } catch (err) {
      setError(err?.message || '创建保险库失败，请重试');
    }
  }, [pwd1, isValid, onSuccess]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && isValid) {
      handleSubmit();
    }
  }, [isValid, handleSubmit]);

  return (
    <div className="create-password-screen">
      <div className="unlock-logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
      <div className="create-pwd-title">{'\u521B\u5EFA\u4E3B\u5BC6\u7801'}</div>
      <div className="create-pwd-subtitle">{'\u6B64\u5BC6\u7801\u5C06\u7528\u4E8E\u52A0\u5BC6\u548C\u4FDD\u62A4\u4F60\u7684\u6240\u6709 API Key'}</div>
      <div className="create-pwd-form">
        <input
          className="create-pwd-input"
          type="password"
          placeholder={'\u8F93\u5165\u4E3B\u5BC6\u7801'}
          value={pwd1}
          onChange={e => setPwd1(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />
        <div className="pwd-strength">
          <div
            className="pwd-strength-bar"
            style={{ width: strength.w, background: strength.c }}
          />
        </div>
        <div
          className="pwd-strength-text"
          style={{ color: strength.c || 'var(--fg-tertiary)' }}
        >
          {strength.t}
        </div>
        <input
          className="create-pwd-input"
          type="password"
          placeholder={'\u518D\u6B21\u786E\u8BA4\u5BC6\u7801'}
          value={pwd2}
          onChange={e => setPwd2(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />
        <div className={`pwd-match-error${matchError ? ' show' : ''}`}>
          {'\u4E24\u6B21\u8F93\u5165\u7684\u5BC6\u7801\u4E0D\u4E00\u81F4'}
        </div>
        {error && (
          <div className="pwd-match-error show" style={{ color: 'var(--danger)' }}>
            {error}
          </div>
        )}
        <button
          className="create-pwd-btn"
          onClick={handleSubmit}
          disabled={!isValid}
        >
          {'\u521B\u5EFA\u5BC6\u7801\u5E76\u8FDB\u5165'}
        </button>
      </div>
    </div>
  );
}
