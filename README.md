# KeyVault 🔐

> 一款隐私优先的本地化 API Key 管家 · Apple 设计语言 · Windows 平台

[![Version](https://img.shields.io/badge/version-0.1.0-0071e3.svg)]()
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0071e3.svg)]()
[![License](https://img.shields.io/badge/license-MIT-34c759.svg)]()
[![Made with Tauri](https://img.shields.io/badge/built%20with-Tauri%20v2-FF6A00.svg)]()
[![React](https://img.shields.io/badge/React-19.1-61DAFB.svg)]()
[![Rust](https://img.shields.io/badge/Rust-1.96+-000000.svg)]()

---

## ✨ 简介

**KeyVault** 是为开发者打造的本地化 API Key 管理桌面工具，专为日常需要管理 3-10+ 个 AI/LLM、云服务、支付平台 API Key 的独立开发者设计。

> 🔒 **零网络请求** · 全部数据 AES-256 加密仅存本地 · 永不触碰云端

告别 Key 散落在 `.env` 文件、备忘录、聊天记录的混乱状态；告别明文存储的安全隐患；告别错过「一次性可见」Key 的焦虑。

---

## 🎯 核心特性

### 🔐 本地加密保险库
- **AES-256-GCM** 加密存储所有 Key，密钥由主密码经 **Argon2id** 派生
- 主密码本地验证，遗忘不可恢复（加密不可逆）
- 可配置自动锁定（1/3/5/10/15/30 分钟 / 永不）

### 🎯 智能捕获
- 后台监听剪贴板，检测到 `sk-` 格式 Key 自动弹出通知
- 一键保存到保险库，防止错过「一次性可见」Key
- 10 秒无操作自动消失，可识别规则可扩展

### ⚡ 快速查找
- 全局快捷键 `Ctrl+Shift+K` 唤起搜索浮窗（可自定义）
- 模糊匹配 Key 名称、服务标签、项目标签
- 回车即复制，剪贴板可设置自动清除（10/30/60/120 秒）

### 🗂 分类管理
- **服务** × **项目** × **环境** 三维分类
- 一键展开分组、拖拽排序、自定义分组
- 标签超过 5 个时自动转为下拉选择，保持界面简洁

### 🎨 优雅交互
- Apple HIG 设计语言，毛玻璃 / 弹性动画 / 暗色模式
- 主题切换带「波纹扩散」过渡效果
- 列表删除采用左滑退出动画，反馈细腻

### 🔒 隐私承诺
- 应用不发起任何网络请求
- 关闭时清除内存中的 Key 明文
- 复制后自动清除剪贴板（可选）
- 最小化到系统托盘，关闭窗口不退出

---

## 🛠 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 桌面框架 | Tauri | v2 |
| 后端语言 | Rust | 1.96+ |
| 前端框架 | React | 19.1 |
| 构建工具 | Vite | 6.3 |
| 加密算法 | AES-256-GCM + Argon2id | — |
| 设计风格 | Apple Human Interface Guidelines | — |

---

## 📋 环境要求

- **操作系统**：Windows 10 (1809+) / Windows 11
- **Node.js**：≥ 18
- **Rust**：≥ 1.96
- **Microsoft C++ Build Tools**：VS Build Tools 2022
- **WebView2 Runtime**：Windows 11 自带，Win10 需手动安装

---

## 🚀 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/{owner}/keyvault.git
cd keyvault
```

### 2. 安装依赖

```bash
npm install
```

### 3. 开发模式

```bash
npm run tauri:dev
```

> 首次运行会下载 Rust 依赖并编译，可能需要 5-10 分钟。

### 4. 构建发布版

```bash
npm run tauri:build
```

构建产物输出至 `release/` 目录，包含可执行文件与 NSIS 安装包。

---

## 🎬 首次使用

1. **引导页**：3 步快速了解产品（安全存储 / 智能捕获 / 快速查找）
2. **设置主密码**：≥ 8 位，建议字母 + 数字 + 特殊字符组合
3. **解锁进入主界面**：空状态引导你添加第一个 Key
4. **试试点亮功能**：
   - 复制一个 `sk-xxx...` 格式的 Key → 自动弹出保存通知
   - 按 `Ctrl+Shift+K` → 全局搜索浮窗
   - 点击左侧「设置」→ 调整主题 / 快捷键 / 自动锁定时间

---

## ⌨️ 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+Shift+K` | 唤起全局搜索浮窗 |
| `↑ / ↓` | 搜索结果上下选择 |
| `Enter` | 复制当前选中 Key |
| `Esc` | 关闭搜索浮窗 / 弹窗 |
| `Ctrl+Z` / `Ctrl+Y` | 撤销 / 重做（部分操作） |

---

## 📦 项目结构

```
keyvault/
├── src/                      # 前端（React）
│   ├── components/           # 组件（侧边栏 / 详情面板 / 弹窗等）
│   ├── contexts/             # React Context（主题等）
│   ├── utils/                # 工具函数（Tauri 桥接 / 常量）
│   ├── App.jsx               # 应用根组件
│   ├── main.jsx              # 入口
│   └── styles.css            # 全局样式
├── src-tauri/                # 后端（Rust + Tauri）
│   ├── src/
│   │   ├── cmd/              # Tauri 命令
│   │   ├── clipboard.rs      # 剪贴板监听
│   │   ├── crypto.rs         # AES-256 加密
│   │   └── storage.rs        # 本地存储
│   ├── capabilities/         # Tauri 权限配置
│   ├── icons/                # 应用图标
│   ├── Cargo.toml
│   └── tauri.conf.json
├── public/                   # 静态资源
│   └── icons/                # 服务商图标
├── release/                  # 构建产物（git 忽略）
├── index.html                # Vite 入口
├── package.json
└── vite.config.js
```

---

## 🗺 路线图

| 版本 | 计划功能 | 状态 |
|------|---------|------|
| **v0.1.0** | MVP：加密保险库 + 剪贴板捕获 + 全局搜索 + 三维分类 | ✅ 当前 |
| v0.2.0 | .env / JSON / CSV 导入导出 | 📋 计划 |
| v0.3.0 | Key 健康看板（状态灯 + 过期提醒） | 📋 计划 |
| v0.4.0 | 环境隔离配置集（一键切换开发/测试/生产） | 📋 计划 |
| v1.0.0 | IDE / 终端集成 + 轻量 API 测试 + CLI | 💭 展望 |

---

## 🤝 贡献指南

欢迎贡献代码、提交 Issue 或分享建议！

1. Fork 本仓库
2. 创建特性分支：`git checkout -b feature/amazing-feature`
3. 提交改动：`git commit -m 'feat: add amazing feature'`
4. 推送分支：`git push origin feature/amazing-feature`
5. 提交 Pull Request

> 提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范。

---

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源。

---

## 🙏 致谢

- 灵感来源：[1Password](https://1password.com/)（保险库交互）· [Raycast](https://www.raycast.com/)（搜索优先 UI）· [Postman](https://www.postman.com/)（环境管理）
- 设计参考：[Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)
- 技术支持：[Tauri](https://tauri.app/) · [React](https://react.dev/) · [Rust](https://www.rust-lang.org/)

---

## 📮 反馈

遇到问题或有想法？欢迎：

- 提交 [Issue](https://github.com/{owner}/keyvault/issues)
- 发起 [Discussion](https://github.com/{owner}/keyvault/discussions)
- 邮件联系：<your-email@example.com>

---

<p align="center">
  <sub>用 ❤️ 打造 · 隐私至上 · Made for Developers</sub>
</p>

<p align="center">
  <sub>© 2026 KeyVault · v0.1.0</sub>
</p>
