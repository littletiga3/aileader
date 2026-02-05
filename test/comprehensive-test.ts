// 综合测试脚本 - 验证AI应用交互流程优化
// 在浏览器控制台执行

console.log('🚀 开始综合测试 AI应用交互流程...');

// 测试步骤1: 检查核心组件是否存在
const checkCoreComponents = () => {
  console.log('\n📋 步骤1: 检查核心组件');
  
  const components = [
    { name: 'UserInput', selector: '.user-input-form' },
    { name: 'TaskSplitter', selector: '.task-splitter' },
    { name: 'SubTaskExecutor', selector: '.sub-task-executor' },
    { name: 'ResultIntegrator', selector: '.result-integrator' },
    { name: 'ExportComponent', selector: '.export-component' },
    { name: 'ModelConfigManager', selector: '.model-config-manager' },
    { name: 'ConversationSidebar', selector: '.conversations-sidebar' }
  ];
  
  components.forEach(comp => {
    const element = document.querySelector(comp.selector);
    if (element) {
      console.log(`✅ ${comp.name} 组件存在`);
    } else {
      console.log(`❌ ${comp.name} 组件缺失`);
    }
  });
};

// 测试步骤2: 检查导出功能
const checkExportFeatures = () => {
  console.log('\n📋 步骤2: 检查导出功能');
  
  // 检查导出格式选项
  const formatSelect = document.querySelector('.format-select');
  if (formatSelect) {
    console.log('✅ 导出格式选择器存在');
    
    const options = Array.from(formatSelect.querySelectorAll('option')).map(opt => opt.value);
    console.log('可用导出格式:', options);
    
    const expectedFormats = ['markdown', 'text', 'pdf'];
    expectedFormats.forEach(format => {
      if (options.includes(format)) {
        console.log(`✅ ${format} 格式选项存在`);
      } else {
        console.log(`❌ ${format} 格式选项缺失`);
      }
    });
  } else {
    console.log('❌ 导出格式选择器缺失');
  }
  
  // 检查打包导出功能
  const bundleExportBtn = document.querySelector('.export-bundle-btn');
  if (bundleExportBtn) {
    console.log('✅ 打包导出按钮存在');
  } else {
    console.log('❌ 打包导出按钮缺失');
  }
};

// 测试步骤3: 检查对话历史管理
const checkConversationManagement = () => {
  console.log('\n📋 步骤3: 检查对话历史管理');
  
  // 检查对话历史按钮
  const historyBtn = document.querySelector('.history-btn');
  if (historyBtn) {
    console.log('✅ 对话历史按钮存在');
  } else {
    console.log('❌ 对话历史按钮缺失');
  }
  
  // 模拟点击对话历史按钮
  if (historyBtn) {
    historyBtn.click();
    console.log('✅ 已点击对话历史按钮');
    
    // 检查侧边栏是否显示
    setTimeout(() => {
      const sidebar = document.querySelector('.conversations-sidebar');
      if (sidebar) {
        console.log('✅ 对话历史侧边栏显示');
        
        // 检查侧边栏功能
        const searchInput = sidebar.querySelector('.search-input');
        const exportBtn = sidebar.querySelector('.export-btn');
        
        if (searchInput) console.log('✅ 搜索功能存在');
        if (exportBtn) console.log('✅ 导出历史功能存在');
        
        // 关闭侧边栏
        const closeBtn = sidebar.querySelector('.close-btn');
        if (closeBtn) {
          closeBtn.click();
          console.log('✅ 已关闭对话历史侧边栏');
        }
      } else {
        console.log('❌ 对话历史侧边栏未显示');
      }
    }, 500);
  }
};

// 测试步骤4: 检查模型配置功能
const checkModelConfig = () => {
  console.log('\n📋 步骤4: 检查模型配置功能');
  
  const configToggle = document.querySelector('.config-toggle-btn');
  if (configToggle) {
    console.log('✅ 模型配置按钮存在');
  } else {
    console.log('❌ 模型配置按钮缺失');
  }
};

// 测试步骤5: 检查流式输出功能
const checkStreamingFeatures = () => {
  console.log('\n📋 步骤5: 检查流式输出功能');
  
  // 检查停止生成按钮
  const stopBtn = document.querySelector('.stop-btn');
  if (stopBtn) {
    console.log('✅ 停止生成按钮存在');
  } else {
    console.log('❌ 停止生成按钮缺失');
  }
};

// 测试步骤6: 检查任务拆分反馈功能
const checkTaskSplitFeedback = () => {
  console.log('\n📋 步骤6: 检查任务拆分反馈功能');
  
  const rejectBtn = document.querySelector('.reject-btn');
  if (rejectBtn) {
    console.log('✅ 拒绝修改按钮存在');
  } else {
    console.log('❌ 拒绝修改按钮缺失');
  }
};

// 测试步骤7: 检查子任务执行功能
const checkSubTaskExecution = () => {
  console.log('\n📋 步骤7: 检查子任务执行功能');
  
  const terminateBtn = document.querySelector('.terminate-btn');
  if (terminateBtn) {
    console.log('✅ 中途终止按钮存在');
  } else {
    console.log('❌ 中途终止按钮缺失');
  }
};

// 测试步骤8: 检查结果整合功能
const checkResultIntegration = () => {
  console.log('\n📋 步骤8: 检查结果整合功能');
  
  const integrationOptions = document.querySelector('.integration-options');
  if (integrationOptions) {
    console.log('✅ 整合选项存在');
  } else {
    console.log('❌ 整合选项缺失');
  }
};

// 执行所有测试
const runAllTests = () => {
  checkCoreComponents();
  checkExportFeatures();
  checkConversationManagement();
  checkModelConfig();
  checkStreamingFeatures();
  checkTaskSplitFeedback();
  checkSubTaskExecution();
  checkResultIntegration();
  
  console.log('\n🎉 综合测试完成！请检查以上测试结果，确保所有功能都正常工作。');
  console.log('\n📝 测试建议:');
  console.log('1. 手动测试完整流程: 输入任务 → 拆分 → 执行 → 整合 → 导出');
  console.log('2. 测试对话历史管理: 创建多个对话，测试搜索、重命名、删除功能');
  console.log('3. 测试模型切换: 尝试切换不同模型，验证配置是否生效');
  console.log('4. 测试流式输出: 观察拆分和执行过程中的实时生成效果');
  console.log('5. 测试导出功能: 验证Markdown、纯文本、PDF格式的导出');
};

// 执行测试
runAllTests();
