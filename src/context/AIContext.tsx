// src/context/AIContext.tsx

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { MedicalAIService } from '../services/ai/MedicalAIService';

interface AIContextType {
  aiService: MedicalAIService | null;
  isAIReady: boolean;
  isAIInitialized: boolean;
  activeNotification: string | null;
  preFilledMessage: string | null;
  hasUnreadAIResponse: boolean;
  setHasUnreadAIResponse: (val: boolean) => void;
  setAIService: (service: MedicalAIService, ready: boolean) => void;
  getAIStatus: () => AIStatus;
  setNotification: (text: string, duration?: number, preFill?: string) => void;
  clearNotification: () => void;
  consumePreFilledMessage: () => string | null;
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
  const [activeNotification, setActiveNotification] = useState<string | null>(null);
  const [preFilledMessage, setPreFilledMessage] = useState<string | null>(null);
  const [hasUnreadAIResponse, setHasUnreadAIResponse] = useState(false);
  const [notificationTimer, setNotificationTimer] = useState<NodeJS.Timeout | null>(null);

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

  const setNotification = (text: string, duration: number = 5000, preFill: string | null = null) => {
    // Clear existing timer if any
    if (notificationTimer) {
      clearTimeout(notificationTimer);
    }

    setActiveNotification(text);
    if (preFill) {
      setPreFilledMessage(preFill);
    }
    setHasUnreadAIResponse(true);

    // Auto-clear notification after duration
    const timer = setTimeout(() => {
      setActiveNotification(null);
      setNotificationTimer(null);
    }, duration);

    setNotificationTimer(timer);
  };

  const clearNotification = () => {
    if (notificationTimer) {
      clearTimeout(notificationTimer);
      setNotificationTimer(null);
    }
    setActiveNotification(null);
    // Note: We don't automatically clear preFilledMessage here, 
    // it's cleared when consumed by the chat.
  };

  const consumePreFilledMessage = () => {
    const msg = preFilledMessage;
    setPreFilledMessage(null);
    return msg;
  };

  return (
    <AIContext.Provider value={{
      aiService,
      isAIReady,
      isAIInitialized,
      activeNotification,
      preFilledMessage,
      hasUnreadAIResponse,
      setHasUnreadAIResponse,
      setAIService,
      getAIStatus,
      setNotification,
      clearNotification,
      consumePreFilledMessage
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