import React from 'react';
import { Shield } from 'lucide-react';

export default function AthenaLogo({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="group relative w-12 h-12 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-yellow-500/50 hover:scale-110"
    >
      {/* Shimmer effect on hover */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 opacity-80 group-hover:opacity-100 transition-all duration-300 group-hover:animate-pulse" />
      
      {/* Main shield */}
      <div className="relative z-10 w-full h-full rounded-full flex items-center justify-center">
        <Shield className="w-7 h-7 text-yellow-100 group-hover:text-white transition-colors duration-300" />
      </div>
      
      {/* Glow effect */}
      <div className="absolute inset-0 rounded-full bg-yellow-500/30 blur-md group-hover:bg-yellow-400/50 transition-all duration-300" />
      
      {/* Shimmer animation on hover */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-ping transition-opacity duration-300" />
    </button>
  );
}