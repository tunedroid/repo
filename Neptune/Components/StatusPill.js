import React from 'react';

export default function StatusPill({ status, visible }) {
  if (!visible) return null;

  const getStatusColor = () => {
    switch (status) {
      case 'listening':
        return 'bg-blue-500/80 text-white border-blue-400/50';
      case 'speaking':
        return 'bg-gradient-to-r from-blue-500 to-purple-500 text-white border-purple-400/50';
      case 'thinking':
        return 'bg-yellow-500/80 text-black border-yellow-400/50';
      default:
        return 'bg-gray-500/80 text-white border-gray-400/50';
    }
  };

  return (
    <div className={`
      px-4 py-2 rounded-full border backdrop-blur-md text-sm font-medium
      animate-float transition-all duration-300
      ${getStatusColor()}
    `}>
      {status === 'listening' && '👂 Listening...'}
      {status === 'speaking' && '🗣️ Speaking...'}
      {status === 'thinking' && '🤔 Thinking...'}
    </div>
  );
}