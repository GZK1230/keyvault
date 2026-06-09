import React, { useCallback } from 'react';
import { closeWindow, hideWindow, minimizeWindow, toggleMaximize } from '../utils/tauri';

export default function Titlebar({ minimizeToTray = false }) {

  const handleMinimize = useCallback(() => {
    minimizeWindow();
  }, []);

  const handleToggleMax = useCallback(() => {
    toggleMaximize();
  }, []);

  const handleClose = useCallback(() => {
    if (minimizeToTray) {
      hideWindow();
    } else {
      closeWindow();
    }
  }, [minimizeToTray]);

  return (
    <div className="titlebar" data-tauri-drag-region>
      <div className="titlebar-title" data-tauri-drag-region>KeyVault</div>
      <div className="win-controls">
        <div
          className="titlebar-button"
          onClick={handleMinimize}
          title="最小化"
        >
          <svg width="10" height="10" viewBox="0 0 10 10">
            <line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
        <div
          className="titlebar-button"
          onClick={handleToggleMax}
          title="最大化"
        >
          <svg width="10" height="10" viewBox="0 0 10 10">
            <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
        <div
          className="titlebar-button titlebar-button-close"
          onClick={handleClose}
          title="关闭"
        >
          <svg width="10" height="10" viewBox="0 0 10 10">
            <line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" strokeWidth="1.2" />
            <line x1="10" y1="0" x2="0" y2="10" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </div>
      </div>
    </div>
  );
}
