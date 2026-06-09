import React, { useState, useCallback, useRef } from 'react';
import { unlockVault } from '../utils/tauri';

export default function Unlock({ onUnlock }) {
  const [password, setPassword] = useState('');
  const [shaking, setShaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const formRef = useRef(null);

  const triggerShake = useCallback((msg) => {
    setShaking(false);
    setErrorMsg(msg);
    void formRef.current?.offsetWidth;
    setShaking(true);
    setTimeout(() => {
      setShaking(false);
      setErrorMsg('');
    }, 1500);
  }, []);

  const doUnlock = useCallback(async () => {
    if (password.length === 0) {
      triggerShake('\u8BF7\u8F93\u5165\u4E3B\u5BC6\u7801');
      return;
    }

    setUnlocking(true);
    try {
      await unlockVault(password);
      setTimeout(() => {
        onUnlock(password);
      }, 800);
    } catch {
      setUnlocking(false);
      triggerShake('\u5BC6\u7801\u9519\u8BEF\uFF0C\u8BF7\u91CD\u8BD5');
    }
  }, [password, onUnlock, triggerShake]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      doUnlock();
    }
  }, [doUnlock]);

  return (
    <div className="unlock-screen">
      <div className={`unlock-logo${unlocking ? ' unlocking' : ''}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
      <div className="unlock-title">KeyVault</div>
      <div className="unlock-subtitle">{'\u8F93\u5165\u4E3B\u5BC6\u7801\u89E3\u9501\u4FDD\u9669\u5E93'}</div>
      <div
        className={`unlock-form${shaking ? ' shake' : ''}`}
        ref={formRef}
      >
        <input
          className="unlock-input"
          type="password"
          placeholder={'\u8F93\u5165\u4E3B\u5BC6\u7801'}
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          autoFocus
        />
        <button className="unlock-btn" onClick={doUnlock}>
          {'\u89E3\u9501'}
        </button>
        <div className={`unlock-error-msg${errorMsg ? ' show' : ''}`}>
          {errorMsg}
        </div>
        <div className="unlock-hint">{'\u6570\u636E\u4EC5\u5B58\u50A8\u5728\u672C\u5730\u8BBE\u5907'}</div>
      </div>
    </div>
  );
}
