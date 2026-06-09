import React, { useState, useCallback } from 'react';

const STEPS = [
  {
    title: '\u5B89\u5168\u5B58\u50A8',
    desc: 'AES-256 \u52A0\u5BC6\uFF0C\u6240\u6709\u6570\u636E\u4EC5\u5B58\u672C\u5730\uFF0C\u6C38\u4E0D\u4E0A\u4F20\u4E91\u7AEF',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
  {
    title: '\u667A\u80FD\u6355\u83B7',
    desc: '\u81EA\u52A8\u68C0\u6D4B\u526A\u8D34\u677F\u4E2D\u7684 API Key\uFF0C\u4E00\u952E\u4FDD\u5B58\u4E0D\u9057\u6F0F',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="M12 6v4" />
        <path d="M5 10h14l-1.5 10.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 10z" />
      </svg>
    ),
  },
  {
    title: '\u5FEB\u901F\u67E5\u627E',
    desc: '\u5168\u5C40\u5FEB\u6377\u952E\u5524\u8D77\u641C\u7D22\uFF0C3 \u79D2\u5185\u53D6\u7528\u4EFB\u4F55 Key',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21l-4.35-4.35" />
        <path d="M8 11h6" />
        <path d="M11 8v6" />
      </svg>
    ),
  },
];

export default function Onboarding({ onContinue }) {
  const [step, setStep] = useState(0);

  const handlePrev = useCallback(() => {
    setStep(prev => Math.max(0, prev - 1));
  }, []);

  const handleNext = useCallback(() => {
    if (step < STEPS.length - 1) {
      setStep(prev => prev + 1);
    } else {
      onContinue();
    }
  }, [step, onContinue]);

  const current = STEPS[step];

  return (
    <div className="onboarding-screen">
      <div className="onboard-steps">
        {STEPS.map((s, i) => (
          <div key={i} className={`onboard-step${i === step ? ' active' : ''}`}>
            <div className="onboard-icon">{s.icon}</div>
            <div className="onboard-step-title">{s.title}</div>
            <div className="onboard-step-desc">{s.desc}</div>
          </div>
        ))}
      </div>

      <div className="onboard-dots">
        {STEPS.map((_, i) => (
          <div key={i} className={`onboard-dot${i === step ? ' active' : ''}`} />
        ))}
      </div>

      <div className="onboard-nav">
        <button className="onboard-btn-primary" onClick={handleNext}>
          {step === STEPS.length - 1 ? '\u5F00\u59CB\u4F7F\u7528' : '\u7EE7\u7EED'}
        </button>
        <button
          className="onboard-btn-secondary"
          onClick={handlePrev}
          style={{ visibility: step > 0 ? 'visible' : 'hidden' }}
        >
          {'\u4E0A\u4E00\u6B65'}
        </button>
      </div>

      <button className="onboard-skip" onClick={onContinue}>
        {'\u8DF3\u8FC7'}
      </button>
    </div>
  );
}
