// 调试工具函数
export class StreamDebugger {
  private static enabled = false;
  private static logs: string[] = [];

  static enable() {
    this.enabled = true;
    console.log('_STREAM_DEBUG: 调试模式已启用');
  }

  static disable() {
    this.enabled = false;
    console.log('_STREAM_DEBUG: 调试模式已禁用');
  }

  static log(message: string, data?: any) {
    if (!this.enabled) return;
    
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}`;
    
    console.log(`_STREAM_DEBUG: ${logEntry}`, data || '');
    this.logs.push(logEntry);
    
    // 限制日志数量
    if (this.logs.length > 100) {
      this.logs = this.logs.slice(-50);
    }
  }

  static getLogs(): string[] {
    return [...this.logs];
  }

  static clearLogs() {
    this.logs = [];
  }

  // 监控流式输出性能
  static monitorStreamPerformance(chunkCallback: (chunk: string) => void): (chunk: string) => void {
    let chunkCount = 0;
    let totalChars = 0;
    let startTime = Date.now();

    return (chunk: string) => {
      chunkCount++;
      totalChars += chunk.length;
      
      const currentTime = Date.now();
      const elapsed = currentTime - startTime;
      
      this.log(`收到第${chunkCount}个chunk (${chunk.length}字符)`, {
        totalChunks: chunkCount,
        totalChars,
        elapsedMs: elapsed,
        avgChunkSize: Math.round(totalChars / chunkCount),
        chunksPerSecond: Math.round((chunkCount / elapsed) * 1000)
      });

      chunkCallback(chunk);
    };
  }
}

// 流式输出模拟器（用于测试）
export class StreamSimulator {
  static simulateStream(content: string, delay: number = 50): AsyncGenerator<string> {
    return {
      async *[Symbol.asyncIterator]() {
        const chars = content.split('');
        for (const char of chars) {
          await new Promise(resolve => setTimeout(resolve, delay));
          yield char;
        }
      }
    };
  }

  static async testStream(modelAdapter: any, prompt: string): Promise<void> {
    StreamDebugger.enable();
    StreamDebugger.log('开始流式输出测试', { prompt });
    
    try {
      let result = '';
      await modelAdapter.chatStream(
        prompt,
        StreamDebugger.monitorStreamPerformance((chunk: string) => {
          result += chunk;
        })
      );
      
      StreamDebugger.log('流式输出完成', {
        totalLength: result.length,
        resultPreview: result.substring(0, 100) + (result.length > 100 ? '...' : '')
      });
    } catch (error) {
      StreamDebugger.log('流式输出测试失败', { error });
    } finally {
      StreamDebugger.disable();
    }
  }
}