import React, { useState, useEffect } from 'react';
import ModelAdapter from '../services/modelAdapter';
import { Task } from '../types';

interface SubTaskExecutorProps {
  tasks: Task[];
  modelAdapter: ModelAdapter;
  onTaskUpdate: (taskId: string, status: Task['status'], result?: string) => void;
  onComplete: () => void;
  onTerminate: () => void;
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
  const [currentResult, setCurrentResult] = useState('');
  const [stopCurrentTask, setStopCurrentTask] = useState(false);
  const [terminated, setTerminated] = useState(false);

  useEffect(() => {
    if (currentTaskIndex < tasks.length && !terminated) {
      executeTask(currentTaskIndex);
    } else if (currentTaskIndex >= tasks.length && !terminated) {
      onComplete();
    }
  }, [currentTaskIndex, terminated]);

  const executeTask = async (index: number) => {
    const task = tasks[index];
    if (!task) return;

    setIsExecuting(true);
    setCurrentResult('');
    setStopCurrentTask(false);
    onTaskUpdate(task.id, 'executing');

    try {
      let accumulatedResult = '';
      let chunkCount = 0;
      
      await modelAdapter.chatStream(
        `请执行以下任务：\n\n${task.description}`,
        (chunk: string) => {
          if (stopCurrentTask || terminated) return;
          accumulatedResult += chunk;
          chunkCount++;
          // 控制更新频率，避免过于频繁的渲染
          if (chunkCount % 2 === 0 || accumulatedResult.length % 30 === 0) {
            setCurrentResult(accumulatedResult);
          }
        }
      );

      if (!stopCurrentTask && !terminated) {
        // 确保最终结果完整显示
        setCurrentResult(accumulatedResult);
        onTaskUpdate(task.id, 'completed', accumulatedResult);
        setCurrentTaskIndex(prev => prev + 1);
      } else if (terminated) {
        onTaskUpdate(task.id, 'pending');
      }
    } catch (error) {
      console.error('Task execution failed:', error);
      onTaskUpdate(task.id, 'failed');
      setCurrentTaskIndex(prev => prev + 1);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleTerminate = () => {
    setTerminated(true);
    setStopCurrentTask(true);
    setIsExecuting(false);
    onTerminate();
  };

  const handleStopCurrent = () => {
    setStopCurrentTask(true);
    setIsExecuting(false);
    setCurrentTaskIndex(prev => prev + 1);
  };

  const currentTask = tasks[currentTaskIndex];

  const getStatusText = (status: Task['status']): string => {
    const statusMap: Record<Task['status'], string> = {
      'pending': '⏳ 待执行',
      'executing': '⚡ 执行中',
      'completed': '✅ 已完成',
      'failed': '❌ 失败'
    };
    return statusMap[status];
  };

  const getStatusColor = (status: Task['status']): string => {
    const colorMap: Record<Task['status'], string> = {
      'pending': '#6c757d',
      'executing': '#ffc107',
      'completed': '#28a745',
      'failed': '#dc3545'
    };
    return colorMap[status];
  };

  return (
    <div className="sub-task-executor">
      <div className="execution-header">
        <h3>📋 子任务执行</h3>
        <div className="progress-info">
          📊 进度: {currentTaskIndex}/{tasks.length} 个任务
        </div>
        {!terminated && (
          <button 
            onClick={handleTerminate} 
            className="terminate-btn"
          >
            ⏹️ 中途终止
          </button>
        )}
      </div>

      {currentTask && (
        <div className="current-task">
          <div className="task-info">
            <h4>🎯 当前任务: {currentTask.title}</h4>
            <p>{currentTask.description}</p>
          </div>
          
          <div className="task-result">
            <h4>📝 执行结果</h4>
            <div className="result-content">
              {currentResult || (
                isExecuting ? (
                  <div className="generating-indicator">
                    💡 AI正在思考和执行任务...
                  </div>
                ) : (
                  '⏳ 等待执行...'
                )
              )}
            </div>
          </div>

          {isExecuting && (
            <button 
              onClick={handleStopCurrent}
              className="stop-current-btn"
            >
              ⏸️ 停止当前任务
            </button>
          )}
        </div>
      )}

      <div className="task-list">
        <h4>📋 任务列表</h4>
        {tasks.map((task, index) => (
          <div 
            key={task.id} 
            className={`task-item ${
              index === currentTaskIndex ? 'current' : 
              index < currentTaskIndex ? 'completed' : 'pending'
            }`}
          >
            <span className="task-number">{index + 1}</span>
            <span className="task-title">{task.title}</span>
            <span 
              className="task-status" 
              style={{ backgroundColor: getStatusColor(task.status) }}
            >
              {getStatusText(task.status)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SubTaskExecutor;