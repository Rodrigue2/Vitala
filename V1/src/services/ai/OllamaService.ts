// src/services/ai/OllamaService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface OllamaServiceOptions {
  baseUrl?: string; // e.g. http://host:8080/ollama/v1
  model?: string;
}

export class OllamaService {
  private baseUrl: string;
  private model: string;
  private systemPrompt: string | null = null;
  private history: ChatMessage[] = [];
  private memory: { summary?: string | null; last_updated?: string | null } = { summary: null, last_updated: null };
  private userMessagesSinceMemory = 0;
  private memoryUpdateInterval = 5; // default, can be overridden by env

  constructor(opts?: OllamaServiceOptions) {
    // Par défaut: serveur distant (revert)
    this.baseUrl = opts?.baseUrl || (process.env.OLLAMA_API_BASE as string) || 'http://localhost:8080/ollama/v1';
    // Défaut: Llama 3.1
    this.model = opts?.model || (process.env.OLLAMA_MODEL as string) || 'llama3.1:latest';
  }

  /**
   * Initialise le service: charge le prompt système depuis les assets (si présent)
   */
  async init(): Promise<void> {
    // Try simple prompt file first
    try {
      // require will be resolved at bundling time in RN / Metro
      // try simpler path
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ps = require('../../../assets/ai/prompt_system.json');
      if (ps && (ps.system_prompt || ps.prompt)) {
        this.systemPrompt = ps.system_prompt || ps.prompt;
      }
    } catch (e) {
      // ignore
    }

    // fallback to models config
    if (!this.systemPrompt) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const cfg = require('../../../assets/ai/models/medical-models-config.json');
        const prompts = cfg?.medical_prompts || cfg?.prompts || cfg;
        if (prompts && prompts.general_consultation) {
          this.systemPrompt = prompts.general_consultation as string;
        }
      } catch (e) {
        // ignore
      }
    }

    // load persisted history (optional)
    try {
      const raw = await AsyncStorage.getItem('ollama_chat_history');
      if (raw) {
        this.history = JSON.parse(raw) as ChatMessage[];
      }
    } catch (e) {
      // ignore
    }

    // load persisted memory
    try {
      const rawm = await AsyncStorage.getItem('ollama_memory');
      if (rawm) {
        this.memory = JSON.parse(rawm) as any;
      }
    } catch (e) {
      // ignore
    }

    // allow override from env
    try {
      const envVal = (process.env.OLLAMA_MEMORY_UPDATE_INTERVAL as any) || undefined;
      if (envVal) this.memoryUpdateInterval = parseInt(envVal, 10) || this.memoryUpdateInterval;
    } catch (e) {}
  }

  startConversation(clearHistory = false) {
    if (clearHistory) this.history = [];
    if (this.systemPrompt) {
      this.history.unshift({ role: 'system', content: this.systemPrompt, timestamp: new Date().toISOString() });
    }
  }

  getHistory(): ChatMessage[] {
    return this.history.slice();
  }

  async sendMessage(userText: string): Promise<string> {
    // append user message
    const userMsg: ChatMessage = { role: 'user', content: userText, timestamp: new Date().toISOString() };
    this.history.push(userMsg);

    // build payload
    const payload = {
      model: this.model,
      messages: this.history.map(m => ({ role: m.role, content: m.content }))
    };

    try {
      const resp = await fetch(this.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${txt}`);
      }

      const jr = await resp.json();
      const choices = jr?.choices || [];
      let assistantContent = '';
      if (Array.isArray(choices) && choices.length > 0) {
        const msg = choices[0].message || { content: choices[0].text || '' };
        assistantContent = msg.content || msg.text || '';
      } else if (jr?.response) {
        assistantContent = jr.response;
      } else {
        assistantContent = JSON.stringify(jr);
      }

      const assistantMsg: ChatMessage = { role: 'assistant', content: assistantContent, timestamp: new Date().toISOString() };
      this.history.push(assistantMsg);

      // persist history asynchronously (fire-and-forget)
      try {
        AsyncStorage.setItem('ollama_chat_history', JSON.stringify(this.history));
      } catch (e) {
        // ignore
      }

      // Update memory bookkeeping and possibly trigger async memory summarization
      try {
        // increment when a user message was sent (we count above when pushing userMsg)
        this.userMessagesSinceMemory += 1;
        this.maybeUpdateMemoryAsync();
      } catch (e) {
        // ignore
      }

      return assistantContent;
    } catch (error) {
      console.error('OllamaService.sendMessage error:', error);
      throw error;
    }
  }

  getMemory() {
    return { ...this.memory };
  }

  async clearMemory() {
    this.memory = { summary: null, last_updated: null };
    try {
      await AsyncStorage.removeItem('ollama_memory');
    } catch (e) {
      // ignore
    }
  }

  private async maybeUpdateMemoryAsync() {
    if (this.userMessagesSinceMemory >= this.memoryUpdateInterval) {
      // reset counter immediately to avoid duplicate calls
      this.userMessagesSinceMemory = 0;
      // run summarization in background, don't block caller
      this.summarizeAndSaveMemory().catch(err => {
        console.warn('Failed to update memory:', err);
      });
    }
  }

  private async summarizeAndSaveMemory() {
    try {
      // build a summarization prompt using the recent history
      const lines: string[] = [];
      for (const m of this.history.slice(-80)) {
        lines.push(`[${m.role}] ${m.content}`);
      }
      const convoText = lines.join('\n');
      const prompt = `Vous êtes un assistant qui extrait les faits clés et éléments de contexte utiles pour une mémoire à long terme depuis une conversation. Résumez en 3-6 phrases utiles les informations suivantes:\n${convoText}`;

      const payload = {
        model: this.model,
        messages: [{ role: 'user', content: prompt }]
      };

      const resp = await fetch(this.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) return;
      const jr = await resp.json();
      const choices = jr?.choices || [];
      let summary = '';
      if (Array.isArray(choices) && choices.length > 0) {
        const msg = choices[0].message || { content: choices[0].text || '' };
        summary = msg.content || msg.text || '';
      } else if (jr?.response) {
        summary = jr.response;
      } else {
        summary = '';
      }

      if (summary && summary.trim().length > 0) {
        this.memory = { summary: summary.trim(), last_updated: new Date().toISOString() };
        try {
          await AsyncStorage.setItem('ollama_memory', JSON.stringify(this.memory));
        } catch (e) {
          // ignore
        }
      }
    } catch (e) {
      // ignore errors from summarization
    }
  }
}

export default OllamaService;
