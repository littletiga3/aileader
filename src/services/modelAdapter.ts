import axios from 'axios';
import { ModelConfig } from '../types';
import { StreamDebugger } from '../utils/streamDebug';

class ModelAdapter {
  private config: ModelConfig;

  constructor(config: ModelConfig) {
    this.config = config;
  }

  async chatStream(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    try {
      StreamDebugger.log('开始模型调用', {
        provider: this.config.provider,
        model: this.config.model,
        promptLength: prompt.length
      });

      switch (this.config.provider) {
        case 'ollama':
          await this.ollamaStream(prompt, onChunk);
          break;
        case 'openai':
          await this.openaiStream(prompt, onChunk);
          break;
        default:
          throw new Error('Unsupported model provider');
      }
    } catch (error) {
      StreamDebugger.log('模型调用出错', { error });
      console.error('Model API error:', error);
      throw error;
    }
  }

  private async ollamaStream(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    const monitoredCallback = StreamDebugger.monitorStreamPerformance(onChunk);
    
    const response = await fetch(`${this.config.baseUrl}/api/generate`, {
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

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    let chunkCount = 0;
    let isFirstChunk = true;
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = new TextDecoder().decode(value);
      buffer += chunk;
      
      // 处理每一行
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      lines.forEach(line => {
        if (line.trim()) {
          try {
            const data = JSON.parse(line);
            if (data.response) {
              if (isFirstChunk) {
                StreamDebugger.log('收到第一个响应chunk');
                isFirstChunk = false;
              }
              monitoredCallback(data.response);
              chunkCount++;
            }
          } catch (error) {
            StreamDebugger.log('解析stream chunk出错', { error, chunk: line });
          }
        }
      });
    }

    StreamDebugger.log('Ollama流式响应结束', { totalChunks: chunkCount });
  }

  private async openaiStream(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    const monitoredCallback = StreamDebugger.monitorStreamPerformance(onChunk);
    
    const response = await fetch(`${this.config.baseUrl}/v1/chat/completions`, {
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

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    let chunkCount = 0;
    let isFirstChunk = true;
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = new TextDecoder().decode(value);
      buffer += chunk;
      
      // 处理每一行
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      lines.forEach(line => {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6);
          if (dataStr === '[DONE]') return;
          
          try {
            const data = JSON.parse(dataStr);
            const content = data.choices?.[0]?.delta?.content;
            if (content) {
              if (isFirstChunk) {
                StreamDebugger.log('收到第一个响应chunk');
                isFirstChunk = false;
              }
              monitoredCallback(content);
              chunkCount++;
            }
          } catch (error) {
            StreamDebugger.log('解析stream chunk出错', { error, chunk: line });
          }
        }
      });
    }

    StreamDebugger.log('OpenAI流式响应结束', { totalChunks: chunkCount });
  }

  updateConfig(config: Partial<ModelConfig>): void {
    this.config = { ...this.config, ...config };
    StreamDebugger.log('模型配置已更新', config);
  }
}

export default ModelAdapter;