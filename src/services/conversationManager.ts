import { v4 as uuidv4 } from 'uuid';
import { Conversation, Message, Task, ModelConfig } from '../types';
import { APP_CONFIG, DEFAULT_MODEL_CONFIG } from '../config';

class ConversationManager {
  private conversations: Conversation[] = [];
  private currentConversationId: string | null = null;
  private modelConfig: ModelConfig = DEFAULT_MODEL_CONFIG;

  createConversation(title: string): string {
    const id = uuidv4();
    const conversation: Conversation = {
      id,
      title,
      messages: [],
      tasks: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.conversations.push(conversation);
    this.currentConversationId = id;
    this.saveToStorage();
    return id;
  }

  getCurrentConversation(): Conversation | null {
    if (!this.currentConversationId) return null;
    return this.conversations.find(c => c.id === this.currentConversationId) || null;
  }

  addMessage(message: Omit<Message, 'id' | 'timestamp'>): string {
    const conversation = this.getCurrentConversation();
    if (!conversation) {
      throw new Error('No active conversation');
    }

    const id = uuidv4();
    const newMessage: Message = {
      ...message,
      id,
      timestamp: new Date()
    };

    conversation.messages.push(newMessage);
    conversation.updatedAt = new Date();
    this.saveToStorage();
    return id;
  }

  addTask(task: Omit<Task, 'id' | 'status'>): string {
    const conversation = this.getCurrentConversation();
    if (!conversation) {
      throw new Error('No active conversation');
    }

    const id = uuidv4();
    const newTask: Task = {
      ...task,
      id,
      status: 'pending'
    };

    conversation.tasks.push(newTask);
    conversation.updatedAt = new Date();
    this.saveToStorage();
    return id;
  }

  updateTaskStatus(taskId: string, status: Task['status'], result?: string): void {
    const conversation = this.getCurrentConversation();
    if (!conversation) return;

    const task = conversation.tasks.find(t => t.id === taskId);
    if (task) {
      task.status = status;
      if (result !== undefined) {
        task.result = result;
      }
      conversation.updatedAt = new Date();
      this.saveToStorage();
    }
  }

  getAllConversations(): Conversation[] {
    return [...this.conversations];
  }

  loadConversation(id: string): boolean {
    const conversation = this.conversations.find(c => c.id === id);
    if (conversation) {
      this.currentConversationId = id;
      return true;
    }
    return false;
  }

  deleteConversation(id: string): boolean {
    const index = this.conversations.findIndex(c => c.id === id);
    if (index !== -1) {
      this.conversations.splice(index, 1);
      if (this.currentConversationId === id) {
        this.currentConversationId = null;
      }
      this.saveToStorage();
      return true;
    }
    return false;
  }

  renameConversation(id: string, newTitle: string): boolean {
    const conversation = this.conversations.find(c => c.id === id);
    if (conversation) {
      conversation.title = newTitle;
      conversation.updatedAt = new Date();
      this.saveToStorage();
      return true;
    }
    return false;
  }

  searchConversations(keyword: string): Conversation[] {
    const lowerKeyword = keyword.toLowerCase();
    return this.conversations.filter(conv => 
      conv.title.toLowerCase().includes(lowerKeyword) ||
      conv.messages.some(msg => msg.content.toLowerCase().includes(lowerKeyword))
    );
  }

  // 模型配置管理
  getModelConfig(): ModelConfig {
    return this.modelConfig;
  }

  setModelConfig(config: ModelConfig): void {
    this.modelConfig = config;
    this.saveModelConfig();
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.CONVERSATIONS, JSON.stringify(this.conversations));
      if (this.currentConversationId) {
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.CURRENT_CONVERSATION, this.currentConversationId);
      }
    } catch (error) {
      console.error('Failed to save conversations to storage:', error);
    }
  }

  private saveModelConfig(): void {
    try {
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.MODEL_CONFIG, JSON.stringify(this.modelConfig));
    } catch (error) {
      console.error('Failed to save model config to storage:', error);
    }
  }

  loadFromStorage(): void {
    try {
      // 加载对话历史
      const stored = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.CONVERSATIONS);
      if (stored) {
        this.conversations = JSON.parse(stored).map((conv: any) => ({
          ...conv,
          createdAt: new Date(conv.createdAt),
          updatedAt: new Date(conv.updatedAt),
          messages: conv.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }));
      }

      const currentId = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.CURRENT_CONVERSATION);
      if (currentId && this.conversations.some(c => c.id === currentId)) {
        this.currentConversationId = currentId;
      }

      // 加载模型配置
      const storedConfig = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.MODEL_CONFIG);
      if (storedConfig) {
        this.modelConfig = JSON.parse(storedConfig);
      }
    } catch (error) {
      console.error('Failed to load from storage:', error);
    }
  }
}

export default ConversationManager;