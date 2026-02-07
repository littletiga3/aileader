import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  // 状态管理
  const [isGenerating, setIsGenerating] = useState(false);
  const [splitPoints, setSplitPoints] = useState<{id: number, content: string}[]>([]);
  const [currentPointIndex, setCurrentPointIndex] = useState(0);
  const [currentPointContent, setCurrentPointContent] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [stopGeneration, setStopGeneration] = useState(false);
  const [generationCompleted, setGenerationCompleted] = useState(false);
  const [rawJsonResponse, setRawJsonResponse] = useState<string>('');
  
  // 引用用于清理定时器和防止重复请求
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef(false); // 防止重复处理的标志
  const abortControllerRef = useRef<AbortController | null>(null);

  // 清理资源
  useEffect(() => {
    return () => {
      // 清理定时器
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      // 取消正在进行的请求
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  // 生成任务拆分 - 使用useCallback避免不必要的重新创建
  const generateTaskSplit = useCallback(async (regenerationFeedback: string = '') => {
    // 防止重复请求
    if (isProcessingRef.current || isGenerating) {
      console.log('⚠️ 拆分请求已被阻止，当前正在处理中');
      return;
    }

    isProcessingRef.current = true;
    setIsGenerating(true);
    
    // 清理之前的状态
    setSplitPoints([]);
    setCurrentPointIndex(0);
    setCurrentPointContent('');
    setStopGeneration(false);
    setGenerationCompleted(false);
    setRawJsonResponse('');
    
    // 创建新的AbortController用于取消请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      // 构造Prompt
      let prompt = '';
      if (regenerationFeedback) {
        // 用户反馈后的重新拆分
        prompt = `基于用户需求{${regenerationFeedback}}，拆分{${originalTask}}为可执行子任务，要求：1. 每个子任务为可独立执行的完整模块，禁止细碎短句；2. 数量控制在3-6个；3. 返回格式为JSON数组，数组元素包含task_id（分点序号）、task_content（子任务内容）`;
      } else {
        // 初始拆分
        prompt = `请将以下任务拆分为具体的可执行子任务，返回格式为JSON数组，数组元素为子任务对象（字段要求：task_id（分点序号）、task_content（子任务内容））。要求：\n1. 每个子任务为可独立执行的完整模块，禁止拆分出仅1-2个短句的细碎子任务；\n2. 子任务数量控制在3-6个；\n3. 仅返回JSON数组，不要包含其他无关内容。\n\n任务：${originalTask}`;
      }

      let accumulatedContent = '';
      
      // 调用模型API
      await modelAdapter.chatStream(prompt, (chunk: string) => {
        if (stopGeneration || abortControllerRef.current?.signal.aborted) return;
        accumulatedContent += chunk;
      });

      // 检查是否被中断
      if (abortControllerRef.current?.signal.aborted) {
        console.log('🚨 拆分请求被中断');
        return;
      }

      // 保存原始响应用于调试
      setRawJsonResponse(accumulatedContent);
      console.log('📥 模型返回的原始内容:', accumulatedContent);

      // 解析JSON格式的拆分结果
      let parsedTasks: any[];
      try {
        parsedTasks = JSON.parse(accumulatedContent);
      } catch (parseError) {
        console.error('❌ JSON解析失败:', parseError);
        throw new Error('模型返回内容不是有效的JSON格式');
      }

      // 验证JSON格式
      if (!Array.isArray(parsedTasks)) {
        throw new Error('返回格式错误，不是JSON数组');
      }
      
      // 验证子任务数量
      if (parsedTasks.length < 3 || parsedTasks.length > 6) {
        throw new Error(`子任务数量必须在3-6个之间，当前为${parsedTasks.length}个`);
      }
      
      // 验证每个子任务的格式和内容
      const validatedTasks = parsedTasks.map((task: any, index: number) => {
        // 如果模型没有返回task_id，则使用数组索引+1作为task_id
        const taskId = task.task_id || (index + 1);
        const taskContent = task.task_content;
        
        if (!taskContent) {
          throw new Error(`第${taskId}个子任务缺少task_content字段`);
        }
        
        // 验证子任务内容长度（至少要有一定复杂度）
        if (taskContent.length < 10) {
          throw new Error(`第${taskId}个子任务内容过于简单`);
        }
        
        return {
          task_id: taskId,
          task_content: taskContent
        };
      });

      // 按task_id排序（确保顺序正确）
      validatedTasks.sort((a, b) => a.task_id - b.task_id);

      // 按单个分点依次推送前端展示
      for (let i = 0; i < validatedTasks.length; i++) {
        if (stopGeneration || abortControllerRef.current?.signal.aborted) break;
        
        const task = validatedTasks[i];
        setCurrentPointIndex(i + 1);
        setCurrentPointContent(task.task_content);
        
        // 添加到分点列表
        setSplitPoints(prev => [...prev, {
          id: task.task_id,
          content: task.task_content
        }]);
        
        // 短暂延迟，模拟流式输出效果
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      // 检查是否完成
      if (!stopGeneration && !abortControllerRef.current?.signal.aborted) {
        setGenerationCompleted(true);
        console.log('✅ 拆分完成，等待用户确认', validatedTasks);
      }
      
    } catch (error: any) {
      console.error('💥 Task split generation failed:', error);
      
      // 计算下一个重试次数
      const nextRetryCount = retryCount + 1;
      setRetryCount(nextRetryCount);
      
      // 只有在重试次数达到上限时才显示错误并跳转到用户输入界面
      if (nextRetryCount >= 3) {
        alert(`任务拆分失败: ${error.message}，请重新提交任务`);
        // 重置状态
        setIsGenerating(false);
        setGenerationCompleted(false);
        setSplitPoints([]);
        isProcessingRef.current = false;
        // 调用onSplitRejected，返回用户输入界面
        onSplitRejected(error.message);
        return;
      } else {
        // 自动重试，不显示错误信息
        console.log(`🔄 自动重试拆分任务... (${nextRetryCount}/3)`);
        setIsGenerating(false);
        isProcessingRef.current = false;
        timerRef.current = setTimeout(() => {
          generateTaskSplit(regenerationFeedback);
        }, 1000);
        return;
      }
    } finally {
      if (!stopGeneration && !abortControllerRef.current?.signal.aborted) {
        setIsGenerating(false);
        isProcessingRef.current = false;
      }
    }
  }, [originalTask, modelAdapter, onSplitRejected, retryCount, stopGeneration]);

  // 初始加载时执行拆分 - 使用useEffect只执行一次
  useEffect(() => {
    if (originalTask && !isGenerating && splitPoints.length === 0 && !isProcessingRef.current) {
      console.log('🚀 初始化任务拆分...');
      generateTaskSplit();
    }
  }, [originalTask, generateTaskSplit]); // 注意：这里依赖generateTaskSplit，但由于使用了useCallback，不会造成无限循环

  // 处理用户反馈提交
  const handleFeedbackSubmit = useCallback(() => {
    if (feedback.trim()) {
      console.log('📝 用户提交反馈:', feedback.trim());
      setFeedback('');
      setShowFeedback(false);
      generateTaskSplit(feedback.trim());
    }
  }, [feedback, generateTaskSplit]);

  // 处理拒绝拆分
  const handleReject = useCallback(() => {
    console.log('↩️ 用户拒绝当前拆分方案');
    setShowFeedback(true);
  }, []);

  // 处理确认执行
  const handleConfirm = useCallback(() => {
    if (!generationCompleted || splitPoints.length === 0) {
      console.warn('⚠️ 无法确认执行：拆分未完成或无有效结果');
      return;
    }
    
    console.log('✅ 用户确认执行拆分结果');
    const tasks = splitPoints.map(point => ({
      id: `task-${point.id}`,
      title: point.content,
      description: point.content,
      status: 'pending' as const
    }));
    onTasksGenerated(tasks);
  }, [generationCompleted, splitPoints, onTasksGenerated]);

  // 处理快捷反馈
  const handleQuickFeedback = useCallback((preset: string) => {
    let feedbackText = '';
    switch (preset) {
      case 'simpler':
        feedbackText = '请让拆分更简洁一些';
        break;
      case 'detailed':
        feedbackText = '请让拆分更详细一些';
        break;
    }
    console.log('⚡ 快捷反馈:', feedbackText);
    setFeedback(feedbackText);
  }, []);

  // 处理停止生成
  const handleStopGeneration = useCallback(() => {
    console.log('⏹️ 用户停止生成');
    setStopGeneration(true);
    setIsGenerating(false);
    setGenerationCompleted(false);
    isProcessingRef.current = false;
    
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // 开发环境调试信息
  const isDev = import.meta.env.MODE === 'development';
  if (isDev) {
    console.log('🔍 TaskSplitter状态:', {
      isGenerating,
      generationCompleted,
      splitPoints: splitPoints.length,
      currentPointIndex,
      currentPointContent: currentPointContent?.substring(0, 50) + '...',
      retryCount,
      isProcessing: isProcessingRef.current
    });
  }

  // 显示反馈界面
  if (showFeedback) {
    return (
      <div className="task-splitter-feedback">
        <h3>修改拆分方案</h3>
        <div className="valid-content-preview">
          <h4>当前拆分结果预览：</h4>
          <div className="preview-content">
            {splitPoints.length > 0 ? (
              splitPoints.map((point) => (
                <div key={point.id} className="point-bubble">
                  {point.id}. {point.content}
                </div>
              ))
            ) : (
              <div className="no-content">
                暂无拆分结果，请尝试重新拆分。
              </div>
            )}
          </div>
        </div>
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

  // 主要展示界面
  return (
    <div className="task-splitter">
      <div className="split-result">
        <h3>任务拆分结果</h3>
        
        {/* 分点气泡展示 */}
        <div className="points-container">
          {splitPoints.map((point) => (
            <div key={point.id} className="point-bubble">
              <span className="point-number">{point.id}.</span>
              <span className="point-content">{point.content}</span>
            </div>
          ))}
          
          {/* 当前正在生成的分点 */}
          {isGenerating && currentPointContent && (
            <div className="point-bubble generating">
              <span className="point-number">{currentPointIndex}.</span>
              <span className="point-content">{currentPointContent}</span>
            </div>
          )}
          
          {/* 生成状态提示 */}
          {isGenerating && !currentPointContent && (
            <div className="generating-indicator">
              🔍 正在智能分析和拆分任务...
            </div>
          )}
          
          {/* 初始状态提示 */}
          {!isGenerating && !generationCompleted && splitPoints.length === 0 && (
            <div className="initial-state">
              准备开始任务拆分...
            </div>
          )}
        </div>
        
        {/* 调试信息 - 开发环境显示 */}
        {isDev && (
          <div className="debug-info">
            状态: {isGenerating ? '生成中' : generationCompleted ? '已完成' : '待开始'}
            {' | '}
            分点数量: {splitPoints.length}
            {' | '}
            当前分点: {currentPointIndex}
            {' | '}
            重试次数: {retryCount}
            {' | '}
            处理中: {isProcessingRef.current ? '是' : '否'}
          </div>
        )}
        
        {/* 原始JSON响应 - 开发环境显示 */}
        {isDev && rawJsonResponse && (
          <details className="raw-response-details">
            <summary>查看原始响应（开发调试）</summary>
            <pre>{rawJsonResponse}</pre>
          </details>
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
              🔄 方案不合理
            </button>
            <button 
              onClick={handleConfirm} 
              className="confirm-btn"
              disabled={!generationCompleted || splitPoints.length === 0}
            >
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