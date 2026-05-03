import React, { createContext, useContext, useRef } from 'react';

interface OverlayContextType {
  showQuickNav: () => void;
}

const OverlayContext = createContext<OverlayContextType | undefined>(undefined);

export const OverlayProvider: React.FC<{ children: React.ReactNode, showFn: () => void }> = ({ children, showFn }) => {
  return (
    <OverlayContext.Provider value={{ showQuickNav: showFn }}>
      {children}
    </OverlayContext.Provider>
  );
};

export const useOverlay = () => {
  const context = useContext(OverlayContext);
  if (context === undefined) {
    throw new Error('useOverlay must be used within an OverlayProvider');
  }
  return context;
};
