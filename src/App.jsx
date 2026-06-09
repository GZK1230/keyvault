import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ThemeContext } from './contexts/ThemeContext';
import {
  checkVaultExists, getAllKeys, getSettings,
  saveKey as saveKeyBackend, deleteKey as deleteKeyBackend,
  updateKey as updateKeyBackend,
  updateSettings as updateSettingsBackend,
  lockVault,
  changePassword as changePasswordBackend,
  resetVault as resetVaultBackend,
} from './utils/tauri';

import Titlebar from './components/Titlebar';
import Onboarding from './components/Onboarding';
import CreatePassword from './components/CreatePassword';
import Unlock from './components/Unlock';
import MainLayout from './components/MainLayout';
import SearchOverlay from './components/SearchOverlay';
import QuickAddModal from './components/QuickAddModal';
import Settings from './components/Settings';

const SCREENS = {
  ONBOARDING: 'onboarding',
  CREATE_PASSWORD: 'createPassword',
  UNLOCK: 'unlock',
  MAIN: 'main',
  SETTINGS: 'settings',
};

export default function App() {
  const [currentScreen, setCurrentScreen] = useState(SCREENS.ONBOARDING);
  const [keys, setKeys] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);
  const [settings, setSettings] = useState({
    autoLockMinutes: 5,
    theme: 'light',
    startOnBoot: false,
    minimizeToTray: true,
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [preFillKey, setPreFillKey] = useState(null);
  const [theme, setTheme] = useState('light');
  const rippleRef = useRef(null);
  const appRef = useRef(null);
  const autoLockTimerRef = useRef(null);

  // ─── Check vault existence on mount ───
  useEffect(() => {
    (async () => {
      try {
        const exists = await checkVaultExists();
        setCurrentScreen(exists ? SCREENS.UNLOCK : SCREENS.ONBOARDING);
      } catch {
        setCurrentScreen(SCREENS.ONBOARDING);
      }
    })();
  }, []);

  // ─── Load settings on mount ───
  useEffect(() => {
    (async () => {
      try {
        const s = await getSettings();
        if (s) setSettings(s);
      } catch {
        // use defaults
      }
    })();
  }, []);

  // ─── Apply theme from settings ───
  useEffect(() => {
    const resolved = settings.theme === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : settings.theme;
    setTheme(resolved);
    document.documentElement.setAttribute('data-theme', resolved);
  }, [settings.theme]);

  // ─── Persist settings whenever they change ───
  useEffect(() => {
    updateSettingsBackend(settings).catch(() => {});
  }, [settings]);

  // ─── Auto-lock timer ───
  useEffect(() => {
    if (currentScreen !== SCREENS.MAIN || !settings.autoLockMinutes) {
      if (autoLockTimerRef.current) {
        clearTimeout(autoLockTimerRef.current);
        autoLockTimerRef.current = null;
      }
      return;
    }

    const resetTimer = () => {
      if (autoLockTimerRef.current) clearTimeout(autoLockTimerRef.current);
      autoLockTimerRef.current = setTimeout(async () => {
        await lockVault().catch(() => {});
        setKeys([]);
        setSelectedKey(null);
        setCurrentScreen(SCREENS.UNLOCK);
      }, settings.autoLockMinutes * 60 * 1000);
    };

    const events = ['mousedown', 'keydown', 'mousemove', 'scroll', 'touchstart'];
    events.forEach(ev => document.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      events.forEach(ev => document.removeEventListener(ev, resetTimer));
      if (autoLockTimerRef.current) clearTimeout(autoLockTimerRef.current);
    };
  }, [currentScreen, settings.autoLockMinutes]);

  // ─── Escape key to close overlays ───
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ─── Theme toggle with ripple animation ───
  const handleToggleTheme = useCallback((e) => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const ripple = rippleRef.current;
    const app = appRef.current;
    if (!ripple || !app) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const appRect = app.getBoundingClientRect();
    ripple.style.setProperty('--rx', (rect.left - appRect.left + 16) + 'px');
    ripple.style.setProperty('--ry', (rect.top - appRect.top + 16) + 'px');
    ripple.style.background = isDark ? '#f5f5f7' : '#1c1c1e';
    ripple.classList.remove('active');
    void ripple.offsetWidth;
    ripple.classList.add('active');

    setTimeout(() => {
      const newTheme = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', newTheme);
      setTheme(newTheme);
      setSettings(prev => ({ ...prev, theme: newTheme }));
      ripple.classList.remove('active');
    }, 600);
  }, []);

  // ─── Unlock: load keys from backend ───
  const handleUnlock = useCallback(async (password) => {
    try {
      const loadedKeys = await getAllKeys();
      setKeys(loadedKeys || []);
    } catch {
      setKeys([]);
    }
    setCurrentScreen(SCREENS.MAIN);
  }, []);

  const handleCreatePassword = useCallback(() => {
    setCurrentScreen(SCREENS.UNLOCK);
  }, []);

  const handleSelectKey = useCallback((keyItem) => {
    setSelectedKey(keyItem);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedKey(null);
  }, []);

  // ─── Save key: call backend, then reload keys ───
  const handleSaveKey = useCallback(async (keyData) => {
    try {
      await saveKeyBackend(keyData);
      const updated = await getAllKeys();
      setKeys(updated || []);
    } catch (err) {
      console.error('Failed to save key:', err);
    }
  }, []);

  // ─── Delete key: call backend, then reload keys ───
  const handleDeleteKey = useCallback(async (id) => {
    try {
      await deleteKeyBackend(String(id));
      const updated = await getAllKeys();
      setKeys(updated || []);
      setSelectedKey(null);
    } catch (err) {
      console.error('Failed to delete key:', err);
    }
  }, []);

  // ─── Update key fields (project, env, etc.) ───
  const handleUpdateKey = useCallback(async (id, updates) => {
    try {
      await updateKeyBackend(String(id), updates);
      const updated = await getAllKeys();
      setKeys(updated || []);
      setSelectedKey(prev => {
        if (prev && String(prev.id) === String(id)) {
          return { ...prev, ...updates };
        }
        return prev;
      });
    } catch (err) {
      console.error('Failed to update key:', err);
    }
  }, []);

  // ─── Copy key ───
  const handleCopyKey = useCallback((keyValue) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(keyValue).catch(() => {});
    }
  }, []);

  // ─── Change master password ───
  const handleChangePassword = useCallback(async (oldPwd, newPwd) => {
    await changePasswordBackend(oldPwd, newPwd);
  }, []);

  // ─── Reset vault (delete all data) ───
  const handleResetVault = useCallback(async () => {
    await resetVaultBackend();
    setKeys([]);
    setSelectedKey(null);
    setCurrentScreen(SCREENS.ONBOARDING);
  }, []);

  // ─── Settings change: update local state (persistence handled by useEffect) ───
  const handleSettingsChange = useCallback((newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const handleNavigateToSettings = useCallback(() => {
    setCurrentScreen(SCREENS.SETTINGS);
  }, []);

  const handleNavigateToMain = useCallback(() => {
    setCurrentScreen(SCREENS.MAIN);
  }, []);

  // ─── Manual lock ───
  const handleLock = useCallback(async () => {
    await lockVault().catch(() => {});
    setKeys([]);
    setSelectedKey(null);
    setCurrentScreen(SCREENS.UNLOCK);
  }, []);

  const renderScreen = () => {
    switch (currentScreen) {
      case SCREENS.ONBOARDING:
        return (
          <div className="screen active">
            <Onboarding onContinue={() => setCurrentScreen(SCREENS.CREATE_PASSWORD)} />
          </div>
        );
      case SCREENS.CREATE_PASSWORD:
        return (
          <div className="screen active">
            <CreatePassword onSuccess={handleCreatePassword} />
          </div>
        );
      case SCREENS.UNLOCK:
        return (
          <div className="screen active">
            <Unlock onUnlock={handleUnlock} />
          </div>
        );
      case SCREENS.MAIN:
        return (
          <div className="screen active">
            <MainLayout
              keys={keys}
              selectedKey={selectedKey}
              onSelectKey={handleSelectKey}
              onCloseDetail={handleCloseDetail}
              onSaveKey={handleSaveKey}
              onDeleteKey={handleDeleteKey}
              onUpdateKey={handleUpdateKey}
              onCopyKey={handleCopyKey}
              onOpenSearch={() => setSearchOpen(true)}
              onOpenModal={() => { setPreFillKey(null); setModalOpen(true); }}
              onOpenSettings={handleNavigateToSettings}
              onToggleTheme={handleToggleTheme}
              onLock={handleLock}
            />
            <SearchOverlay
              isOpen={searchOpen}
              keys={keys}
              onClose={() => setSearchOpen(false)}
              onSelect={(k) => {
                setSearchOpen(false);
                handleSelectKey(k);
              }}
              onCopyKey={handleCopyKey}
              onSelectProvider={(providerName) => {
                setSearchOpen(false);
                setPreFillKey({ provider: providerName });
                setModalOpen(true);
              }}
            />
            <QuickAddModal
              isOpen={modalOpen}
              onClose={() => { setModalOpen(false); setPreFillKey(null); }}
              onSave={handleSaveKey}
              preFillKey={preFillKey}
              existingKeys={keys}
            />
          </div>
        );
      case SCREENS.SETTINGS:
        return (
          <div className="screen active">
            <Settings
              settings={settings}
              onSettingsChange={handleSettingsChange}
              onBack={handleNavigateToMain}
              onToggleTheme={handleToggleTheme}
              onLock={handleLock}
              onChangePassword={handleChangePassword}
              onResetVault={handleResetVault}
            />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme: handleToggleTheme }}>
      <div className="theme-ripple" ref={rippleRef} />
      <div className="app-window" ref={appRef}>
        <Titlebar minimizeToTray={settings.minimizeToTray} />
        {renderScreen()}
      </div>
    </ThemeContext.Provider>
  );
}
