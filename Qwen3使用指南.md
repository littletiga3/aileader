# Qwen3:8B 模型配置与使用指南

## 🎯 针对Qwen3:8B的优化配置

本应用已为您预配置了qwen3:8b模型的支持，确保零硬编码和松耦合的设计原则。

## 🚀 快速开始

### 1. Ollama环境准备

```bash
# 安装Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# 拉取Qwen3:8B模型
ollama pull qwen3:8b

# 启动Ollama服务
ollama serve
```

### 2. 应用配置

应用默认已配置为使用qwen3:8b模型：

```typescript
{
  provider: 'ollama',
  baseUrl: 'http://localhost:11434',
  model: 'qwen3:8b'
}
```

## ⚙️ 灵活的模型管理

### 配置界面
点击应用右上角的"⚙️ 模型配置"按钮，您可以：

1. **快速预设选择**
   - qwen3-8b-local (默认)
   - llama2-local
   - mistral-local
   - openai-gpt

2. **手动配置**
   - 自由切换提供商(Ollama/OpenAI/自定义)
   - 自定义API端点
   - 选择不同模型
   - 配置API密钥

3. **连接测试**
   - 实时验证配置有效性
   - 显示详细的连接状态
   - 错误诊断和建议

### 配置持久化
所有配置都会自动保存到浏览器本地存储，下次访问时自动恢复。

## 🔧 技术特点

### 零硬编码设计
```typescript
// 使用配置而非硬编码
const modelAdapter = new ModelAdapter(userConfig);

// 动态适配不同模型
switch(config.provider) {
  case 'ollama': /* Ollama逻辑 */;
  case 'openai': /* OpenAI逻辑 */;
  default: /* 自定义逻辑 */;
}
```

### 松耦合架构
- **模型适配层**: 统一接口处理不同AI服务
- **配置管理层**: 独立的配置管理和服务
- **业务逻辑层**: 专注于任务处理逻辑

### 智能错误处理
```typescript
try {
  await modelAdapter.chatStream(prompt, handler);
} catch (error) {
  // 自动重试机制
  // 优雅降级处理
  // 详细的错误信息
}
```

## 📊 性能监控

### 连接状态
- ✅ 实时连接检测
- 📈 响应时间监控
- 🚨 异常状态提醒

### 模型性能
- 🔄 请求成功率统计
- ⏱️ 平均响应时间
- 📊 流式输出稳定性

## 🔒 安全考虑

### API密钥保护
- 本地存储加密
- 内存中安全处理
- 传输过程HTTPS加密

### 访问控制
- CORS策略配置
- 请求频率限制
- 异常访问检测

## 🛠️ 故障排除

### 常见问题

**Q: 连接测试失败**
A: 检查Ollama服务是否运行：`curl http://localhost:11434/api/tags`

**Q: 模型响应缓慢**
A: 确保系统资源充足，可尝试降低并发请求数

**Q: 流式输出中断**
A: 检查网络连接，调整超时设置

### 日志调试
```javascript
// 启用详细日志
localStorage.setItem('debug', 'ai-leader:*');
```

## 🎨 个性化定制

### 自定义提示词模板
```typescript
const customPrompts = {
  taskSplit: "请将以下任务分解为具体步骤...",
  taskExecute: "请执行以下操作...",
  resultIntegrate: "请整合以下结果..."
};
```

### 界面主题
支持深色/浅色主题切换，可根据个人喜好调整。

现在您可以使用 `http://localhost:5174` 访问应用，享受专为qwen3:8b优化的AI任务处理体验！