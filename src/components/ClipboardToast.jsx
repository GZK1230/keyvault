import React, { useEffect, useState } from 'react';

export default function ClipboardToast({ data, onSave, onDismiss }) {
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setShow(true);
      setSaved(false);
    } else {
      setShow(false);
      setSaved(false);
    }
  }, [data]);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => {
      setShow(false);
      setTimeout(() => {
        onSave();
      }, 300);
    }, 1500);
  };

  const handleDismiss = () => {
    setShow(false);
    setTimeout(() => {
      onDismiss();
    }, 300);
  };

  if (!data) return null;

  return (
    <div className={`toast${show ? ' show' : ''}`}>
      {!saved ? (
        <>
          <div className="toast-header">
            <div className="toast-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <div className="toast-title">{'\u68C0\u6D4B\u5230 API Key'}</div>
          </div>
          <div className="toast-body">{data.masked}</div>
          <div className="toast-actions">
            <button className="toast-btn toast-btn-ignore" onClick={handleDismiss}>
              {'\u5FFD\u7565'}
            </button>
            <button className="toast-btn toast-btn-save" onClick={handleSave}>
              {'\u4FDD\u5B58'}
            </button>
          </div>
        </>
      ) : (
        <div className="toast-saved">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {'\u5DF2\u4FDD\u5B58\u5230\u4FDD\u9669\u5E93'}
        </div>
      )}
    </div>
  );
}
