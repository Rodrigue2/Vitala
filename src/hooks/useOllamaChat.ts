import { useEffect, useState, useRef } from 'react';
import OllamaService, { ChatMessage } from '../services/ai/OllamaService';

export function useOllamaChat(opts?: { baseUrl?: string; model?: string }) {
  const serviceRef = useRef<OllamaService | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memory, setMemory] = useState<{ summary?: string | null; last_updated?: string | null } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const svc = new OllamaService({ baseUrl: opts?.baseUrl, model: opts?.model });
    serviceRef.current = svc;
    svc.init().then(() => {
      svc.startConversation(false);
      setMessages(svc.getHistory());
      try {
        setMemory(svc.getMemory());
      } catch (e) {
        // ignore
      }
    }).catch(err => {
      console.warn('useOllamaChat: init error', err);
    });
    return () => {
      serviceRef.current = null;
    };
  }, []);

  const sendMessage = async (userText: string) => {
    if (!serviceRef.current) throw new Error('Service not initialized');
    setError(null);
    setIsLoading(true);
    try {
      const assistant = await serviceRef.current.sendMessage(userText);
      const hist = serviceRef.current.getHistory();
      setMessages(hist);
      setIsLoading(false);
      return assistant;
    } catch (err: any) {
      setError(err?.message || 'Unknown error');
      setIsLoading(false);
      throw err;
    }
  };

  const resetConversation = (clearHistory = false) => {
    serviceRef.current?.startConversation(clearHistory);
    setMessages(serviceRef.current?.getHistory() || []);
  };

  const clearMemory = async () => {
    try {
      await serviceRef.current?.clearMemory();
      setMemory(serviceRef.current?.getMemory() || null);
    } catch (e) {
      // ignore
    }
  };

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    resetConversation,
    getHistory: () => serviceRef.current?.getHistory() || [],
    memory,
    clearMemory,
    getMemory: () => serviceRef.current?.getMemory()
  } as const;
}

export default useOllamaChat;
