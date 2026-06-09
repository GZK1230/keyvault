// Tauri API adapter — uses @tauri-apps/api npm package (official v2)
import { invoke as tauriInvoke, isTauri as checkIsTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen as tauriListen } from '@tauri-apps/api/event';

const isTauri = checkIsTauri();

async function invoke(cmd, args = {}) {
  if (isTauri) {
    return tauriInvoke(cmd, args);
  }
  throw new Error(`Tauri not available, command: ${cmd}`);
}

// ========== Helpers ==========
export function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function timestampToDate(ts) {
  if (!ts && ts !== 0) return '';
  const d = new Date(typeof ts === 'number' ? ts : Number(ts));
  return d.toISOString().slice(0, 10);
}

// ========== Vault Lifecycle ==========
export async function createVault(password) {
  if (isTauri) return invoke('create_vault', { password });
  mockState.vaultExists = true;
  mockState.password = password;
  mockState.keys = [];
  return true;
}

export async function unlockVault(password) {
  if (isTauri) return invoke('unlock_vault', { password });
  if (mockState.password !== password) throw new Error('Wrong password');
  mockState.unlocked = true;
  return mockState.keys;
}

export async function lockVault() {
  if (isTauri) return invoke('lock_vault');
  mockState.unlocked = false;
  return true;
}

export async function checkVaultExists() {
  if (isTauri) return invoke('check_vault_exists');
  return mockState.vaultExists;
}

// ========== Key CRUD ==========
export async function saveKey(keyData) {
  if (isTauri) return invoke('save_key', { keyData });
  const newKey = { ...keyData, id: keyData.id || generateId() };
  mockState.keys.push(newKey);
  return newKey;
}

export async function deleteKey(id) {
  if (isTauri) return invoke('delete_key', { id: String(id) });
  mockState.keys = mockState.keys.filter(k => String(k.id) !== String(id));
  return true;
}

export async function updateKey(id, updates) {
  if (isTauri) return invoke('update_key', { id: String(id), updates });
  const idx = mockState.keys.findIndex(k => String(k.id) === String(id));
  if (idx >= 0) mockState.keys[idx] = { ...mockState.keys[idx], ...updates };
  return true;
}

export async function getAllKeys() {
  if (isTauri) return invoke('get_all_keys');
  return [...mockState.keys];
}

// ========== Clipboard ==========
export async function checkClipboardOnce() {
  if (isTauri) return invoke('check_clipboard_once');
  return '';
}

export async function startClipboardMonitor() {
  if (isTauri) return invoke('start_clipboard_monitor');
  return true;
}

export async function stopClipboardMonitor() {
  if (isTauri) return invoke('stop_clipboard_monitor');
  return true;
}

// ========== Settings ==========
export async function getSettings() {
  if (isTauri) return invoke('get_settings');
  return { ...mockState.settings };
}

export async function updateSettings(settings) {
  if (isTauri) return invoke('update_settings', { settings });
  mockState.settings = { ...mockState.settings, ...settings };
  return true;
}

// ========== Window Controls ==========
// Uses official @tauri-apps/api/window getCurrentWindow()

export async function minimizeWindow() {
  if (isTauri) {
    try { return await getCurrentWindow().minimize(); } catch {}
  }
}

export async function closeWindow() {
  if (isTauri) {
    try { return await getCurrentWindow().close(); } catch {}
  }
}

export async function hideWindow() {
  if (isTauri) {
    try { return await getCurrentWindow().hide(); } catch {}
  }
}

export async function toggleMaximize() {
  if (isTauri) {
    try { return await getCurrentWindow().toggleMaximize(); } catch {}
  }
}

// ========== Dialog (File save/open) ==========
export async function saveFileDialog(defaultName, filters) {
  if (isTauri) {
    try {
      // Use invoke to call dialog plugin's save command
      return await tauriInvoke('plugin:dialog|save', {
        title: 'Save File',
        defaultPath: defaultName,
        filters: filters || [{ name: 'JSON', extensions: ['json'] }]
      });
    } catch { return null; }
  }
  return null;
}

// ========== Autostart ==========
export async function enableAutostart() {
  if (isTauri) {
    try { return await tauriInvoke('plugin:autostart|enable'); } catch { return false; }
  }
  return false;
}

