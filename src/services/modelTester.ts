import axios from 'axios';
import { ModelConfig } from '../types';

class ModelTester {
  static async testConnection(config: ModelConfig): Promise<{ success: boolean; message: string }> {
    try {
      switch (config.provider) {
        case 'ollama':
          return await this.testOllamaConnection(config);
        case 'openai':
          return await this.testOpenAIConnection(config);
        default:
          return { success: false, message: '不支持的模型提供商' };
      }
    } catch (error) {
      return { 
        success: false, 
        message: `连接测试失败: ${(error as Error).message}` 
      };
    }
  }

  private static async testOllamaConnection(config: ModelConfig): Promise<{ success: boolean; message: string }> {
    try {
      // 测试基础连接
      const response = await axios.get(`${config.baseUrl}/api/tags`, {
        timeout: 5000
      });
      
      if (response.status === 200) {
        // 检查指定模型是否存在
        const models = response.data.models || [];
        const modelExists = models.some((m: any) => m.name === config.model);
        
        if (modelExists) {
          // 测试简单推理
          const testResponse = await axios.post(
            `${config.baseUrl}/api/generate`,
            {
              model: config.model,
              prompt: 'Hello, just respond with "OK" to confirm the model is working.',
              stream: false
            },
            {
              timeout: 10000
            }
          );
          
          if (testResponse.status === 200 && testResponse.data.response) {
            return { 
              success: true, 
              message: `✅ Ollama连接成功！模型 ${config.model} 可用` 
            };
          }
        }
        
        return { 
          success: true, 
          message: `✅ Ollama连接成功，但模型 ${config.model} 可能需要下载` 
        };
      }
      
      return { success: false, message: 'Ollama API响应异常' };
    } catch (error: any) {
      if (error.code === 'ECONNREFUSED') {
        return { success: false, message: '无法连接到Ollama服务，请确保服务已启动' };
      }
      if (error.code === 'ECONNABORTED') {
        return { success: false, message: '连接超时，请检查网络和Ollama服务状态' };
      }
      return { success: false, message: `Ollama连接失败: ${error.message}` };
    }
  }

  private static async testOpenAIConnection(config: ModelConfig): Promise<{ success: boolean; message: string }> {
    try {
      if (!config.apiKey) {
        return { success: false, message: 'OpenAI API密钥未配置' };
      }

      const response = await axios.post(
        `${config.baseUrl}/v1/chat/completions`,
        {
          model: config.model,
          messages: [{ role: 'user', content: 'Just respond with "OK"' }],
          max_tokens: 10
        },
        {
          headers: {
            'Authorization': `Bearer ${config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );

      if (response.status === 200 && response.data.choices?.[0]?.message?.content) {
        return { 
          success: true, 
          message: `✅ OpenAI连接成功！模型 ${config.model} 可用` 
        };
      }

      return { success: false, message: 'OpenAI API响应格式异常' };
    } catch (error: any) {
      if (error.response?.status === 401) {
        return { success: false, message: 'API密钥无效或权限不足' };
      }
      if (error.response?.status === 404) {
        return { success: false, message: `模型 ${config.model} 不存在` };
      }
      if (error.code === 'ECONNABORTED') {
        return { success: false, message: 'OpenAI API连接超时' };
      }
      return { success: false, message: `OpenAI连接失败: ${error.message}` };
    }
  }

  static async getAvailableModels(config: ModelConfig): Promise<string[]> {
    try {
      if (config.provider === 'ollama') {
        const response = await axios.get(`${config.baseUrl}/api/tags`);
        return response.data.models?.map((m: any) => m.name) || [];
      }
      return [];
    } catch (error) {
      console.error('获取可用模型列表失败:', error);
      return [];
    }
  }
}

export default ModelTester;