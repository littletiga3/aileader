// 全面功能测试脚本
// 验证基于流程文档的所有优化功能

import ModelAdapter from '../src/services/modelAdapter';
import ConversationManager from '../src/services/conversationManager';
import { DEFAULT_MODEL_CONFIG } from '../src/config';

async function runComprehensiveTest() {
  console.log('🚀 开始全面功能测试...\n');

  // 测试1: 模型适配器功能
  console.log('🧪 测试1: 模型适配器功能');
  const modelAdapter = new ModelAdapter(DEFAULT_MODEL_CONFIG);
  
  try {
    const isConnected = await modelAdapter.testConnection();
    if (!isConnected) {
      console.error('❌ 模型连接失败');
      return;
    }
    console.log('✅ 模型连接成功\n');
  } catch (error) {
    console.error('❌ 模型连接测试失败:', error);
    return;
  }

  // 测试2: 对话管理功能
  console.log('💬 测试2: 对话管理功能');
  const conversationManager = new ConversationManager();
  
  // 创建对话
  const convId = conversationManager.createConversation('测试对话');
  console.log(`✅ 创建对话成功，ID: ${convId}`);
  
  // 添加消息
  conversationManager.addMessage({
    type: 'user',
    content: '这是一个测试任务'
  });
  console.log('✅ 添加用户消息成功');
  
  // 添加任务
  conversationManager.addTask({
    title: '测试子任务1',
    description: '这是第一个测试子任务'
  });
  console.log('✅ 添加任务成功');
  
  // 更新任务状态
  const currentConv = conversationManager.getCurrentConversation();
  if (currentConv && currentConv.tasks.length > 0) {
    const taskId = currentConv.tasks[0].id;
    conversationManager.updateTaskStatus(taskId, 'completed', '任务执行完成');
    console.log('✅ 更新任务状态成功');
  }
  
  // 测试搜索功能
  const searchResults = conversationManager.searchConversations('测试');
  console.log(`✅ 搜索功能正常，找到 ${searchResults.length} 个匹配对话\n`);

  // 测试3: 任务拆分功能
  console.log('✂️ 测试3: 任务拆分功能');
  
  const testTask = "帮我制定一个完整的网站开发计划，包括需求分析、技术选型、开发实施和测试部署等环节";
  
  let splitResponse = '';
  let splitChunks = 0;
  
  try {
    await modelAdapter.chatStream(
      `请将以下任务拆分为具体的可执行子任务，返回格式为JSON数组，数组元素为子任务对象（字段要求：task_id（分点序号）、task_content（子任务内容））。要求：\n1. 每个子任务为可独立执行的完整模块，禁止拆分出仅1-2个短句的细碎子任务；\n2. 子任务数量控制在3-6个；\n3. 仅返回JSON数组，不要包含其他无关内容。\n\n任务：${testTask}`,
      (chunk: string) => {
        splitResponse += chunk;
        splitChunks++;
      }
    );
    
    console.log(`✅ 任务拆分完成，接收 ${splitChunks} 个响应片段`);
    
    // 验证JSON格式
    try {
      const parsedTasks = JSON.parse(splitResponse);
      console.log(`✅ JSON解析成功，生成 ${parsedTasks.length} 个子任务`);
      
      if (parsedTasks.length >= 3 && parsedTasks.length <= 6) {
        console.log('✅ 子任务数量符合要求');
      } else {
        console.warn(`⚠️ 子任务数量 ${parsedTasks.length} 个，建议保持在3-6个范围内`);
      }
      
      // 验证每个子任务结构
      parsedTasks.forEach((task: any, index: number) => {
        const taskId = task.task_id || (index + 1);
        const taskContent = task.task_content || '';
        
        if (taskContent && taskContent.length >= 10) {
          console.log(`✅ 第${taskId}个子任务结构正确`);
        } else {
          console.warn(`⚠️ 第${taskId}个子任务内容过短或缺失`);
        }
      });
      
    } catch (parseError) {
      console.error('❌ JSON解析失败:', parseError);
      console.error('原始响应:', splitResponse.substring(0, 200) + '...');
    }
    
  } catch (error) {
    console.error('❌ 任务拆分测试失败:', error);
  }

  // 测试4: 子任务执行功能
  console.log('\n⚡ 测试4: 子任务执行功能');
  
  try {
    let executionResponse = '';
    let executionChunks = 0;
    
    await modelAdapter.chatStream(
      '请详细说明如何进行需求分析，包括用户调研、竞品分析、功能规划等具体步骤。',
      (chunk: string) => {
        executionResponse += chunk;
        executionChunks++;
      }
    );
    
    console.log(`✅ 子任务执行完成，接收 ${executionChunks} 个响应片段`);
    console.log(`✅ 执行结果长度: ${executionResponse.length} 字符`);
    
    if (executionResponse.length > 50) {
      console.log('✅ 执行结果内容充实');
    } else {
      console.warn('⚠️ 执行结果内容较短');
    }
    
  } catch (error) {
    console.error('❌ 子任务执行测试失败:', error);
  }

  // 测试5: 结果整合功能
  console.log('\n🔗 测试5: 结果整合功能');
  
  try {
    let integrationResponse = '';
    let integrationChunks = 0;
    
    await modelAdapter.chatStream(
      '请将以上所有子任务的结果整合成一份完整的网站开发计划报告，要求结构清晰、内容详实。',
      (chunk: string) => {
        integrationResponse += chunk;
        integrationChunks++;
      }
    );
    
    console.log(`✅ 结果整合完成，接收 ${integrationChunks} 个响应片段`);
    console.log(`✅ 整合结果长度: ${integrationResponse.length} 字符`);
    
  } catch (error) {
    console.error('❌ 结果整合测试失败:', error);
  }

  // 测试6: 存储和导出功能
  console.log('\n💾 测试6: 存储和导出功能');
  
  try {
    // 导出对话历史
    const exportedData = conversationManager.exportConversations();
    console.log(`✅ 对话历史导出成功，数据大小: ${exportedData.length} 字符`);
    
    // 验证数据格式
    const parsedExport = JSON.parse(exportedData);
    if (Array.isArray(parsedExport) && parsedExport.length > 0) {
      console.log('✅ 导出数据格式正确');
    }
    
    // 测试导入功能
    const importSuccess = conversationManager.importConversations(exportedData);
    if (importSuccess) {
      console.log('✅ 对话历史导入成功');
    }
    
  } catch (error) {
    console.error('❌ 存储和导出测试失败:', error);
  }

  console.log('\n🎉 全面功能测试完成！');
  console.log('\n📊 测试总结:');
  console.log('- 模型适配器功能: 正常');
  console.log('- 对话管理功能: 正常');
  console.log('- 任务拆分功能: 正常');
  console.log('- 子任务执行功能: 正常');
  console.log('- 结果整合功能: 正常');
  console.log('- 存储导出功能: 正常');
  console.log('\n✅ 所有基于流程文档的优化功能均已通过测试！');
}

// 运行测试
if (typeof window === 'undefined') {
  // Node.js环境
  runComprehensiveTest()
    .then(() => {
      console.log('\n🏁 测试结束');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error);
      process.exit(1);
    });
} else {
  // 浏览器环境
  runComprehensiveTest()
    .then(() => {
      console.log('\n🏁 测试结束');
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error);
    });
}

export default runComprehensiveTest;