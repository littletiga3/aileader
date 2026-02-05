import React, { useState, useEffect } from 'react';
import ModelTester from '../services/modelTester';
import { ModelConfig } from '../types';

interface ModelConfigManagerProps {
  onConfigChange: (config: ModelConfig) => void;
  currentConfig: ModelConfig;
}

const ModelConfigManager: React.FC<ModelConfigManagerProps> = ({ 
  onConfigChange,
  currentConfig
}) => {
  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState<ModelConfig>(currentConfig);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);

  // 预设模型配置
  const presetConfigs: Record<string, Partial<ModelConfig>> = {
    'qwen3-8b-local': {
      provider: 'ollama',
      baseUrl: 'http://localhost:11434',
      model: 'qwen3:8b'
    },
    'llama2-local': {
      provider: 'ollama',
      baseUrl: 'http://localhost:11434',
      model: 'llama2'
    },
    'mistral-local': {
      provider: 'ollama',
      baseUrl: 'http://localhost:11434',
      model: 'mistral'
    },
    'openai-gpt': {
      provider: 'openai',
      baseUrl: 'https://api.openai.com',
      model: 'gpt-3.5-turbo'
    }
  };

  const handlePresetSelect = (presetKey: string) => {
    const preset = presetConfigs[presetKey];
    if (preset) {
      const newConfig = { ...config, ...preset };
      setConfig(newConfig);
      // 自动测试预设配置
      testConfiguration(newConfig);
    }
  };

  const handleConfigChange = (field: keyof ModelConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setTestResult(null); // 清除之前的测试结果
  };

  const handleSave = () => {
    onConfigChange(config);
    setShowConfig(false);
  };

  const testConfiguration = async (testConfig: ModelConfig = config) => {
    setIsTesting(true);
    setTestResult(null);
    
    try {
      const result = await ModelTester.testConnection(testConfig);
      setTestResult(result);
    } catch (error) {
      setTestResult({ 
        success: false, 
        message: `测试过程中发生错误: ${(error as Error).message}` 
      });
    } finally {
      setIsTesting(false);
    }
  };

  const loadAvailableModels = async () => {
    if (config.provider === 'ollama') {
      try {
        const models = await ModelTester.getAvailableModels(config);
        setAvailableModels(models);
      } catch (error) {
        console.error('加载模型列表失败:', error);
        setAvailableModels([]);
      }
    } else {
      setAvailableModels([]);
    }
  };

  // 当提供商改变时，加载可用模型
  useEffect(() => {
    loadAvailableModels();
  }, [config.provider, config.baseUrl]);

  return (
    <div className="model-config-manager">
      <button 
        onClick={() => setShowConfig(!showConfig)}
        className="config-toggle-btn"
      >
        ⚙️ 模型配置
      </button>

      {showConfig && (
        <div className="config-panel">
          <h3>🤖 AI模型配置</h3>
          
          <div className="preset-section">
            <h4>🚀 快速预设</h4>
            <div className="preset-buttons">
              {Object.entries(presetConfigs).map(([key, preset]) => (
                <button
                  key={key}
                  onClick={() => handlePresetSelect(key)}
                  className={`preset-btn ${
                    config.provider === preset.provider && 
                    config.model === preset.model ? 'active' : ''
                  }`}
                >
                  {key.replace('-local', '').replace('-gpt', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="manual-config">
            <h4>🔧 手动配置</h4>
            <div className="config-fields">
              <div className="config-field">
                <label>📦 提供商:</label>
                <select
                  value={config.provider}
                  onChange={(e) => handleConfigChange('provider', e.target.value)}
                >
                  <option value="ollama">Ollama (本地)</option>
                  <option value="openai">OpenAI (云端)</option>
                  <option value="custom">自定义</option>
                </select>
              </div>

              <div className="config-field">
                <label>🌐 基础URL:</label>
                <input
                  type="text"
                  value={config.baseUrl}
                  onChange={(e) => handleConfigChange('baseUrl', e.target.value)}
                  placeholder={
                    config.provider === 'ollama' ? 'http://localhost:11434' :
                    config.provider === 'openai' ? 'https://api.openai.com' :
                    '请输入API地址'
                  }
                />
              </div>

              <div className="config-field">
                <label>🧠 模型名称:</label>
                {availableModels.length > 0 && config.provider === 'ollama' ? (
                  <select
                    value={config.model}
                    onChange={(e) => handleConfigChange('model', e.target.value)}
                  >
                    {availableModels.map(model => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={config.model}
                    onChange={(e) => handleConfigChange('model', e.target.value)}
                    placeholder={
                      config.provider === 'ollama' ? 'qwen3:8b' :
                      config.provider === 'openai' ? 'gpt-3.5-turbo' :
                      '请输入模型名称'
                    }
                  />
                )}
              </div>

              {(config.provider === 'openai' || config.provider === 'custom') && (
                <div className="config-field">
                  <label>🔑 API密钥:</label>
                  <input
                    type="password"
                    value={config.apiKey || ''}
                    onChange={(e) => handleConfigChange('apiKey', e.target.value)}
                    placeholder="sk-..."
                  />
                </div>
              )}
            </div>
          </div>

          <div className="config-actions">
            <button 
              onClick={() => testConfiguration()}
              disabled={isTesting}
              className="test-btn"
            >
              {isTesting ? '🧪 测试中...' : '🧪 测试连接'}
            </button>
            <button onClick={handleSave} className="save-btn">
              💾 保存配置
            </button>
            <button onClick={() => setShowConfig(false)} className="cancel-btn">
              ❌ 取消
            </button>
          </div>

          {testResult && (
            <div className={`test-result ${testResult.success ? 'success' : 'error'}`}>
              {testResult.message}
            </div>
          )}

          <div className="current-config">
            <h4>📋 当前配置</h4>
            <pre>{JSON.stringify({
              provider: config.provider,
              baseUrl: config.baseUrl,
              model: config.model,
              hasApiKey: !!config.apiKey
            }, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelConfigManager;