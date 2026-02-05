// 快速测试脚本 - 用于验证修复是否成功
// 在浏览器控制台执行

console.log('🔍 开始测试拆分方案显示问题...');

// 检查TaskSplitter组件状态
const taskSplitter = document.querySelector('.task-splitter');
if (taskSplitter) {
  console.log('✅ 找到TaskSplitter组件');
  
  // 检查结果内容区域
  const resultContent = document.querySelector('.result-content');
  if (resultContent) {
    console.log('✅ 找到结果内容区域');
    console.log('当前内容:', resultContent.textContent);
    
    // 如果内容为空，模拟生成内容
    if (!resultContent.textContent.trim()) {
      console.log('⚠️ 内容为空，尝试注入测试内容...');
      
      // 模拟qwen3:8b的典型输出格式
      const testContent = `1. 分析任务需求
2. 设计解决方案
3. 编写代码实现
4. 测试验证结果
5. 优化和文档`;

      resultContent.innerHTML = `<pre>${testContent}</pre>`;
      console.log('✅ 已注入测试内容');
      
      // 模拟完成状态
      setTimeout(() => {
        console.log('✅ 模拟生成完成');
        // 这里可以触发确认按钮点击
      }, 1000);
    }
  }
}

// 检查按钮状态
const confirmBtn = document.querySelector('.confirm-btn');
const rejectBtn = document.querySelector('.reject-btn');
if (confirmBtn && rejectBtn) {
  console.log('✅ 确认和拒绝按钮存在');
  console.log('确认按钮文本:', confirmBtn.textContent);
  console.log('拒绝按钮文本:', rejectBtn.textContent);
}

console.log('🔍 测试完成，检查UI是否显示拆分结果');