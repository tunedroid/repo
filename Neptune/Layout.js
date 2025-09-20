import React from 'react';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <style jsx>{`
        :root {
          --neptune-bg: #0a0a0a;
          --neptune-blue: #1e40af;
          --neptune-blue-light: #60a5fa;
          --neptune-white: #ffffff;
          --neptune-gray: #1f2937;
          --neptune-gray-light: #374151;
          --neptune-red: #ef4444;
          --star-opacity: 0.6;
        }
        
        body {
          margin: 0;
          padding: 0;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          background: var(--neptune-bg);
          overflow: hidden;
        }
        
        .glass-effect {
          background: rgba(31, 41, 55, 0.8);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(96, 165, 250, 0.2);
        }

        /* Custom Scrollbar */
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(31, 41, 55, 0.1);
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(96, 165, 250, 0.3);
          border-radius: 3px;
          transition: background-color 0.2s ease;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(96, 165, 250, 0.5);
        }
        
        /* Firefox scrollbar */
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(96, 165, 250, 0.3) rgba(31, 41, 55, 0.1);
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(2deg); }
        }
        
        @keyframes pulse {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 1; }
          50% { transform: scale(1.05) rotate(1deg); opacity: 0.8; }
        }
        
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes spin-sideways {
          from { background-position-x: 0%; }
          to { background-position-x: -200%; }
        }
        
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        
        .animate-pulse-slow {
          animation: pulse 4s ease-in-out infinite;
        }
        
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }

        .animate-spin-sideways {
          animation: spin-sideways 25s linear infinite;
        }
      `}</style>
      {children}
    </div>
  );
}