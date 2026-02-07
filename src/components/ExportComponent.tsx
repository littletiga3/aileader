import React, { useState } from 'react';
import ExportManager from '../services/exportManager';
import { Task } from '../types';

interface ExportComponentProps {
  task?: Task;
  tasks?: Task[];
  finalResult?: string;
  type: 'single' | 'all' | 'bundle';
  model?: string;
}

const ExportComponent: React.FC<ExportComponentProps> = ({ 
  task, 
  tasks = [], 
  finalResult = '',
  type,
  model = 'qwen3:8b'
}) => {
  const [exportFormat, setExportFormat] = useState<'markdown' | 'text' | 'pdf'>('markdown');
  const [showBundleStructure, setShowBundleStructure] = useState(false);
  const [bundleStructure, setBundleStructure] = useState('');

  const handleExport = () => {
    let content = '';
    let filename = '';

    switch (type) {
      case 'single':
        if (task) {
          content = ExportManager.exportTaskResult(task, exportFormat === 'pdf' ? 'markdown' : exportFormat, model);
          filename = `${task.title}.${exportFormat === 'markdown' ? 'md' : exportFormat === 'text' ? 'txt' : 'pdf'}`;
        }
        break;
        
      case 'all':
        if (tasks.length > 0) {
          content = ExportManager.exportAllResults(tasks, finalResult, exportFormat === 'pdf' ? 'markdown' : exportFormat, model);
          filename = `任务报告_${new Date().getTime()}.${exportFormat === 'markdown' ? 'md' : exportFormat === 'text' ? 'txt' : 'pdf'}`;
        }
        break;
        
      case 'bundle':
        if (tasks.length > 0) {
          ExportManager.createZipExport(tasks, bundleStructure, model);
          return;
        }
        break;
    }

    if (content && filename) {
      ExportManager.exportAsFile(content, filename, exportFormat);
    }
  };

  const handleBundleExport = () => {
    if (bundleStructure.trim()) {
      try {
        // 简单验证结构指令
        const isValid = bundleStructure.includes(':') || bundleStructure.includes('->');
        if (isValid) {
          setShowBundleStructure(false);
          ExportManager.createZipExport(tasks, bundleStructure, model);
        } else {
          alert('结构指令无效，请按示例格式重新输入');
        }
      } catch (error) {
        alert('结构指令解析失败');
      }
    } else {
      // 默认打包所有内容
      ExportManager.createZipExport(tasks, undefined, model);
      setShowBundleStructure(false);
    }
  };

  if (type === 'bundle') {
    if (showBundleStructure) {
      return (
        <div className="bundle-export-dialog">
          <h4>文件结构设置</h4>
          <textarea
            value={bundleStructure}
            onChange={(e) => setBundleStructure(e.target.value)}
            placeholder="输入文件组织结构，示例：子任务结果放文件夹A，整合结果放根目录"
            className="structure-input"
          />
          <div className="dialog-actions">
            <button onClick={() => setShowBundleStructure(false)}>取消</button>
            <button onClick={handleBundleExport}>确认导出</button>
          </div>
        </div>
      );
    }

    return (
      <button 
        onClick={() => setShowBundleStructure(true)}
        className="export-bundle-btn"
      >
        打包导出
      </button>
    );
  }

  return (
    <div className="export-component">
      <select 
        value={exportFormat}
        onChange={(e) => setExportFormat(e.target.value as 'markdown' | 'text' | 'pdf')}
        className="format-select"
      >
        <option value="markdown">Markdown</option>
        <option value="text">纯文本</option>
        <option value="pdf">PDF</option>
      </select>
      <button onClick={handleExport} className="export-btn">
        {type === 'single' ? '导出任务' : '导出全部'}
      </button>
    </div>
  );
};

export default ExportComponent;