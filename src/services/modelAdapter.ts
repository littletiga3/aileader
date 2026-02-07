import { ModelConfig } from '../types';

class ModelAdapter {
  private config: ModelConfig;

  constructor(config: ModelConfig) {
    this.config = config;
    console.log('ModelAdapter初始化', {
      provider: config.provider,
      model: config.model,
      baseUrl: config.baseUrl
    });
  }

  async chatStream(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    try {
      console.log('🚀 开始模型调用', {
        provider: this.config.provider,
        model: this.config.model,
        promptLength: prompt.length,
        timestamp: new Date().toISOString()
      });

      switch (this.config.provider) {
        case 'ollama':
          await this.ollamaStream(prompt, onChunk);
          break;
        case 'openai':
          await this.openaiStream(prompt, onChunk);
          break;
        default:
          throw new Error(`不支持的模型提供商: ${this.config.provider}`);
      }
    } catch (error) {
      console.error('❌ Model API error:', error);
      throw error;
    }
  }

  private async ollamaStream(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    console.log('📡 调用Ollama API', {
      baseUrl: this.config.baseUrl,
      model: this.config.model
    });

    // 超时管控
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Model API timeout after 15 seconds')), 15000);
    });

    const fetchPromise = fetch(`${this.config.baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: this.config.model,
        prompt: prompt,
        stream: true
      })
    });

    const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Ollama API 错误响应:', {
        status: response.status,
        statusText: response.statusText,
        errorText
      });
      throw new Error(`Ollama API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    let chunkCount = 0;
    let isFirstChunk = true;
    let buffer = '';
    let accumulatedResponse = '';

    console.log('📥 开始读取流式响应...');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = new TextDecoder().decode(value);
      buffer += chunk;
      
      // 处理每一行
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        if (line.trim()) {
          try {
            const data = JSON.parse(line);
            if (data.response) {
              if (isFirstChunk) {
                console.log('🎯 收到第一个响应chunk');
                isFirstChunk = false;
              }
              onChunk(data.response);
              accumulatedResponse += data.response;
              chunkCount++;
            }
          } catch (error) {
            console.warn('⚠️ 解析stream chunk出错（可能为正常现象）', { 
              error: (error as Error).message, 
              chunk: line.substring(0, 100) + (line.length > 100 ? '...' : '')
            });
          }
        }
      }
    }

    console.log('✅ Ollama流式响应结束', { 
      totalChunks: chunkCount,
      totalResponseLength: accumulatedResponse.length,
      sampleResponse: accumulatedResponse.substring(0, 200) + (accumulatedResponse.length > 200 ? '...' : '')
    });
  }

  private async openaiStream(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    console.log('📡 调用OpenAI API', {
      baseUrl: this.config.baseUrl,
      model: this.config.model
    });

    // 超时管控
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Model API timeout after 15 seconds')), 15000);
    });

    const fetchPromise = fetch(`${this.config.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [{ role: 'user', content: prompt }],
        stream: true
      })
    });

    const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API 错误响应:', {
        status: response.status,
        statusText: response.statusText,
        errorText
      });
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    let chunkCount = 0;
    let isFirstChunk = true;
    let buffer = '';
    let accumulatedResponse = '';

    console.log('📥 开始读取流式响应...');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = new TextDecoder().decode(value);
      buffer += chunk;
      
      // 处理每一行
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6);
          if (dataStr === '[DONE]') continue;
          
          try {
            const data = JSON.parse(dataStr);
            const content = data.choices?.[0]?.delta?.content;
            if (content) {
              if (isFirstChunk) {
                console.log('🎯 收到第一个响应chunk');
                isFirstChunk = false;
              }
              onChunk(content);
              accumulatedResponse += content;
              chunkCount++;
            }
          } catch (error) {
            console.warn('⚠️ 解析stream chunk出错（可能为正常现象）', { 
              error: (error as Error).message, 
              chunk: line.substring(0, 100) + (line.length > 100 ? '...' : '')
            });
          }
        }
      }
    }

    console.log('✅ OpenAI流式响应结束', { 
      totalChunks: chunkCount,
      totalResponseLength: accumulatedResponse.length,
      sampleResponse: accumulatedResponse.substring(0, 200) + (accumulatedResponse.length > 200 ? '...' : '')
    });
  }

  updateConfig(config: Partial<ModelConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('🔄 模型配置已更新', config);
  }

  // 测试连接
  async testConnection(): Promise<boolean> {
    try {
      console.log('🧪 测试模型连接...', {
        provider: this.config.provider,
        baseUrl: this.config.baseUrl
      });

      if (this.config.provider === 'ollama') {
        const response = await fetch(`${this.config.baseUrl}/api/tags`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        return response.ok;
      } else if (this.config.provider === 'openai') {
        // OpenAI测试可以通过简单的API调用来验证
        const response = await fetch(`${this.config.baseUrl}/v1/models`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          }
        });
        return response.ok;
      }
      return false;
    } catch (error) {
      console.error('❌ 连接测试失败:', error);
      return false;
    }
  }
}

export default ModelAdapter;