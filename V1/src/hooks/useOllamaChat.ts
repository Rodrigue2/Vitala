import { useEffect, useState, useRef } from 'react';
import { Platform, ToastAndroid, Alert } from 'react-native';
import OllamaService, { ChatMessage } from '../services/ai/OllamaService';

export function useOllamaChat(opts?: { baseUrl?: string; model?: string }) {
  const serviceRef = useRef<OllamaService | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memory, setMemory] = useState<{ summary?: string | null; last_updated?: string | null } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const defaultBaseUrl = opts?.baseUrl
      || (Platform.OS === 'android' ? 'http://10.0.2.2:11434/ollama/v1' : 'http://localhost:11434/ollama/v1');
    const svc = new OllamaService({ baseUrl: defaultBaseUrl, model: opts?.model });
    serviceRef.current = svc;
    svc.init().then(async () => {
      svc.startConversation(false);
      setMessages(svc.getHistory());
      try {
        setMemory(svc.getMemory());
      } catch (e) {
        // ignore
      }
      // Health check (best-effort): if using Ollama local, ping /api/tags on native endpoint
      try {
        const nativeUrl = defaultBaseUrl.replace('/ollama/v1', '/api/tags');
        const resp = await fetch(nativeUrl, { method: 'GET' });
        if (!resp.ok) {
          console.warn('Ollama health check failed:', resp.status);
        }
      } catch (e) {
        console.warn('Ollama health check error:', e);
        const msg = 'Ollama local non joignable. Lancez "ollama serve" et vérifiez le port 11434.';
        setError(msg);
        if (Platform.OS === 'android') {
          ToastAndroid.show(msg, ToastAndroid.LONG);
        } else {
          Alert.alert('Ollama', msg);
        }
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
