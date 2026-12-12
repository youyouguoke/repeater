import React from 'react';
import { FolderOpen } from 'lucide-react';

const TopBar = ({ onOpenClick }) => {
  return (
    <div className="flex justify-between items-center p-4 bg-surface/90 backdrop-blur-sm fixed top-0 left-0 right-0 z-10 border-b border-outline-variant">
      <div className="text-xl font-bold tracking-wider text-on-surface">
        <span>Online </span>
        <span className="text-primary">Repeater</span>
      </div>
      
      <button 
        onClick={onOpenClick}
        className="p-2 rounded-full hover:bg-surface-container transition-colors"
        aria-label="Upload File"
      >
        <FolderOpen className="w-6 h-6 text-primary" />
      </button>
    </div>
  );
};

export default TopBar;
