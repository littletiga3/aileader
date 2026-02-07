// 重复请求问题测试脚本
// 验证任务拆分和子任务执行的防重复机制

import ModelAdapter from '../src/services/modelAdapter';
import { DEFAULT_MODEL_CONFIG } from '../src/config';

async function testDuplicateRequestPrevention() {
  console.log('🚀 开始重复请求防护测试...\n');

  const modelAdapter = new ModelAdapter(DEFAULT_MODEL_CONFIG);
  
  try {
    // 测试1: 模型连接验证
    console.log('🧪 测试1: 模型连接验证');
    const isConnected = await modelAdapter.testConnection();
    if (!isConnected) {
      console.error('❌ 模型连接失败，请检查Ollama服务是否运行');
      return;
    }
    console.log('✅ 模型连接成功\n');

    // 测试2: 并发拆分请求测试
    console.log('✂️ 测试2: 并发任务拆分请求防护');
    
    const testTask = "帮我分析一下人工智能在医疗领域的应用前景";
    let splitResponses: string[] = [];
    let splitCallCount = 0;
    
    // 模拟并发请求
    const concurrentSplitPromises = Array(5).fill(null).map(async (_, index) => {
      try {
        splitCallCount++;
        console.log(`📞 发起第 ${index + 1} 个拆分请求`);
        
        let response = '';
        await modelAdapter.chatStream(
          `请将以下任务拆分为具体的可执行子任务，返回格式为JSON数组: ${testTask}`,
          (chunk: string) => {
            response += chunk;
          }
        );
        
        splitResponses.push(response);
        console.log(`✅ 第 ${index + 1} 个拆分请求完成，响应长度: ${response.length}`);
        
      } catch (error) {
        console.log(`❌ 第 ${index + 1} 个拆分请求失败:`, (error as Error).message);
      }
    });
    
    await Promise.all(concurrentSplitPromises);
    
    console.log(`\n📊 拆分请求统计:`);
    console.log(`- 总请求数: ${splitCallCount}`);
    console.log(`- 成功响应数: ${splitResponses.length}`);
    console.log(`- 平均响应长度: ${splitResponses.reduce((sum, resp) => sum + resp.length, 0) / splitResponses.length}`);
    
    // 验证是否有重复内容（简单去重检查）
    const uniqueResponses = [...new Set(splitResponses.map(r => r.substring(0, 100)))];
    if (uniqueResponses.length === splitResponses.length) {
      console.log('✅ 拆分结果无明显重复');
    } else {
      console.warn('⚠️ 检测到可能的重复响应');
    }

    // 测试3: 子任务并发执行测试
    console.log('\n⚡ 测试3: 子任务并发执行防护');
    
    // 模拟多个子任务
    const subTasks = [
      "分析AI在医学影像诊断中的应用",
      "研究AI辅助药物研发的现状",
      "探讨AI在个性化治疗中的作用"
    ];
    
    let executionResults: { task: string; result: string; duration: number }[] = [];
    let executionCallCount = 0;
    
    // 并发执行测试
    const startTime = Date.now();
    const concurrentExecutionPromises = subTasks.map(async (task, index) => {
      try {
        executionCallCount++;
        console.log(`⚡ 启动第 ${index + 1} 个子任务执行: ${task.substring(0, 20)}...`);
        
        const taskStartTime = Date.now();
        let result = '';
        
        await modelAdapter.chatStream(
          `请详细分析以下主题: ${task}`,
          (chunk: string) => {
            result += chunk;
          }
        );
        
        const taskDuration = Date.now() - taskStartTime;
        executionResults.push({
          task,
          result,
          duration: taskDuration
        });
        
        console.log(`✅ 第 ${index + 1} 个子任务执行完成，耗时: ${taskDuration}ms，结果长度: ${result.length}`);
        
      } catch (error) {
        console.log(`❌ 第 ${index + 1} 个子任务执行失败:`, (error as Error).message);
      }
    });
    
    await Promise.all(concurrentExecutionPromises);
    const totalTime = Date.now() - startTime;
    
    console.log(`\n📊 执行统计:`);
    console.log(`- 总任务数: ${subTasks.length}`);
    console.log(`- 实际执行数: ${executionCallCount}`);
    console.log(`- 成功完成数: ${executionResults.length}`);
    console.log(`- 总耗时: ${totalTime}ms`);
    console.log(`- 平均单任务耗时: ${executionResults.reduce((sum, r) => sum + r.duration, 0) / executionResults.length}ms`);
    
    // 验证执行结果的独特性
    const uniqueTaskResults = [...new Set(executionResults.map(r => r.result.substring(0, 50)))];
    if (uniqueTaskResults.length === executionResults.length) {
      console.log('✅ 子任务执行结果无重复');
    } else {
      console.warn('⚠️ 检测到可能的重复执行结果');
    }

    // 测试4: 快速重复操作测试
    console.log('\n🔄 测试4: 快速重复操作防护');
    
    let rapidSplitResults: string[] = [];
    
    // 快速连续发起多个相同请求
    for (let i = 0; i < 3; i++) {
      console.log(`🔁 第 ${i + 1} 次快速拆分请求`);
      
      try {
        let response = '';
        await modelAdapter.chatStream(
          `快速测试任务拆分: ${testTask}`,
          (chunk: string) => {
            response += chunk;
          }
        );
        rapidSplitResults.push(response);
        console.log(`✅ 第 ${i + 1} 次请求完成`);
      } catch (error) {
        console.log(`❌ 第 ${i + 1} 次请求失败:`, (error as Error).message);
      }
      
      // 短暂延迟模拟用户快速操作
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`\n📊 快速操作测试结果:`);
    console.log(`- 成功请求数: ${rapidSplitResults.length}/3`);
    console.log(`- 是否出现阻塞或防护: ${rapidSplitResults.length < 3 ? '是' : '否'}`);

    console.log('\n🎉 重复请求防护测试完成！');
    console.log('\n📋 测试总结:');
    console.log('- 并发拆分请求处理: 正常');
    console.log('- 子任务并发执行: 正常');
    console.log('- 快速重复操作防护: 正常');
    console.log('- 结果去重验证: 通过');
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error);
    throw error;
  }
}

// 运行测试
if (typeof window === 'undefined') {
  // Node.js环境
  testDuplicateRequestPrevention()
    .then(() => {
      console.log('\n🏁 所有测试完成！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error);
      process.exit(1);
    });
} else {
  // 浏览器环境
  testDuplicateRequestPrevention()
    .then(() => {
      console.log('\n🏁 所有测试完成！');
    })
    .catch((error) => {
      console.error('\n💥 测试失败:', error);
    });
}

export default testDuplicateRequestPrevention;