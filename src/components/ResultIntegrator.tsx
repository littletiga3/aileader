import React, { useState } from 'react';
import ModelAdapter from '../services/modelAdapter';
import { Task } from '../types';

interface ResultIntegratorProps {
  tasks: Task[];
  modelAdapter: ModelAdapter;
  onIntegrationComplete: (result: string) => void;
}

const ResultIntegrator: React.FC<ResultIntegratorProps> = ({ 
  tasks, 
  modelAdapter, 
  onIntegrationComplete 
}) => {
  const [integrationOption, setIntegrationOption] = useState<'auto' | 'custom' | null>(null);
  const [customDetails, setCustomDetails] = useState('');
  const [isIntegrating, setIsIntegrating] = useState(false);
  const [integrationResult, setIntegrationResult] = useState('');
  const [stopGeneration, setStopGeneration] = useState(false);
  const [integrationCompleted, setIntegrationCompleted] = useState(false);
  const [hasValidContent, setHasValidContent] = useState(false);

  const handleOptionSelect = (option: 'auto' | 'custom') => {
    setIntegrationOption(option);
  };

  const handleIntegrate = async () => {
    setIsIntegrating(true);
    setIntegrationResult('');
    setStopGeneration(false);
    setIntegrationCompleted(false);

    try {
      const taskResults = tasks
        .filter(task => task.status === 'completed' && task.result)
        .map(task => `任务: ${task.title}\n结果: ${task.result}`)
        .join('\n\n');

      let prompt = '';
      if (integrationOption === 'auto' || !customDetails.trim()) {
        prompt = `请整合以下子任务的结果，生成一个完整的综合报告：\n\n${taskResults}`;
      } else {
        prompt = `请根据以下要求整合子任务结果：${customDetails}\n\n子任务结果：\n${taskResults}`;
      }

      let accumulatedResult = '';
      let chunkCount = 0;
      
      await modelAdapter.chatStream(prompt, (chunk: string) => {
        if (stopGeneration) return;
        accumulatedResult += chunk;
        chunkCount++;
        
        // 实时更新显示
        setIntegrationResult(accumulatedResult);
        
        // 实时验证内容有效性
        if (accumulatedResult.length > 50) {
          setHasValidContent(true);
        }
      });

      if (!stopGeneration) {
        // 最终更新确保完整内容显示
        setIntegrationResult(accumulatedResult);
        setIntegrationCompleted(true);
        setHasValidContent(true);
        
        // 给用户时间查看结果
        setTimeout(() => {
          if (!stopGeneration) {
            onIntegrationComplete(accumulatedResult);
          }
        }, 2000);
      }
    } catch (error) {
      console.error('Integration failed:', error);
      // 显示错误信息但不自动重试
      setIntegrationResult('整合过程中出现错误，请重试。');
    } finally {
      if (!stopGeneration) {
        setIsIntegrating(false);
      }
    }
  };

  const handleStopGeneration = () => {
    setStopGeneration(true);
    setIsIntegrating(false);
    setIntegrationCompleted(false);
    setHasValidContent(false);
  };

  if (!integrationOption) {
    return (
      <div className="result-integrator">
        <h3>📊 结果整合</h3>
        <p>请选择整合方式：</p>
        <div className="integration-options">
          <button 
            onClick={() => handleOptionSelect('auto')}
            className="option-btn"
          >
            🤖 自动整合所有结果
          </button>
          <button 
            onClick={() => handleOptionSelect('custom')}
            className="option-btn"
          >
            🎯 按指定细节整合
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="result-integrator">
      <div className="integration-header">
        <h3>📊 结果整合</h3>
        {integrationOption === 'custom' && (
          <textarea
            value={customDetails}
            onChange={(e) => setCustomDetails(e.target.value)}
            placeholder="请输入整合的具体要求..."
            className="custom-details-input"
          />
        )}
      </div>

      <div className="integration-result">
        <h4>📋 整合结果</h4>
        <div className="result-content">
          {integrationResult || (
            isIntegrating ? (
              <div className="generating-indicator">
                🧠 AI正在整合所有结果...
              </div>
            ) : (
              '准备开始结果整合...'
            )
          )}
        </div>
      </div>

      <div className="integration-actions">
        {isIntegrating ? (
          <button onClick={handleStopGeneration} className="stop-btn">
            ⏹️ 停止生成
          </button>
        ) : integrationCompleted ? (
          <button 
            onClick={() => onIntegrationComplete(integrationResult)}
            className="integrate-btn"
          >
            ✅ 完成整合
          </button>
        ) : (
          <button 
            onClick={handleIntegrate}
            disabled={integrationOption === 'custom' && !customDetails.trim()}
            className="integrate-btn"
          >
            🚀 开始整合
          </button>
        )}
      </div>
    </div>
  );
};

export default ResultIntegrator;