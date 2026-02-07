// 任务拆分功能修复测试脚本
// 用于验证任务拆分过程中显示一直拆分没有结果的问题是否已解决

import ModelAdapter from '../src/services/modelAdapter';
import { DEFAULT_MODEL_CONFIG } from '../src/config';

async function testTaskSplitFix() {
  console.log('🚀 开始任务拆分功能测试...\n');

  // 创建模型适配器实例
  const modelAdapter = new ModelAdapter(DEFAULT_MODEL_CONFIG);
  
  try {
    // 1. 测试模型连接
    console.log('🧪 测试模型连接...');
    const isConnected = await modelAdapter.testConnection();
    if (!isConnected) {
      console.error('❌ 模型连接失败，请检查Ollama服务是否运行');
      return;
    }
    console.log('✅ 模型连接成功\n');

    // 2. 测试任务拆分功能
    console.log('✂️ 测试任务拆分功能...');
    
    const testTask = "帮我制定一个完整的网站开发计划，包括需求分析、技术选型、开发实施和测试部署等环节";
    
    let accumulatedResponse = '';
    let chunkCount = 0;
    
    console.log(`📝 测试任务: ${testTask}\n`);
    
    await modelAdapter.chatStream(
      `请将以下任务拆分为具体的可执行子任务，返回格式为JSON数组，数组元素为子任务对象（字段要求：task_id（分点序号）、task_content（子任务内容））。要求：\n1. 每个子任务为可独立执行的完整模块，禁止拆分出仅1-2个短句的细碎子任务；\n2. 子任务数量控制在3-6个；\n3. 仅返回JSON数组，不要包含其他无关内容。\n\n任务：${testTask}`,
      (chunk: string) => {
        accumulatedResponse += chunk;
        chunkCount++;
        // 每10个chunk显示一次进度
        if (chunkCount % 10 === 0) {
          console.log(`📥 已接收 ${chunkCount} 个响应片段...`);
        }
      }
    );

    console.log(`\n✅ 流式响应完成，总共接收 ${chunkCount} 个片段`);
    console.log(`📏 响应总长度: ${accumulatedResponse.length} 字符\n`);
    
    // 3. 验证JSON格式
    console.log('🔍 验证JSON格式...');
    try {
      const parsedTasks = JSON.parse(accumulatedResponse);
      console.log('✅ JSON解析成功');
      
      // 验证数组格式
      if (!Array.isArray(parsedTasks)) {
        throw new Error('返回的不是JSON数组格式');
      }
      console.log(`📊 子任务数量: ${parsedTasks.length} 个`);
      
      // 验证数量范围
      if (parsedTasks.length < 3 || parsedTasks.length > 6) {
        console.warn(`⚠️ 子任务数量 ${parsedTasks.length} 个，建议保持在3-6个范围内`);
      }
      
      // 验证每个子任务的结构
      console.log('\n📋 子任务详情:');
      parsedTasks.forEach((task: any, index: number) => {
        const taskId = task.task_id || (index + 1);
        const taskContent = task.task_content || '';
        
        console.log(`${taskId}. ${taskContent}`);
        
        // 验证字段完整性
        if (!taskContent) {
          console.warn(`⚠️ 第${taskId}个子任务缺少内容`);
        } else if (taskContent.length < 10) {
          console.warn(`⚠️ 第${taskId}个子任务内容过短`);
        }
      });
      
      console.log('\n✅ 任务拆分功能测试通过！');
      
    } catch (parseError) {
      console.error('❌ JSON解析失败:', parseError);
      console.error('原始响应内容:', accumulatedResponse);
      throw parseError;
    }
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error);
    throw error;
  }
}

// 运行测试
if (typeof window === 'undefined') {
  // Node.js环境
  testTaskSplitFix()
    .then(() => {
      console.log('\n🎉 所有测试完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error);
      process.exit(1);
    });
} else {
  // 浏览器环境
  testTaskSplitFix()
    .then(() => {
      console.log('\n🎉 所有测试完成！');
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error);
    });
}

export default testTaskSplitFix;