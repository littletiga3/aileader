import React, { useState, useEffect } from 'react';
import ModelAdapter from '../services/modelAdapter';
import { Task } from '../types';

interface TaskSplitterProps {
  originalTask: string;
  modelAdapter: ModelAdapter;
  onTasksGenerated: (tasks: Task[]) => void;
  onSplitRejected: (feedback: string) => void;
}

const TaskSplitter: React.FC<TaskSplitterProps> = ({ 
  originalTask, 
  modelAdapter, 
  onTasksGenerated,
  onSplitRejected 
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [splitResult, setSplitResult] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [stopGeneration, setStopGeneration] = useState(false);
  const [generationCompleted, setGenerationCompleted] = useState(false);
  const [hasValidContent, setHasValidContent] = useState(false);

  useEffect(() => {
    generateTaskSplit();
  }, []);

  const isValidSplit = (content: string): boolean => {
    // 极度宽松的验证逻辑，确保任何非空内容都能通过
    if (!content || content.trim() === '') return false;
    
    // qwen3:8b可能输出不同的格式，所以只检查基本条件
    const trimmedContent = content.trim();
    
    // 只要有内容就认为有效
    return trimmedContent.length > 0;
  };

  const parseTasks = (content: string): Task[] => {
    const lines = content.split('\n');
    const tasks: Task[] = [];
    let currentTask: Partial<Task> = {};
    let taskIndex = 1;

    lines.forEach(line => {
      line = line.trim();
      
      // 更智能的任务识别：只要行不为空且不是纯标点符号，就视为任务标题
      if (line.length > 0 && !line.match(/^[\s\.\-\*\u2022\u25E6\u25CB\u25CF]*$/)) {
        if (currentTask.title) {
          tasks.push({
            id: `task-${taskIndex}`,
            title: currentTask.title,
            description: currentTask.description || '',
            status: 'pending'
          });
          taskIndex++;
        }
        currentTask = { title: line };
      } else if (line && currentTask.title) {
        currentTask.description = (currentTask.description || '') + line + '\n';
      }
    });

    // 添加最后一个任务
    if (currentTask.title && currentTask.title.trim().length > 0) {
      tasks.push({
        id: `task-${taskIndex}`,
        title: currentTask.title,
        description: currentTask.description || '',
        status: 'pending'
      });
    }

    return tasks;
  };

  const generateTaskSplit = async () => {
    if (retryCount >= 3) {
      alert('任务拆分失败，请重新提交修改意见');
      setShowFeedback(true);
      return;
    }

    setIsGenerating(true);
    setSplitResult('');
    setStopGeneration(false);
    setGenerationCompleted(false);
    setHasValidContent(false);

    try {
      let accumulatedContent = '';
      let chunkCount = 0;
      
      await modelAdapter.chatStream(
        `请将以下任务拆分为具体的可执行子任务，以列表形式返回：\n\n${originalTask}`,
        (chunk: string) => {
          if (stopGeneration) return;
          accumulatedContent += chunk;
          chunkCount++;
          
          // 实时更新显示
          setSplitResult(accumulatedContent);
          
          // 实时验证内容有效性
          if (isValidSplit(accumulatedContent)) {
            setHasValidContent(true);
          }
        }
      );

      if (!stopGeneration) {
        // 最终更新确保完整内容显示
        setSplitResult(accumulatedContent);
        setGenerationCompleted(true);
        
        // 强制认为内容有效，确保能显示给用户
        setHasValidContent(true);
        setGenerationCompleted(true);
        
        const isValid = isValidSplit(accumulatedContent);
        if (isValid) {
          setHasValidContent(true);
          console.log('拆分完成，等待用户确认', accumulatedContent);
          // 不自动前进，让用户手动确认
        } else {
          // 即使验证不通过，也显示内容让用户判断
          console.log('拆分结果验证未通过，但仍显示给用户', accumulatedContent);
          setHasValidContent(true);
        }
      }
    } catch (error) {
      console.error('Task split generation failed:', error);
      setRetryCount(prev => prev + 1);
      setShowFeedback(true);
    } finally {
      if (!stopGeneration) {
        setIsGenerating(false);
      }
    }
  };

  const handleReject = () => {
    setShowFeedback(true);
  };

  const handleConfirm = () => {
    const tasks = parseTasks(splitResult);
    onTasksGenerated(tasks);
  };

  const handleFeedbackSubmit = () => {
    if (feedback.trim()) {
      onSplitRejected(feedback.trim());
      setShowFeedback(false);
      setFeedback('');
      setRetryCount(0); // 重置重试计数
    }
  };

  const handleQuickFeedback = (preset: string) => {
    let feedbackText = '';
    switch (preset) {
      case 'simpler':
        feedbackText = '请让拆分更简洁一些';
        break;
      case 'detailed':
        feedbackText = '请让拆分更详细一些';
        break;
    }
    setFeedback(feedbackText);
  };

  const handleStopGeneration = () => {
    setStopGeneration(true);
    setIsGenerating(false);
    setGenerationCompleted(false);
    setHasValidContent(false);
  };

  // 调试信息
  if (import.meta.env.DEV) {
    console.log('TaskSplitter状态:', {
      isGenerating,
      generationCompleted,
      hasValidContent,
      splitResult: splitResult.substring(0, 50) + (splitResult.length > 50 ? '...' : '')
    });
  }

  if (showFeedback) {
    return (
      <div className="task-splitter-feedback">
        <h3>修改拆分方案</h3>
        {hasValidContent && (
          <div className="valid-content-preview">
            <h4>当前拆分结果预览：</h4>
            <div className="preview-content">{splitResult}</div>
          </div>
        )}
        <div className="feedback-options">
          <button onClick={() => handleQuickFeedback('simpler')}>
            更简洁
          </button>
          <button onClick={() => handleQuickFeedback('detailed')}>
            更详细
          </button>
        </div>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="请输入您的修改意见..."
          className="feedback-textarea"
        />
        <div className="feedback-actions">
          <button onClick={() => setShowFeedback(false)}>取消</button>
          <button 
            onClick={handleFeedbackSubmit}
            disabled={!feedback.trim()}
          >
            提交修改
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="task-splitter">
      <div className="split-result">
        <h3>任务拆分结果</h3>
        <div className="result-content">
          {splitResult || (
            isGenerating ? (
              <span className="generating-indicator">
                🔍 正在智能分析和拆分任务...
              </span>
            ) : (
              '准备开始任务拆分...'
            )
          )}
        </div>
        
        {/* 调试信息 - 开发环境显示 */}
        {import.meta.env.DEV && (
          <div className="debug-info">
            状态: {isGenerating ? '生成中' : generationCompleted ? '已完成' : '待开始'}
            {' | '}
            内容长度: {splitResult.length}
            {' | '}
            有效内容: {hasValidContent ? '是' : '否'}
          </div>
        )}
      </div>
      
      <div className="split-actions">
        {isGenerating ? (
          <button onClick={handleStopGeneration} className="stop-btn">
            ⏹️ 停止生成
          </button>
        ) : generationCompleted ? (
          <>
            <button onClick={handleReject} className="reject-btn">
              🔄 拒绝修改
            </button>
            <button onClick={handleConfirm} className="confirm-btn">
              ✅ 确认执行
            </button>
          </>
        ) : (
          <button onClick={handleReject} className="reject-btn">
            🔄 重新拆分
          </button>
        )}
      </div>
    </div>
  );
};

export default TaskSplitter;