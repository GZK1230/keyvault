import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AUTO_LOCK_OPTIONS } from '../utils/constants';
import { useTheme } from '../contexts/ThemeContext';
import { lockVault, enableAutostart, disableAutostart } from '../utils/tauri';

// GitHub repo for update checks — change to your actual repo
const GITHUB_REPO = 'YOUR_USERNAME/KeyVault';
const APP_VERSION = '0.1.0';

function Toggle({ value, onChange, disabled }) {
  return (
    <div
      className={`settings-toggle${value ? ' on' : ''}${disabled ? ' disabled' : ''}`}
      onClick={() => !disabled && onChange(!value)}
      title={disabled ? '即将支持' : undefined}
    >
      <div className="settings-toggle-knob" />
    </div>
  );
}

/* ─── Change Password Inline Form ─── */
function ChangePasswordForm({ onChangePassword, onClose }) {
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const oldRef = useRef(null);

  useEffect(() => {
    oldRef.current?.focus();
  }, []);

  const handleSubmit = useCallback(async () => {
    setError('');
    if (newPwd.length < 6) {
      setError('新密码至少 6 个字符');
      return;
    }
    if (newPwd !== confirmPwd) {
      setError('两次输入的新密码不一致');
      return;
    }
    setLoading(true);
    try {
      await onChangePassword(oldPwd, newPwd);
      setSuccess(true);
      setTimeout(onClose, 1200);
    } catch (err) {
      setError(err?.message || '修改失败');
    } finally {
      setLoading(false);
    }
  }, [oldPwd, newPwd, confirmPwd, onChangePassword, onClose]);

  if (success) {
    return (
      <div className="settings-pwd-form">
        <div className="settings-pwd-success">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>密码修改成功</span>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-pwd-form">
      <input
        ref={oldRef}
        className="settings-pwd-input"
        type="password"
        placeholder="当前密码"
        value={oldPwd}
        onChange={e => setOldPwd(e.target.value)}
        autoComplete="off"
      />
      <input
        className="settings-pwd-input"
        type="password"
        placeholder="新密码（至少 6 位）"
        value={newPwd}
        onChange={e => setNewPwd(e.target.value)}
        autoComplete="off"
      />
      <input
        className="settings-pwd-input"
        type="password"
        placeholder="确认新密码"
        value={confirmPwd}
        onChange={e => setConfirmPwd(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
        autoComplete="off"
      />
      {error && <div className="settings-pwd-error">{error}</div>}
      <div className="settings-pwd-actions">
        <button className="settings-action-btn" onClick={onClose}>取消</button>
        <button
          className="settings-action-btn primary"
          onClick={handleSubmit}
          disabled={loading || !oldPwd || !newPwd || !confirmPwd}
        >
          {loading ? '修改中...' : '确认修改'}
        </button>
      </div>
    </div>
  );
}

export default function Settings({ settings, onSettingsChange, onBack, onToggleTheme, onLock, onChangePassword, onResetVault }) {
  const { theme } = useTheme();
  const [resetConfirm, setResetConfirm] = useState(false);
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [updateStatus, setUpdateStatus] = useState('');
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(null);

  const handleChange = useCallback((key, value) => {
    if (key === 'startOnBoot') {
      if (value) enableAutostart().catch(() => {});
      else disableAutostart().catch(() => {});
    }
    onSettingsChange({ [key]: value });
  }, [onSettingsChange]);

  const themeOptions = [
    { value: 'light', label: '浅色' },
    { value: 'dark', label: '深色' },
    { value: 'system', label: '跟随系统' },
  ];

  // ─── Check for updates via GitHub Releases API ───
  const handleCheckUpdate = useCallback(async () => {
    if (updateChecking) return;
    setUpdateChecking(true);
    setUpdateStatus('');
    setUpdateAvailable(null);

    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
      if (!res.ok) {
        if (res.status === 404) {
          setUpdateStatus('未找到发布版本，请确认仓库地址');
        } else {
          setUpdateStatus('检查失败（HTTP ' + res.status + '）');
        }
        return;
      }
      const data = await res.json();
      const latestTag = (data.tag_name || '').replace(/^v/, '');
      const currentVer = APP_VERSION.replace(/^v/, '');

      // Simple semver comparison
      const cmp = (a, b) => {
        const pa = a.split('.').map(Number);
        const pb = b.split('.').map(Number);
        for (let i = 0; i < 3; i++) {
          if ((pa[i] || 0) > (pb[i] || 0)) return 1;
          if ((pa[i] || 0) < (pb[i] || 0)) return -1;
        }
        return 0;
      };

      if (cmp(latestTag, currentVer) > 0) {
        setUpdateAvailable({
          version: latestTag,
          url: data.html_url || `https://github.com/${GITHUB_REPO}/releases/latest`,
          body: data.body || '',
        });
        setUpdateStatus(`发现新版本 v${latestTag}`);
      } else {
        setUpdateStatus('当前已是最新版本');
      }
    } catch {
      setUpdateStatus('网络错误，请检查网络连接');
    } finally {
      setUpdateChecking(false);
    }
  }, [updateChecking]);

  // ─── Reset app (clear all data) ───
  const handleReset = useCallback(async () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      return;
    }
    setResetConfirm(false);
    try {
      if (onResetVault) {
        await onResetVault();
      } else {
        await lockVault();
        if (onLock) onLock();
      }
    } catch (err) {
      console.error('Reset failed:', err);
    }
  }, [resetConfirm, onLock, onResetVault]);

  // Auto-dismiss reset confirmation after 3 seconds
  useEffect(() => {
    if (resetConfirm) {
      const timer = setTimeout(() => setResetConfirm(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [resetConfirm]);

  const handleChangePassword = useCallback(() => {
    setShowPwdForm(prev => !prev);
  }, []);

  const handleClosePwdForm = useCallback(() => {
    setShowPwdForm(false);
  }, []);

  return (
    <div className="main-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="sidebar-title">{'\u8BBE\u7F6E'}</span>
        </div>
        <div style={{ flex: 1, padding: '8px' }}>
          <button className="sidebar-item active" style={{ width: '100%' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            {'\u901A\u7528\u8BBE\u7F6E'}
          </button>
        </div>
        <div className="sidebar-footer">
          <button
            className="sidebar-item"
            style={{ width: '100%', gap: '8px', display: 'flex', alignItems: 'center' }}
            onClick={onBack}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            {'\u8FD4\u56DE\u4E3B\u754C\u9762'}
          </button>
        </div>
      </aside>

      <div className="content">
        <div className="content-header">
          <div className="content-title">{'\u901A\u7528\u8BBE\u7F6E'}</div>
        </div>
        <div className="settings-view">
          {/* Security */}
          <div className="settings-group">
            <div className="settings-group-title">{'\u5B89\u5168'}</div>
            <div className="settings-list">
              <div className="settings-row">
                <span className="settings-row-label">{'\u81EA\u52A8\u9501\u5B9A\u65F6\u95F4'}</span>
                <select
                  className="settings-select"
                  value={settings.autoLockMinutes}
                  onChange={e => handleChange('autoLockMinutes', Number(e.target.value))}
                >
                  {AUTO_LOCK_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="settings-row">
                <span className="settings-row-label">{'\u4FEE\u6539\u4E3B\u5BC6\u7801'}</span>
                <button className="settings-action-btn" onClick={handleChangePassword}>
                  {showPwdForm ? '\u53D6\u6D88' : '\u4FEE\u6539'}
                </button>
              </div>
              {showPwdForm && onChangePassword && (
                <div className="settings-row" style={{ display: 'block' }}>
                  <ChangePasswordForm
                    onChangePassword={onChangePassword}
                    onClose={handleClosePwdForm}
                  />
                </div>
              )}
              <div className="settings-row">
                <span className="settings-row-label">{'\u624B\u52A8\u9501\u5B9A\u4FDD\u9669\u5E93'}</span>
                <button className="settings-action-btn" onClick={onLock}>{'\u9501\u5B9A'}</button>
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div className="settings-group">
            <div className="settings-group-title">{'\u5916\u89C2'}</div>
            <div className="settings-list">
              <div className="settings-row">
                <span className="settings-row-label">{'\u4E3B\u9898'}</span>
                <select
                  className="settings-select"
                  value={settings.theme}
                  onChange={e => handleChange('theme', e.target.value)}
                >
                  {themeOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="settings-row">
                <span className="settings-row-label">{'\u5F00\u673A\u81EA\u542F'}</span>
                <Toggle
                  value={settings.startOnBoot}
                  onChange={v => handleChange('startOnBoot', v)}
                />
              </div>
              <div className="settings-row">
                <span className="settings-row-label">{'\u6700\u5C0F\u5316\u5230\u7CFB\u7EDF\u6258\u76D8'}</span>
                <Toggle
                  value={settings.minimizeToTray}
                  onChange={v => handleChange('minimizeToTray', v)}
                />
              </div>
            </div>
          </div>

          {/* Update */}
          <div className="settings-group">
            <div className="settings-group-title">{'\u5173\u4E8E'}</div>
            <div className="settings-list">
              <div className="settings-row">
                <span className="settings-row-label">
                  {'\u5F53\u524D\u7248\u672C'}
                  <span style={{ marginLeft: 8, color: 'var(--fg-secondary)', fontSize: 13 }}>v{APP_VERSION}</span>
                </span>
                <button
                  className="settings-action-btn"
                  onClick={handleCheckUpdate}
                  disabled={updateChecking}
                >
                  {updateChecking ? '\u68C0\u67E5\u4E2D...' : '\u68C0\u67E5\u66F4\u65B0'}
                </button>
              </div>
              {updateStatus && (
                <div className="settings-row" style={{ display: 'block', padding: '8px 0' }}>
                  <div style={{
                    fontSize: 13,
                    color: updateAvailable ? 'var(--primary)' : updateStatus.includes('\u6700\u65B0') ? 'var(--success)' : 'var(--fg-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}>
                    {updateAvailable ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2v13M5 12l7 7 7-7" />
                        </svg>
                        <span>{updateStatus}</span>
                        <a
                          href={updateAvailable.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            marginLeft: 'auto',
                            fontSize: 12,
                            color: 'var(--primary)',
                            textDecoration: 'none',
                            fontWeight: 500,
                          }}
                        >
                          {'\u524D\u5F80\u4E0B\u8F7D \u2197'}
                        </a>
                      </>
                    ) : (
                      <span>{updateStatus}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Data */}
          <div className="settings-group">
            <div className="settings-group-title">{'\u6570\u636E'}</div>
            <div className="settings-list">
              <div className="settings-row">
                <span className="settings-row-label danger">{'\u91CD\u7F6E\u5E94\u7528'}</span>
                <button
                  className={`settings-action-btn danger${resetConfirm ? ' confirm' : ''}`}
                  onClick={handleReset}
                  style={resetConfirm ? { background: 'var(--danger)', color: '#fff' } : undefined}
                >
                  {resetConfirm ? '\u786E\u8BA4\u91CD\u7F6E\uFF1F\u518D\u6B21\u70B9\u51FB' : '\u91CD\u7F6E'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
