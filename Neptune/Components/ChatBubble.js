import React, { useEffect, useState } from 'react';

export default function ChatBubble({ message, isUser, onExpire }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onExpire, 300);
    }, 5000);

    return () => clearTimeout(timer);
  }, [onExpire]);

  return (
    <div className={`
      transition-all duration-300 mb-3
      ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
    `}>
      <div className={`
        max-w-md mx-auto px-4 py-3 rounded-2xl backdrop-blur-md shadow-lg border
        ${isUser 
          ? 'bg-gradient-to-r from-blue-600/90 to-blue-700/90 text-white ml-auto border-blue-500/30' 
          : 'bg-gradient-to-r from-gray-700/90 to-gray-800/90 text-gray-100 mr-auto border-gray-600/30'
        }
      `}
      style={{ 
        textShadow: '0 0 8px rgba(255, 255, 255, 0.3)',
        boxShadow: isUser 
          ? '0 4px 20px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)' 
          : '0 4px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
      }}
      >
        <p className="text-sm leading-relaxed font-medium">{message}</p>
      </div>
    </div>
  );
}