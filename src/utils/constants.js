export const PROVIDER_COLORS = {
  'OpenAI': '#10a37f',
  'Anthropic': '#d97706',
  'DeepSeek': '#4d6bfe',
  'Google AI': '#4285f4',
  'xAI': '#000000',
  '通义千问': '#ff6a00',
  'Kimi': '#0ea5e9',
  'MiniMax': '#7c3aed',
  '硅基流动': '#ec4899',
  '智谱 AI': '#4338ca',
  '火山引擎': '#f43f5e',
  '讯飞星火': '#1890ff',
  '文心一言': '#2932e1',
  '自定义': '#86868b',
};

export const PROVIDER_DATA = [
  // ── 国际 ──
  {
    id: 'openai', name: 'OpenAI', color: '#10a37f',
    apiUrl: 'https://platform.openai.com/api-keys',
    keyPrefix: 'sk-', icon: '/icons/openai.svg',
  },
  {
    id: 'anthropic', name: 'Anthropic', color: '#d97706',
    apiUrl: 'https://console.anthropic.com/settings/keys',
    keyPrefix: 'sk-ant-', icon: '/icons/anthropic.svg',
  },
  {
    id: 'google', name: 'Google AI', color: '#4285f4',
    apiUrl: 'https://aistudio.google.com/apikey',
    keyPrefix: '', icon: '/icons/google.svg',
  },
  {
    id: 'xai', name: 'xAI', color: '#000000',
    apiUrl: 'https://console.x.ai/',
    keyPrefix: 'xai-', icon: '/icons/xai.svg',
  },
  // ── 国内 ──
  {
    id: 'deepseek', name: 'DeepSeek', color: '#4d6bfe',
    apiUrl: 'https://platform.deepseek.com/api_keys',
    keyPrefix: 'sk-', icon: '/icons/deepseek.svg',
  },
  {
    id: 'dashscope', name: '通义千问', color: '#ff6a00',
    apiUrl: 'https://dashscope.console.aliyun.com/apiKey',
    keyPrefix: 'sk-', icon: '/icons/dashscope.svg',
  },
  {
    id: 'volcengine', name: '火山引擎', color: '#f43f5e',
    apiUrl: 'https://console.volcengine.com/ark',
    keyPrefix: '', icon: '/icons/volcengine.png',
  },
  {
    id: 'zhipu', name: '智谱 AI', color: '#4338ca',
    apiUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
    keyPrefix: '', icon: '/icons/zhipu.png',
  },
  {
    id: 'moonshot', name: 'Kimi', color: '#0ea5e9',
    apiUrl: 'https://platform.moonshot.cn/console/api-keys',
    keyPrefix: 'sk-', icon: '/icons/moonshot.ico',
  },
  {
    id: 'minimax', name: 'MiniMax', color: '#7c3aed',
    apiUrl: 'https://platform.minimaxi.com/user-center/basic-information/interface-key',
    keyPrefix: '', icon: '/icons/minimax.png',
  },
  {
    id: 'siliconflow', name: '硅基流动', color: '#ec4899',
    apiUrl: 'https://cloud.siliconflow.cn/account/ak',
    keyPrefix: 'sk-', icon: '/icons/siliconflow.png',
  },
  {
    id: 'iflytek', name: '讯飞星火', color: '#1890ff',
    apiUrl: 'https://console.xfyun.cn/services/bm35',
    keyPrefix: '', icon: '/icons/iflytek.png',
  },
  {
    id: 'baidu', name: '文心一言', color: '#2932e1',
    apiUrl: 'https://console.bce.baidu.com/qianfan/ais/console/applicationConsole/application',
    keyPrefix: '', icon: '/icons/baidu.svg',
  },
  // ── 自定义 ──
  {
    id: 'custom', name: '自定义', color: '#86868b',
    apiUrl: '', keyPrefix: '', icon: '/icons/custom.svg',
  },
];

export const TAG_OPTIONS = ['开发', '生产', '测试', '个人'];

export const AUTO_LOCK_OPTIONS = [
  { value: 1, label: '1 分钟' },
  { value: 3, label: '3 分钟' },
  { value: 5, label: '5 分钟' },
  { value: 10, label: '10 分钟' },
  { value: 15, label: '15 分钟' },
  { value: 30, label: '30 分钟' },
  { value: 0, label: '永不' },
];

// Mask a key for display
export function maskKey(key) {
  if (!key || key.length < 12) return '\u2022\u2022\u2022\u2022\u2022\u2022';
  return key.substring(0, 6) + '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022' + key.slice(-4);
}

// Format a timestamp (ms) or date string to YYYY-MM-DD
export function formatDate(ts) {
  if (!ts && ts !== 0) return '';
  const d = typeof ts === 'number' ? new Date(ts) : new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  return d.toISOString().slice(0, 10);
}
