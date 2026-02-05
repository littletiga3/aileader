# AI任务处理助手

基于流程文档构建的AI任务自动化处理应用，支持任务拆分、执行、整合和导出的完整流程。

## 功能特性

### 🎯 核心功能
- **智能任务拆分**：将复杂任务自动拆分为可执行的子任务
- **流式执行**：支持子任务顺序执行，实时显示执行进度
- **结果整合**：自动整合所有子任务结果生成完整报告
- **灵活导出**：支持Markdown、纯文本等多种格式导出

### 🚀 交互特色
- **对话式输入**：支持自然语言任务描述
- **流式输出**：实时显示AI生成过程
- **中途终止**：可随时停止执行过程
- **修改反馈**：支持对任务拆分方案进行调整

### 🔧 技术架构
- **模型适配层**：统一适配多种AI模型（Ollama、OpenAI等）
- **对话管理**：完整的对话历史记录和管理
- **状态持久化**：本地存储对话历史和执行结果

## 快速开始

### 环境要求
- Node.js 16+
- npm 或 yarn

### 安装依赖
```bash
npm install
```

### 启动开发服务器
```bash
npm run dev
```

访问 `http://localhost:5173` 开始使用。

### 构建生产版本
```bash
npm run build
```

## 使用指南

### 1. 任务输入
在输入框中描述您需要处理的任务，支持自然语言表达。

### 2. 任务拆分
系统会自动生成任务拆分方案，您可以：
- 点击"确认执行"接受拆分方案
- 点击"拒绝修改"并提供反馈意见重新拆分

### 3. 子任务执行
系统按顺序执行每个子任务：
- 实时显示执行进度和结果
- 支持中途终止执行
- 可单独停止当前任务执行

### 4. 结果整合
执行完成后可选择：
- 自动整合所有结果
- 按指定细节要求整合

### 5. 导出结果
支持多种导出方式：
- 单个任务结果导出
- 完整报告导出
- 打包导出（ZIP格式）

## 配置说明

### 模型配置
在 `src/services/modelAdapter.ts` 中配置AI模型：

```typescript
const defaultConfig: ModelConfig = {
  provider: 'ollama',     // 支持 'ollama' | 'openai' | 'custom'
  baseUrl: 'http://localhost:11434',
  model: 'llama2'
};
```

### Ollama本地部署
1. 安装Ollama：https://ollama.ai
2. 拉取模型：`ollama pull llama2`
3. 启动服务：`ollama serve`

## 项目结构

```
src/
├── components/           # React组件
│   ├── UserInput.tsx     # 用户输入组件
│   ├── TaskSplitter.tsx  # 任务拆分组件
│   ├── SubTaskExecutor.tsx # 子任务执行组件
│   ├── ResultIntegrator.tsx # 结果整合组件
│   └── ExportComponent.tsx  # 导出组件
├── services/             # 业务服务
│   ├── modelAdapter.ts   # 模型适配器
│   ├── conversationManager.ts # 对话管理器
│   └── exportManager.ts  # 导出管理器
├── types/                # 类型定义
│   └── index.ts
├── App.tsx              # 主应用组件
└── main.tsx             # 应用入口
```

## 开发说明

### 技术栈
- React 18 + TypeScript
- Vite 构建工具
- CSS Modules 样式管理

### 代码规范
- 使用TypeScript严格模式
- 组件采用函数式编程
- 状态管理使用React Hooks

## 贡献指南

欢迎提交Issue和Pull Request！

## 许可证

MIT License