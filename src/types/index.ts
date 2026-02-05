export interface Message {
  id: string;
  type: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  result?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  tasks: Task[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ModelConfig {
  provider: 'ollama' | 'openai' | 'custom';
  baseUrl: string;
  model: string;
  apiKey?: string;
}

export interface ExportFormat {
  type: 'markdown' | 'text' | 'pdf';
  content: string;
  filename: string;
}