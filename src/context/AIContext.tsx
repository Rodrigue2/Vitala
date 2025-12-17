// src/context/AIContext.tsx

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { MedicalAIService } from '../services/ai/MedicalAIService';

interface AIContextType {
  aiService: MedicalAIService | null;
  isAIReady: boolean;
  isAIInitialized: boolean;
  setAIService: (service: MedicalAIService, ready: boolean) => void;
  getAIStatus: () => AIStatus;
}

interface AIStatus {
  isReady: boolean;
  isInitialized: boolean;
  canChat: boolean;
  mode: 'full' | 'fallback' | 'disabled';
}

const AIContext = createContext<AIContextType | undefined>(undefined);

export const AIProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [aiService, setAIServiceState] = useState<MedicalAIService | null>(null);
  const [isAIReady, setIsAIReady] = useState(false);
  const [isAIInitialized, setIsAIInitialized] = useState(false);

  const setAIService = (service: MedicalAIService, ready: boolean) => {
    setAIServiceState(service);
    setIsAIReady(ready);
    setIsAIInitialized(true);
    
    console.log(`✅ AI Context mis à jour - Service: ${!!service}, Ready: ${ready}`);
  };

  const getAIStatus = (): AIStatus => {
    return {
      isReady: isAIReady,
      isInitialized: isAIInitialized,
      canChat: isAIInitialized && !!aiService,
      mode: isAIReady ? 'full' : isAIInitialized ? 'fallback' : 'disabled'
    };
  };

  return (
    <AIContext.Provider value={{
      aiService,
      isAIReady,
      isAIInitialized,
      setAIService,
      getAIStatus
    }}>
      {children}
    </AIContext.Provider>
  );
};

export const useAI = () => {
  const context = useContext(AIContext);
  if (context === undefined) {
    throw new Error('useAI must be used within an AIProvider');
  }
  return context;
};