import React, { useState, useRef } from 'react';
import { Mic, Send, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ChatInput({ onSendMessage, onVoiceToggle, isListening, disabled }) {
  const [message, setMessage] = useState('');
  const inputRef = useRef();

  const handleSend = () => {
    if (message.trim()) {
      onSendMessage(message, 'text');
      setMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleVoiceClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onVoiceToggle();
  };

  return (
    <div className="flex items-center justify-center">
      <div className="flex items-center gap-3 w-full max-w-md">
        <Button
          onClick={handleVoiceClick}
          size="icon"
          className={`
            w-10 h-10 rounded-lg transition-all duration-300
            bg-gray-800/50 border border-gray-600/50
            hover:bg-gray-700/60
            ${isListening ? 'text-red-400' : 'text-blue-300'}
          `}
          disabled={disabled}
        >
          {isListening ? (
            <MicOff className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </Button>

        <div className="flex-1 relative">
          <Input
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Message Neptune..."
            className="
              w-full h-10 bg-gray-800/50 border-gray-600/50 text-white placeholder-gray-400
              rounded-lg px-4 pr-12 backdrop-blur-md text-sm
              focus:bg-gray-800/70 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20
              transition-all duration-300
            "
            disabled={disabled}
          />
          
          <Button
            onClick={handleSend}
            size="icon"
            className="
              absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md
              bg-gradient-to-r from-blue-500 to-blue-800 hover:from-blue-600 hover:to-blue-900
              text-white transition-all duration-300 hover:scale-105
            "
            disabled={!message.trim() || disabled}
          >
            <Send className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}