export async function disableAutostart() {
  if (isTauri) {
    try { return await tauriInvoke('plugin:autostart|disable'); } catch { return false; }
  }
  return false;
}

export async function isAutostartEnabled() {
  if (isTauri) {
    try { return await tauriInvoke('plugin:autostart|is_enabled'); } catch { return false; }
  }
  return false;
}

// ========== Password & Reset ==========
export async function changePassword(oldPassword, newPassword) {
  if (isTauri) return invoke('change_password', { oldPassword, newPassword });
  if (mockState.password !== oldPassword) throw new Error('旧密码不正确');
  mockState.password = newPassword;
  return true;
}

export async function resetVault() {
  if (isTauri) return invoke('reset_vault');
  mockState.vaultExists = false;
  mockState.password = null;
  mockState.unlocked = false;
  mockState.keys = [];
  return true;
}

// ========== Event Listeners (Tauri events) ==========
export function onClipboardKey(callback) {
  if (isTauri) {
    const promise = tauriListen('clipboard-key', (event) => {
      callback(event.payload);
    });
    return () => {
      promise.then(unlisten => unlisten());
    };
  }
  return () => {};
}

// ========== Mock State (browser dev) ==========
const now = Date.now();
const day = 86400000;

const mockState = {
  vaultExists: false,
  password: null,
  unlocked: false,
  keys: [
    { id: '1', name: 'OpenAI 主力 Key', key: 'sk-proj-abc123DEF456ghi789JKL012mno345PQR678stu901vw', provider: 'OpenAI', project: 'GPT助手', tags: ['生产', '个人'], env: 'Production', created: now - 19 * day, expires: now + 73 * day, status: 'valid', note: '用于 GPT-4o 主力项目' },
    { id: '2', name: 'Claude 开发 Key', key: 'sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', provider: 'Anthropic', project: 'GPT助手', tags: ['开发'], env: 'Development', created: now - 7 * day, expires: null, status: 'valid', note: 'Claude 3.5 Sonnet 测试用' },
    { id: '3', name: 'DeepSeek 项目 Key', key: 'sk-abcdef0123456789abcdef0123456789', provider: 'DeepSeek', project: '内部工具', tags: ['开发', '个人'], env: 'Development', created: now - 54 * day, expires: now + 37 * day, status: 'expiring', note: '即将过期，注意续期' },
    { id: '4', name: '通义千问 DashScope', key: 'sk-dashscope1234567890abcdefghij', provider: '通义千问', project: '客户A项目', tags: ['生产', '客户A'], env: 'Production', created: now - 90 * day, expires: null, status: 'valid', note: '客户A项目专用' },
    { id: '5', name: 'Moonshot Kimi', key: 'sk-moonshot9876543210zyxwvutsrq', provider: 'Kimi', project: '', tags: ['测试'], env: 'Staging', created: now - 11 * day, expires: null, status: 'valid', note: '' },
    { id: '6', name: '硅基流动 主力', key: 'sk-siliconflow12345678abcdefghij', provider: '硅基流动', project: '内部工具', tags: ['开发', '个人'], env: 'Development', created: now - 3 * day, expires: null, status: 'valid', note: '多模型聚合测试' },
    { id: '7', name: '智谱 AI GLM-4', key: 'sk-zhipuai12345678901234567890ab', provider: '智谱 AI', project: '客户A项目', tags: ['生产'], env: 'Production', created: now - 108 * day, expires: now - 7 * day, status: 'expired', note: '已过期，需要重新生成' },
    { id: '8', name: '讯飞星火 Key', key: 'sk-iflytek1234567890abcdefghijk', provider: '讯飞星火', project: '', tags: ['测试'], env: 'Staging', created: now - 29 * day, expires: null, status: 'valid', note: '星火大模型测试' },
    { id: '9', name: '火山引擎 Key', key: 'sk-volcengine1234567890abcdefgh', provider: '火山引擎', project: '内部工具', tags: ['开发', '客户A'], env: 'Development', created: now - 6 * day, expires: null, status: 'valid', note: '豆包大模型测试' },
  ],
  settings: {
    autoLockMinutes: 5,
    clipboardMonitor: true,
    clipboardClearSeconds: 30,
    theme: 'light',
    startOnBoot: false,
    minimizeToTray: true,
  },
};

export { isTauri };
