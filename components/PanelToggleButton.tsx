import React from 'react';
import EarthIcon from './icons/EarthIcon';

const PanelToggleButton: React.FC = () => {
  return (
    <div 
      className="fixed top-4 left-4 z-40"
      aria-label="Open AI Settings and History"
    >
      <EarthIcon className="w-14 h-14 shadow-lg cursor-pointer transition-transform duration-200 hover:scale-110" />
    </div>
  );
};

export default PanelToggleButton;