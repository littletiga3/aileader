import { Task } from '../types';

class ExportManager {
  static exportTaskResult(task: Task, format: 'markdown' | 'text' | 'pdf', model: string = 'qwen3:8b'): string {
    switch (format) {
      case 'markdown':
        return `# ${task.title}\n\n${task.description}\n\n## 结果\n\n${task.result || '任务尚未完成'}\n\n## 执行信息\n\n- 执行模型: ${model}\n- 生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
      case 'text':
        return `${task.title}\n${'='.repeat(task.title.length)}\n\n${task.description}\n\n结果:\n${task.result || '任务尚未完成'}\n\n执行信息:\n- 执行模型: ${model}\n- 生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
      default:
        throw new Error('Unsupported format');
    }
  }

  static exportAllResults(tasks: Task[], finalResult: string, format: 'markdown' | 'text' | 'pdf', model: string = 'qwen3:8b'): string {
    let content = '';
    
    switch (format) {
      case 'markdown':
        content += '# 任务执行报告\n\n';
        content += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
        content += `执行模型: ${model}\n\n`;
        
        content += '## 子任务结果\n\n';
        tasks.forEach((task, index) => {
          content += `### ${index + 1}. ${task.title}\n\n`;
          content += `${task.description}\n\n`;
          content += `**状态**: ${this.getTaskStatusText(task.status)}\n\n`;
          content += `**结果**:\n${task.result || '无结果'}\n\n`;
          content += '---\n\n';
        });
        
        content += '## 最终整合结果\n\n';
        content += `${finalResult}\n\n`;
        content += `## 执行信息\n\n- 执行模型: ${model}\n- 生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
        break;
        
      case 'text':
        content += '任务执行报告\n';
        content += '='.repeat(20) + '\n\n';
        content += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
        content += `执行模型: ${model}\n\n`;
        
        content += '子任务结果\n';
        content += '-'.repeat(12) + '\n\n';
        tasks.forEach((task, index) => {
          content += `${index + 1}. ${task.title}\n`;
          content += `${'-'.repeat(task.title.length + 3)}\n`;
          content += `${task.description}\n\n`;
          content += `状态: ${this.getTaskStatusText(task.status)}\n\n`;
          content += `结果:\n${task.result || '无结果'}\n\n`;
        });
        
        content += '最终整合结果\n';
        content += '-'.repeat(12) + '\n\n';
        content += `${finalResult}\n\n`;
        content += '执行信息\n';
        content += '-'.repeat(10) + '\n\n';
        content += `执行模型: ${model}\n`;
        content += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
        break;
    }
    
    return content;
  }

  static exportAsFile(content: string, filename: string, format: 'markdown' | 'text' | 'pdf'): void {
    if (format === 'pdf') {
      // PDF导出需要额外的库，这里简化处理
      console.warn('PDF导出功能需要额外配置');
      // 作为替代，导出为HTML文件
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>${filename}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; padding: 20px; }
            h1, h2, h3 { color: #333; }
            .result { margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 5px; }
          </style>
        </head>
        <body>
          ${content.replace(/\n/g, '<br>')}
        </body>
        </html>
      `;
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename.replace('.pdf', '.html');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    const blob = new Blob([content], { 
      type: format === 'markdown' ? 'text/markdown' : 'text/plain' 
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  static createZipExport(tasks: Task[], structure?: string, model: string = 'qwen3:8b'): void {
    // ZIP导出需要额外的库，这里提供基础结构
    console.log('ZIP导出功能需要引入JSZip等库');
    console.log('任务结构:', structure);
    console.log('任务数量:', tasks.length);
    console.log('执行模型:', model);
    
    // 作为替代，导出为单个文件
    const content = this.exportAllResults(tasks, '', 'markdown', model);
    const filename = `任务报告_${new Date().getTime()}.md`;
    this.exportAsFile(content, filename, 'markdown');
  }

  private static getTaskStatusText(status: Task['status']): string {
    const statusMap = {
      'pending': '待执行',
      'executing': '执行中',
      'completed': '已完成',
      'failed': '失败'
    };
    return statusMap[status];
  }
}

export default ExportManager;