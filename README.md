# KeyVault 🔐

> 本地化 API Key 管理工具 · Windows 平台

[![Version](https://img.shields.io/badge/version-0.1.0-0071e3.svg)]()
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0071e3.svg)]()
[![License](https://img.shields.io/badge/license-MIT-34c759.svg)]()
[![Made with Tauri](https://img.shields.io/badge/built%20with-Tauri%20v2-FF6A00.svg)]()
[![React](https://img.shields.io/badge/React-19.1-61DAFB.svg)]()
[![Rust](https://img.shields.io/badge/Rust-1.96+-000000.svg)]()

---

## ✨ 简介

**KeyVault** 是一款本地化的 API Key 管理桌面工具，专为开发者设计。

**隐私承诺**：所有数据仅存储在本地，不发起任何网络请求。

---

## 🎯 已实现功能

### 🔐 保险库管理
- 设置主密码保护所有密钥
- 支持修改主密码
- 密码重置功能

### ⏱️ 自动锁定
- 可配置自动锁定时间（1/3/5/10/15/30 分钟 / 永不）
- 空闲时自动锁定保险库
- 支持手动锁定

### 🗂️ 密钥管理
- 添加、编辑、删除密钥
- 按服务、项目、环境分类管理
- 密钥列表展示与详情查看
- 一键复制密钥到剪贴板

### 🎨 界面主题
- 浅色模式 / 深色模式
- 跟随系统主题
- 主题切换带波纹过渡动画

### ⚙️ 系统设置
- 开机自启（可选）
- 关闭窗口最小化到托盘（可选）
- 版本检查与更新提示
- 应用数据重置

### 🔍 搜索功能
- 搜索浮层支持模糊匹配
- 搜索结果支持选择和复制

---

## 🛠 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 桌面框架 | Tauri | v2 |
| 后端语言 | Rust | 1.96+ |
| 前端框架 | React | 19.1 |
| 构建工具 | Vite | 6.3 |

---

## 📋 环境要求

- **操作系统**：Windows 10 (1809+) / Windows 11
- **Node.js**：≥ 18
- **Rust**：≥ 1.96

---

## 🚀 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/GZK1230/keyvault.git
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

### 4. 构建发布版

```bash
npm run tauri:build
```

---

## 📦 项目结构

```
keyvault/
├── src/                      # 前端（React）
│   ├── components/           # UI 组件
│   ├── contexts/             # React Context
│   ├── utils/                # 工具函数
│   └── App.jsx               # 应用根组件
├── src-tauri/                # 后端（Rust + Tauri）
│   ├── src/                  # Rust 源码
│   ├── capabilities/         # Tauri 权限配置
│   └── tauri.conf.json       # Tauri 配置
├── public/                   # 静态资源
└── README.md                 # 项目说明
```

---

## 🗺️ 功能待开发

以下功能模块可自行添加实现：

```markdown
## 🚧 功能待开发

### [ ] 智能剪贴板捕获
- 后台监听剪贴板
- 检测 API Key 格式（如 sk-）
- 自动弹出保存提示

### [ ] 全局快捷键
- Ctrl+Shift+K 唤起搜索浮窗
- 支持自定义快捷键配置

### [ ] 剪贴板自动清除
- 复制密钥后自动清除剪贴板
- 可配置清除延迟时间

### [ ] 密钥导出导入
- 支持导出为 JSON/CSV
- 支持从 .env 文件导入

### [ ] 密钥状态管理
- 密钥过期提醒
- 密钥使用频率统计

### [ ] 多环境配置
- 开发/测试/生产环境隔离
- 一键切换环境配置

### [ ] 团队共享
- 密钥共享链接生成
- 共享有效期管理
```

---

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源。

---

<p align="center">
  <sub>© 2026 KeyVault · v0.1.0</sub>
</p>
