import React, { useState, useEffect, useRef, useCallback } from 'react';
import ModelAdapter from '../services/modelAdapter';
import { Task } from '../types';

interface SubTaskExecutorProps {
  tasks: Task[];
  modelAdapter: ModelAdapter;
  onTaskUpdate: (taskId: string, status: Task['status'], result?: string) => void;
  onComplete: () => void;
  onTerminate: () => void;
}

// 执行结果数据结构，包含内容和展开状态
interface ExecutionResult {
  content: string;
  isExpanded: boolean;
}

const SubTaskExecutor: React.FC<SubTaskExecutorProps> = ({ 
  tasks, 
  modelAdapter, 
  onTaskUpdate,
  onComplete,
  onTerminate
}) => {
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResults, setExecutionResults] = useState<Record<string, ExecutionResult>>({});
  const [stopCurrentTask, setStopCurrentTask] = useState(false);
  const [isTerminated, setIsTerminated] = useState(false);
  
  // 引用用于防止重复执行和资源清理
  const executingRef = useRef(false);
  const isProcessingRef = useRef(false); // 防止重复触发执行
  const abortControllerRef = useRef<AbortController | null>(null);
  const executionQueueRef = useRef<Set<string>>(new Set()); // 执行队列跟踪

  // 初始化所有任务的展开状态
  useEffect(() => {
    const initialResults: Record<string, ExecutionResult> = {};
    tasks.forEach(task => {
      initialResults[task.id] = { content: '', isExpanded: true };
    });
    setExecutionResults(initialResults);
    
    // 重置执行状态
    setCurrentTaskIndex(0);
    setIsExecuting(false);
    setStopCurrentTask(false);
    setIsTerminated(false);
    isProcessingRef.current = false;
    executionQueueRef.current.clear();
    
    console.log('🔄 子任务执行器初始化完成，任务数量:', tasks.length);
  }, [tasks]);

  // 资源清理
  useEffect(() => {
    return () => {
      // 取消正在进行的请求
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      // 清理执行队列
      executionQueueRef.current.clear();
    };
  }, []);

  // 执行单个任务
  const executeTask = useCallback(async (task: Task, index: number) => {
    // 防止重复执行同一任务
    const taskKey = `${task.id}-${index}`;
    if (executionQueueRef.current.has(taskKey)) {
      console.log(`⚠️ 任务 ${task.id} 已在执行队列中，跳过重复执行`);
      return;
    }
    
    executionQueueRef.current.add(taskKey);
    console.log(`🚀 开始执行任务 ${task.id} (索引: ${index})`);

    if (stopCurrentTask || isTerminated) {
      console.log(`🛑 任务 ${task.id} 被终止执行`);
      executionQueueRef.current.delete(taskKey);
      return;
    }

    // 设置执行状态
    setIsExecuting(true);
    executingRef.current = true;
    setStopCurrentTask(false);
    
    onTaskUpdate(task.id, 'executing');
    
    // 创建AbortController用于取消请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      let accumulatedResult = '';
      
      await modelAdapter.chatStream(
        `请执行以下子任务：${task.description}\n\n要求：提供详细、完整的执行结果。`,
        (chunk: string) => {
          // 检查是否需要停止
          if (stopCurrentTask || isTerminated || abortControllerRef.current?.signal.aborted) {
            return;
          }
          accumulatedResult += chunk;
          
          // 更新当前任务的执行结果
          setExecutionResults(prev => ({
            ...prev,
            [task.id]: { 
              content: accumulatedResult, 
              isExpanded: prev[task.id]?.isExpanded ?? true 
            }
          }));
        }
      );

      // 检查执行是否被中断
      if (stopCurrentTask || isTerminated || abortControllerRef.current?.signal.aborted) {
        console.log(`🚨 任务 ${task.id} 执行被中断`);
        executionQueueRef.current.delete(taskKey);
        return;
      }

      // 任务执行成功
      if (!stopCurrentTask && !isTerminated) {
        onTaskUpdate(task.id, 'completed', accumulatedResult);
        setExecutionResults(prev => ({
          ...prev,
          [task.id]: { 
            content: accumulatedResult, 
            isExpanded: true // 执行完成后默认展开
          }
        }));
        console.log(`✅ 任务 ${task.id} 执行完成，结果长度: ${accumulatedResult.length}`);
      }
      
    } catch (error) {
      console.error(`💥 任务 ${task.id} 执行失败:`, error);
      onTaskUpdate(task.id, 'failed');
      setExecutionResults(prev => ({
        ...prev,
        [task.id]: { 
          content: '执行失败: ' + (error as Error).message, 
          isExpanded: true 
        }
      }));
    } finally {
      setIsExecuting(false);
      executingRef.current = false;
      executionQueueRef.current.delete(taskKey);
      console.log(`🏁 任务 ${task.id} 执行结束`);
    }
  }, [stopCurrentTask, isTerminated, modelAdapter, onTaskUpdate]);

  // 执行下一个任务
  const executeNextTask = useCallback(async () => {
    // 防止重复触发
    if (isProcessingRef.current) {
      console.log('⚠️ executeNextTask 已在处理中，跳过重复调用');
      return;
    }
    
    isProcessingRef.current = true;
    
    try {
      // 检查终止条件
      if (currentTaskIndex >= tasks.length || isTerminated) {
        if (!isTerminated) {
          console.log('🎉 所有任务执行完成');
          onComplete();
        }
        return;
      }

      const task = tasks[currentTaskIndex];
      console.log(`⏭️ 准备执行第 ${currentTaskIndex + 1} 个任务: ${task.title}`);
      
      await executeTask(task, currentTaskIndex);
      
      // 检查是否需要继续执行下一个任务
      if (!stopCurrentTask && !isTerminated) {
        setCurrentTaskIndex(prev => {
          const newIndex = prev + 1;
          console.log(`📈 更新当前任务索引: ${prev} -> ${newIndex}`);
          return newIndex;
        });
        
        // 短暂延迟后执行下一个任务
        setTimeout(() => {
          isProcessingRef.current = false;
          executeNextTask();
        }, 500);
      } else {
        isProcessingRef.current = false;
      }
      
    } catch (error) {
      console.error('❌ executeNextTask 发生错误:', error);
      isProcessingRef.current = false;
    }
  }, [currentTaskIndex, tasks, isTerminated, stopCurrentTask, executeTask, onComplete]);

  // 开始执行所有任务
  const handleStartExecution = useCallback(() => {
    if (tasks.length === 0) {
      console.warn('⚠️ 没有任务需要执行');
      return;
    }
    
    if (isProcessingRef.current || isExecuting) {
      console.log('⚠️ 执行已在进行中，忽略重复开始请求');
      return;
    }
    
    console.log('▶️ 开始执行所有子任务...');
    
    // 重置所有状态
    setIsTerminated(false);
    setStopCurrentTask(false);
    setCurrentTaskIndex(0);
    isProcessingRef.current = false;
    executionQueueRef.current.clear();
    
    // 重置所有任务状态
    tasks.forEach(task => {
      onTaskUpdate(task.id, 'pending');
      setExecutionResults(prev => ({
        ...prev,
        [task.id]: { content: '', isExpanded: true }
      }));
    });
    
    // 开始执行
    executeNextTask();
  }, [tasks, isExecuting, onTaskUpdate, executeNextTask]);

  // 停止单个任务
  const handleStopCurrent = useCallback(() => {
    console.log('⏹️ 用户停止单个任务执行');
    setStopCurrentTask(true);
    setIsExecuting(false);
    executingRef.current = false;
    isProcessingRef.current = false;
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // 中途终止所有任务
  const handleTerminate = useCallback(() => {
    console.log('⚠️ 用户中途终止所有任务执行');
    setIsTerminated(true);
    setStopCurrentTask(true);
    setIsExecuting(false);
    executingRef.current = false;
    isProcessingRef.current = false;
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    executionQueueRef.current.clear();
    onTerminate();
  }, [onTerminate]);

  // 切换任务结果展开状态
  const toggleTaskExpansion = useCallback((taskId: string) => {
    setExecutionResults(prev => ({
      ...prev,
      [taskId]: {
        ...prev[taskId],
        isExpanded: !prev[taskId].isExpanded
      }
    }));
    console.log(`펼️ 切换任务 ${taskId} 展开状态`);
  }, []);

  // 复制任务结果
  const copyTaskResult = useCallback((taskId: string) => {
    const result = executionResults[taskId]?.content || '';
    navigator.clipboard.writeText(result);
    console.log(`📋 复制任务 ${taskId} 结果，长度: ${result.length}`);
  }, [executionResults]);

  // 导出任务结果
  const exportTaskResult = useCallback((taskId: string, format: 'md' | 'txt' | 'pdf') => {
    const result = executionResults[taskId]?.content || '';
    const task = tasks.find(t => t.id === taskId);
    const filename = `${task?.title || '任务'}_执行结果.${format}`;
    
    let content = result;
    if (format === 'md') {
      content = `# ${task?.title || '任务执行结果'}\n\n${result}`;
    }
    
    const blob = new Blob([content], { 
      type: format === 'pdf' ? 'application/pdf' : 'text/plain' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    console.log(`📤 导出任务 ${taskId} 结果为 ${format} 格式`);
  }, [executionResults, tasks]);

  // 开发环境调试信息
  const isDev = import.meta.env.MODE === 'development';
  if (isDev) {
    console.log('🔍 SubTaskExecutor状态:', {
      currentTaskIndex,
      isExecuting,
      isTerminated,
      isProcessing: isProcessingRef.current,
      queueSize: executionQueueRef.current.size,
      tasks: tasks.map(t => ({ 
        id: t.id, 
        title: t.title?.substring(0, 30) + '...',
        status: t.status 
      })),
      executionResults: Object.keys(executionResults).length
    });
  }

  return (
    <div className="sub-task-executor">
      <div className="execution-header">
        <div className="progress-info">
          进度: {currentTaskIndex}/{tasks.length} 个任务
          {isExecuting && ' - 执行中...'}
          {isTerminated && ' - 已终止'}
        </div>
        <div className="execution-controls">
          {!isExecuting && currentTaskIndex === 0 && (
            <button onClick={handleStartExecution} className="start-btn">
              ▶️ 开始执行
            </button>
          )}
          {isExecuting && (
            <button onClick={handleStopCurrent} className="stop-current-btn">
              ⏹️ 停止单个任务
            </button>
          )}
          {(isExecuting || currentTaskIndex > 0) && !isTerminated && (
            <button onClick={handleTerminate} className="terminate-btn">
              ⚠️ 中途终止
            </button>
          )}
        </div>
      </div>

      <div className="tasks-and-results">
        {/* 任务列表 */}
        <div className="task-list">
          <h4>📋 任务列表</h4>
          {tasks.map((task, index) => (
            <div 
              key={task.id} 
              className={`task-item ${task.status} ${index === currentTaskIndex && isExecuting ? 'current' : ''}`}
            >
              <span className="task-number">{index + 1}</span>
              <span className="task-title">{task.title}</span>
              <span className={`task-status ${task.status}`}>
                {task.status === 'pending' && '⏳ 待执行'}
                {task.status === 'executing' && '⚡ 执行中'}
                {task.status === 'completed' && '✅ 已执行'}
                {task.status === 'failed' && '❌ 失败'}
              </span>
            </div>
          ))}
        </div>

        {/* 执行结果区域 */}
        <div className="execution-results">
          <h4>📊 执行结果</h4>
          <div className="results-container">
            {tasks.map((task, index) => {
              const resultData = executionResults[task.id];
              const hasContent = resultData?.content && resultData.content.trim();
              
              return (
                <div key={task.id} className="task-result-bubble">
                  {/* 任务结果气泡 */}
                  {task.status === 'completed' && hasContent && (
                    <div className="result-bubble completed">
                      <div 
                        className={`bubble-header ${resultData.isExpanded ? 'expanded' : 'collapsed'}`}
                        onClick={() => toggleTaskExpansion(task.id)}
                      >
                        <div className="bubble-title">
                          <span className="task-label">子任务{index + 1}执行结果</span>
                          <span className="status-tag completed">已执行</span>
                        </div>
                        <div className="bubble-controls">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              copyTaskResult(task.id);
                            }}
                            className="copy-btn"
                            title="复制结果"
                          >
                            📋
                          </button>
                          <div className="export-dropdown">
                            <select 
                              onChange={(e) => exportTaskResult(task.id, e.target.value as any)}
                              defaultValue=""
                            >
                              <option value="" disabled>📤 导出</option>
                              <option value="md">Markdown</option>
                              <option value="txt">纯文本</option>
                            </select>
                          </div>
                          <span className="toggle-indicator">
                            {resultData.isExpanded ? '▼' : '▶'}
                          </span>
                        </div>
                      </div>
                      
                      {resultData.isExpanded && (
                        <div className="bubble-content">
                          <pre>{resultData.content}</pre>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* 执行中的任务 */}
                  {task.status === 'executing' && (
                    <div className="result-bubble executing">
                      <div className="bubble-header">
                        <div className="bubble-title">
                          <span className="task-label">子任务{index + 1}执行中...</span>
                          <span className="status-tag executing">执行中</span>
                        </div>
                        <div className="executing-indicator">
                          <div className="spinner"></div>
                        </div>
                      </div>
                      <div className="bubble-content">
                        <pre>{resultData?.content || '正在执行...'}</pre>
                      </div>
                    </div>
                  )}
                  
                  {/* 待执行的任务占位 */}
                  {task.status === 'pending' && index >= currentTaskIndex && (
                    <div className="result-bubble pending">
                      <div className="bubble-header">
                        <div className="bubble-title">
                          <span className="task-label">子任务{index + 1}待执行</span>
                          <span className="status-tag pending">待执行</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 调试信息 - 开发环境显示 */}
      {isDev && (
        <div className="debug-info">
          <details>
            <summary>🔧 调试信息</summary>
            <div>当前任务索引: {currentTaskIndex}</div>
            <div>是否执行中: {isExecuting ? '是' : '否'}</div>
            <div>是否已终止: {isTerminated ? '是' : '否'}</div>
            <div>是否处理中: {isProcessingRef.current ? '是' : '否'}</div>
            <div>执行队列大小: {executionQueueRef.current.size}</div>
            <div>任务总数: {tasks.length}</div>
            <div>已完成任务数: {tasks.filter(t => t.status === 'completed').length}</div>
          </details>
        </div>
      )}
    </div>
  );
};

export default SubTaskExecutor;