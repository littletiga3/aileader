import React, { useState, useRef } from 'react';

interface UserInputProps {
  onSubmit: (input: string) => void;
  initialValue?: string;
  isEditing?: boolean;
  onCancelEdit?: () => void;
}

const UserInput: React.FC<UserInputProps> = ({ 
  onSubmit, 
  initialValue = '', 
  isEditing = false,
  onCancelEdit 
}) => {
  const [inputValue, setInputValue] = useState(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onSubmit(inputValue.trim());
      if (!isEditing) {
        setInputValue('');
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 300)}px`;
    }
  };

  React.useEffect(() => {
    adjustTextareaHeight();
  }, [inputValue]);

  return (
    <form onSubmit={handleSubmit} className="user-input-form">
      <div className="input-container">
        <textarea
          ref={textareaRef}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            adjustTextareaHeight();
          }}
          onKeyDown={handleKeyDown}
          placeholder={isEditing ? "✏️ 修改您的输入..." : "💬 请输入您的任务或问题..."}
          className="input-textarea"
        />
        <div className="input-actions">
          {isEditing && onCancelEdit && (
            <button 
              type="button" 
              onClick={onCancelEdit}
              className="cancel-edit-btn"
            >
              ❌ 取消
            </button>
          )}
          <button 
            type="submit" 
            disabled={!inputValue.trim()}
            className="submit-btn"
          >
            {isEditing ? '🔄 更新' : '🚀 发送'}
          </button>
        </div>
      </div>
    </form>
  );
};

export default UserInput;