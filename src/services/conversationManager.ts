import { Conversation, Message, Task, ModelConfig } from '../types';
import { APP_CONFIG } from '../config';

class ConversationManager {
  private conversations: Conversation[] = [];
  private currentConversationId: string | null = null;
  private modelConfig: ModelConfig | null = null;

  constructor() {
    this.loadFromStorage();
  }

  // 创建新对话
  createConversation(title: string): string {
    const id = Date.now().toString();
    const newConversation: Conversation = {
      id,
      title,
      createdAt: new Date(),
      updatedAt: new Date(),
      messages: [],
      tasks: [],
      modelUsed: this.modelConfig?.model || 'unknown'
    };
    
    this.conversations.unshift(newConversation);
    this.currentConversationId = id;
    this.saveToStorage();
    
    return id;
  }

  getCurrentConversation(): Conversation | null {
    if (!this.currentConversationId) return null;
    return this.conversations.find(c => c.id === this.currentConversationId) || null;
  }

  // 添加消息到当前对话
  addMessage(message: Omit<Message, 'id' | 'timestamp'>): void {
    if (!this.currentConversationId) return;
    
    const conversation = this.conversations.find(c => c.id === this.currentConversationId);
    if (conversation) {
      const newMessage: Message = {
        id: Date.now().toString(),
        timestamp: new Date(),
        ...message
      };
      
      conversation.messages.push(newMessage);
      conversation.updatedAt = new Date();
      this.saveToStorage();
    }
  }

  // 添加任务到当前对话
  addTask(task: Omit<Task, 'id' | 'status'>): void {
    if (!this.currentConversationId) return;
    
    const conversation = this.conversations.find(c => c.id === this.currentConversationId);
    if (conversation) {
      const newTask: Task = {
        id: `task-${Date.now()}`,
        status: 'pending',
        ...task
      };
      
      conversation.tasks.push(newTask);
      conversation.updatedAt = new Date();
      this.saveToStorage();
    }
  }

  // 更新任务状态
  updateTaskStatus(taskId: string, status: Task['status'], result?: string): void {
    if (!this.currentConversationId) return;
    
    const conversation = this.conversations.find(c => c.id === this.currentConversationId);
    if (conversation) {
      const task = conversation.tasks.find(t => t.id === taskId);
      if (task) {
        task.status = status;
        if (result) {
          task.result = result;
        }
        conversation.updatedAt = new Date();
        this.saveToStorage();
      }
    }
  }

  // 获取所有对话
  getAllConversations(): Conversation[] {
    return [...this.conversations];
  }

  // 加载对话
  loadConversation(id: string): boolean {
    const conversation = this.conversations.find(c => c.id === id);
    if (conversation) {
      this.currentConversationId = id;
      // 恢复模型配置
      if (conversation.modelUsed) {
        this.modelConfig = {
          provider: 'ollama',
          baseUrl: 'http://localhost:11434',
          model: conversation.modelUsed
        };
      }
      return true;
    }
    return false;
  }

  // 重命名对话
  renameConversation(id: string, newTitle: string): void {
    const conversation = this.conversations.find(c => c.id === id);
    if (conversation) {
      conversation.title = newTitle;
      conversation.updatedAt = new Date();
      this.saveToStorage();
    }
  }

  // 删除对话
  deleteConversation(id: string): void {
    this.conversations = this.conversations.filter(c => c.id !== id);
    if (this.currentConversationId === id) {
      this.currentConversationId = null;
    }
    this.saveToStorage();
  }

  // 搜索对话
  searchConversations(keyword: string): Conversation[] {
    if (!keyword.trim()) return this.conversations;
    
    return this.conversations.filter(conv => 
      conv.title.toLowerCase().includes(keyword.toLowerCase()) ||
      conv.messages.some(msg => 
        msg.content.toLowerCase().includes(keyword.toLowerCase())
      ) ||
      conv.modelUsed?.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  // 设置模型配置
  setModelConfig(config: ModelConfig): void {
    this.modelConfig = config;
    
    // 更新当前对话的模型信息
    if (this.currentConversationId) {
      const conversation = this.conversations.find(c => c.id === this.currentConversationId);
      if (conversation) {
        conversation.modelUsed = config.model;
        this.saveToStorage();
      }
    }
  }

  // 获取模型配置
  getModelConfig(): ModelConfig {
    return this.modelConfig || {
      provider: 'ollama',
      baseUrl: 'http://localhost:11434',
      model: 'qwen3:8b'
    };
  }

  // 保存到本地存储
  private saveToStorage(): void {
    try {
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.CONVERSATIONS, JSON.stringify(this.conversations));
      if (this.currentConversationId) {
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.CURRENT_CONVERSATION, this.currentConversationId);
      }
      if (this.modelConfig) {
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.MODEL_CONFIG, JSON.stringify(this.modelConfig));
      }
    } catch (error) {
      console.error('Failed to save to storage:', error);
    }
  }

  // 从本地存储加载
  loadFromStorage(): void {
    try {
      const conversationsData = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.CONVERSATIONS);
      if (conversationsData) {
        this.conversations = JSON.parse(conversationsData);
      }
      
      const currentConvId = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.CURRENT_CONVERSATION);
      if (currentConvId) {
        this.currentConversationId = currentConvId;
      }
      
      const modelConfigData = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.MODEL_CONFIG);
      if (modelConfigData) {
        this.modelConfig = JSON.parse(modelConfigData);
      }
    } catch (error) {
      console.error('Failed to load from storage:', error);
      // 初始化默认状态
      this.conversations = [];
      this.currentConversationId = null;
      this.modelConfig = null;
    }
  }

  // 导出对话历史
  exportConversations(): string {
    return JSON.stringify(this.conversations, null, 2);
  }

  // 导入对话历史
  importConversations(jsonData: string): boolean {
    try {
      const importedConversations: Conversation[] = JSON.parse(jsonData);
      
      // 验证数据格式
      if (!Array.isArray(importedConversations)) {
        throw new Error('Invalid data format');
      }
      
      // 验证每个对话的结构
      importedConversations.forEach(conv => {
        if (!conv.id || !conv.title || !conv.createdAt || !conv.updatedAt) {
          throw new Error('Invalid conversation structure');
        }
      });
      
      this.conversations = importedConversations;
      this.saveToStorage();
      return true;
    } catch (error) {
      console.error('Failed to import conversations:', error);
      return false;
    }
  }

  // 清除所有数据
  clearAll(): void {
    this.conversations = [];
    this.currentConversationId = null;
    this.modelConfig = null;
    localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.CONVERSATIONS);
    localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.CURRENT_CONVERSATION);
    localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.MODEL_CONFIG);
  }

  // 获取当前对话ID
  getCurrentConversationId(): string | null {
    return this.currentConversationId;
  }
}

export default ConversationManager;