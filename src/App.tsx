import React, { useState, useEffect, useCallback } from 'react';
import UserInput from './components/UserInput';
import TaskSplitter from './components/TaskSplitter';
import SubTaskExecutor from './components/SubTaskExecutor';
import ResultIntegrator from './components/ResultIntegrator';
import ExportComponent from './components/ExportComponent';
import ModelConfigManager from './components/ModelConfigManager';
import ModelAdapter from './services/modelAdapter';
import ConversationManager from './services/conversationManager';
import { Task, ModelConfig } from './types';
import { DEFAULT_MODEL_CONFIG } from './config';
import './App.css';

const App: React.FC = () => {
  // 状态管理
  const [conversationManager] = useState(() => new ConversationManager());
  const [modelAdapter, setModelAdapter] = useState<ModelAdapter | null>(null);
  const [modelConfig, setModelConfig] = useState<ModelConfig>(DEFAULT_MODEL_CONFIG);
  const [currentStep, setCurrentStep] = useState<'input' | 'split' | 'execute' | 'integrate' | 'complete'>('input');
  const [originalTask, setOriginalTask] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [finalResult, setFinalResult] = useState('');
  const [isEditingInput, setIsEditingInput] = useState(false);
  const [showConversations, setShowConversations] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [editingConversationId, setEditingConversationId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  // 初始化
  useEffect(() => {
    conversationManager.loadFromStorage();
    
    // 获取存储的模型配置
    const storedConfig = conversationManager.getModelConfig();
    setModelConfig(storedConfig);
    
    // 使用配置创建模型适配器
    setModelAdapter(new ModelAdapter(storedConfig));
  }, []);

  // 处理模型配置变更
  const handleModelConfigChange = useCallback((newConfig: ModelConfig) => {
    setModelConfig(newConfig);
    conversationManager.setModelConfig(newConfig);
    
    if (modelAdapter) {
      modelAdapter.updateConfig(newConfig);
    } else {
      setModelAdapter(new ModelAdapter(newConfig));
    }
  }, [modelAdapter, conversationManager]);

  // 处理用户输入提交
  const handleInputSubmit = useCallback((input: string) => {
    if (currentStep === 'input') {
      setOriginalTask(input);
      conversationManager.createConversation(input.substring(0, 30) + '...');
      conversationManager.addMessage({
        type: 'user',
        content: input
      });
      setCurrentStep('split');
    } else if (isEditingInput) {
      setOriginalTask(input);
      setIsEditingInput(false);
    }
  }, [currentStep, isEditingInput, conversationManager]);

  // 处理任务拆分完成
  const handleTasksGenerated = useCallback((generatedTasks: Task[]) => {
    setTasks(generatedTasks);
    generatedTasks.forEach(task => {
      conversationManager.addTask({
        title: task.title,
        description: task.description
      });
    });
    conversationManager.addMessage({
      type: 'assistant',
      content: `任务拆分完成，共${generatedTasks.length}个子任务`
    });
    setCurrentStep('execute');
  }, [conversationManager]);

  // 处理任务拆分被拒绝
  const handleSplitRejected = useCallback((feedback: string) => {
    conversationManager.addMessage({
      type: 'user',
      content: `修改意见: ${feedback}`
    });
    // 这里应该重新生成拆分，但为了简化直接回到输入状态
    setCurrentStep('input');
    setIsEditingInput(true);
  }, [conversationManager]);

  // 处理任务状态更新
  const handleTaskUpdate = useCallback((taskId: string, status: Task['status'], result?: string) => {
    setTasks(prev => prev.map(task => 
      task.id === taskId ? { ...task, status, result } : task
    ));
    
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      conversationManager.updateTaskStatus(taskId, status, result);
    }
  }, [tasks, conversationManager]);

  // 处理执行完成
  const handleExecutionComplete = useCallback(() => {
    conversationManager.addMessage({
      type: 'assistant',
      content: '所有子任务执行完成'
    });
    setCurrentStep('integrate');
  }, [conversationManager]);

  // 处理执行终止
  const handleExecutionTerminate = useCallback(() => {
    conversationManager.addMessage({
      type: 'system',
      content: '用户中途终止执行'
    });
    setCurrentStep('complete');
  }, [conversationManager]);

  // 处理整合完成
  const handleIntegrationComplete = useCallback((result: string) => {
    setFinalResult(result);
    conversationManager.addMessage({
      type: 'assistant',
      content: result
    });
    setCurrentStep('complete');
  }, [conversationManager]);

  // 处理重新开始
  const handleRestart = () => {
    setCurrentStep('input');
    setOriginalTask('');
    setTasks([]);
    setFinalResult('');
    setIsEditingInput(false);
  };

  // 对话历史管理函数
  const handleSearchConversations = useCallback(() => {
    // 搜索功能由conversationManager实现
  }, []);

  const handleRenameConversation = useCallback((id: string, newTitle: string) => {
    conversationManager.renameConversation(id, newTitle);
  }, [conversationManager]);

  const handleDeleteConversation = useCallback((id: string) => {
    conversationManager.deleteConversation(id);
  }, [conversationManager]);

  const handleLoadConversation = useCallback((id: string) => {
    const success = conversationManager.loadConversation(id);
    if (success) {
      setShowConversations(false);
      // 这里可以添加加载对话内容的逻辑
    }
  }, [conversationManager]);

  const handleExportConversations = useCallback(() => {
    const conversations = conversationManager.getAllConversations();
    const content = JSON.stringify(conversations, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `对话历史_${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [conversationManager]);

  if (!modelAdapter) {
    return <div className="loading">🔄 初始化中...</div>;
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🤖 AI任务处理助手</h1>
        <div className="header-controls">
          <button onClick={() => setShowConversations(!showConversations)} className="history-btn">
            📚 对话历史
          </button>
          <ModelConfigManager 
            onConfigChange={handleModelConfigChange}
            currentConfig={modelConfig}
          />
          {currentStep !== 'input' && (
            <button onClick={handleRestart} className="restart-btn">
              🔄 重新开始
            </button>
          )}
        </div>
      </header>

      {/* 对话历史侧边栏 */}
      {showConversations && (
        <div className="conversations-sidebar">
          <div className="sidebar-header">
            <h3>📚 对话历史</h3>
            <button onClick={() => setShowConversations(false)} className="close-btn">
              ✕
            </button>
          </div>
          
          <div className="sidebar-search">
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜索对话..."
              className="search-input"
            />
            <button onClick={handleSearchConversations} className="search-btn">
              🔍
            </button>
          </div>
          
          <div className="conversations-list">
            {conversationManager.getAllConversations().map((conv) => (
              <div key={conv.id} className="conversation-item">
                {editingConversationId === conv.id ? (
                  <div className="edit-title">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="title-input"
                    />
                    <div className="edit-actions">
                      <button onClick={() => {
                        handleRenameConversation(conv.id, editingTitle);
                        setEditingConversationId(null);
                      }} className="save-btn">
                        ✅
                      </button>
                      <button onClick={() => setEditingConversationId(null)} className="cancel-btn">
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="conversation-info" onClick={() => handleLoadConversation(conv.id)}>
                      <div className="conversation-title">{conv.title}</div>
                      <div className="conversation-meta">
                        {conv.updatedAt.toLocaleString('zh-CN')}
                      </div>
                    </div>
                    <div className="conversation-actions">
                      <button onClick={() => {
                        setEditingConversationId(conv.id);
                        setEditingTitle(conv.title);
                      }} className="rename-btn">
                        ✏️
                      </button>
                      <button onClick={() => handleDeleteConversation(conv.id)} className="delete-btn">
                        🗑️
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          
          <div className="sidebar-footer">
            <button onClick={handleExportConversations} className="export-btn">
              💾 导出历史
            </button>
          </div>
        </div>
      )}

      <main className="app-main">
        {currentStep === 'input' && (
          <div className="step-container">
            <h2>📥 输入任务</h2>
            <div className="model-info">
              当前模型: <strong>{modelConfig.model}</strong> ({modelConfig.provider})
            </div>
            <UserInput 
              onSubmit={handleInputSubmit}
              initialValue={isEditingInput ? originalTask : ''}
              isEditing={isEditingInput}
              onCancelEdit={() => setIsEditingInput(false)}
            />
          </div>
        )}

        {currentStep === 'split' && (
          <div className="step-container">
            <h2>✂️ 任务拆分</h2>
            <div className="model-info">
              使用模型: <strong>{modelConfig.model}</strong>
            </div>
            <TaskSplitter
              originalTask={originalTask}
              modelAdapter={modelAdapter}
              onTasksGenerated={handleTasksGenerated}
              onSplitRejected={handleSplitRejected}
            />
          </div>
        )}

        {currentStep === 'execute' && (
          <div className="step-container">
            <h2>⚡ 执行子任务</h2>
            <div className="model-info">
              执行模型: <strong>{modelConfig.model}</strong>
            </div>
            <SubTaskExecutor
              tasks={tasks}
              modelAdapter={modelAdapter}
              onTaskUpdate={handleTaskUpdate}
              onComplete={handleExecutionComplete}
              onTerminate={handleExecutionTerminate}
            />
          </div>
        )}

        {currentStep === 'integrate' && (
          <div className="step-container">
            <h2>🔗 结果整合</h2>
            <div className="model-info">
              整合模型: <strong>{modelConfig.model}</strong>
            </div>
            <ResultIntegrator
              tasks={tasks}
              modelAdapter={modelAdapter}
              onIntegrationComplete={handleIntegrationComplete}
            />
          </div>
        )}

        {currentStep === 'complete' && (
          <div className="step-container">
            <h2>🎉 完成</h2>
            <div className="completion-section">
              <div className="results-summary">
                <h3>📊 任务总结</h3>
                <p><strong>原始任务:</strong> {originalTask}</p>
                <p><strong>子任务数量:</strong> {tasks.length}</p>
                <p><strong>完成状态:</strong> {tasks.every(t => t.status === 'completed') ? '✅ 全部完成' : '⚠️ 部分完成'}</p>
                <p><strong>使用模型:</strong> {modelConfig.model} ({modelConfig.provider})</p>
              </div>

              <div className="export-section">
                <h3>📤 导出选项</h3>
                <div className="export-options">
                  {tasks.map(task => (
                    <div key={task.id} className="task-export">
                      <span>📄 {task.title}</span>
                      <ExportComponent 
                        task={task} 
                        type="single"
                        model={modelConfig.model}
                      />
                    </div>
                  ))}
                  <div className="final-export">
                    <span>📚 完整报告</span>
                    <ExportComponent 
                      tasks={tasks} 
                      finalResult={finalResult}
                      type="all"
                      model={modelConfig.model}
                    />
                  </div>
                  <div className="bundle-export">
                    <ExportComponent 
                      tasks={tasks} 
                      finalResult={finalResult}
                      type="bundle"
                      model={modelConfig.model}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;