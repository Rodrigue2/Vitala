// src/services/ai/OllamaService.ts
import { Platform } from 'react-native';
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
    let defaultBaseUrl = 'http://10.0.2.2:11434/api';
    if (Platform.OS === 'web' || Platform.OS === 'ios') {
      defaultBaseUrl = 'http://127.0.0.1:11434/api';
    }

    this.baseUrl = opts?.baseUrl || (process.env.OLLAMA_API_BASE as string) || defaultBaseUrl;
    this.model = opts?.model || 'llama3.2:latest';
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

    // --- INJECT TOOL INSTRUCTIONS ---
    const toolInstructions = `
IMPORTANT : Tu es un agent capable d'actions. Si l'utilisateur demande une action spécifique listée ci-dessous, tu DOIS répondre UNIQUEMENT avec un bloc JSON strict (pas de texte avant/après).

ACTIONS DISPONIBLES :
1. "searchPharmacies" : Pour rechercher/trouver des pharmacies.
   Trigger: "Cherche une pharmacie", "Trouve des pharmacies à Yopougon"
   Format JSON : { "tool": "searchPharmacies", "args": { "location": "Nom de la commune ou vide" }, "response_text": "Je lance la recherche..." }

2. "sendPriceRequest" : Pour envoyer une demande de prix aux pharmacies trouvées.
   Trigger: "Envoie la demande prix", "Demande les prix"
   Format JSON : { "tool": "sendPriceRequest", "args": { "target": "all_found" }, "response_text": "J'envoie la demande de prix..." }

Si la demande n'est pas une action, réponds normalement en tant que Dr. Esdras.

NOTE IMPORTANTE SUR LES NOTIFICATIONS : Lorsque l'utilisateur n'est pas dans l'écran de chat, tu as la capacité de lui envoyer des messages courts, des rappels ou des questions simples via une bulle de notification (FAB) sur son écran. N'hésite pas à être proactif si nécessaire.
`;
    if (this.systemPrompt && !this.systemPrompt.includes('ACTIONS DISPONIBLES')) {
      this.systemPrompt += toolInstructions;
    } else if (!this.systemPrompt) {
      this.systemPrompt = "Tu es Dr. Esdras, un assistant médical virtuel." + toolInstructions;
    }
    // --------------------------------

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
    } catch (e) { }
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
      messages: this.history.map(m => ({ role: m.role, content: m.content })),
      stream: false
    };

    try {
      console.log(`[Ollama] Sending request to: ${this.baseUrl}/chat`);

      // Setup timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for llama3.2

      const resp = await fetch(this.baseUrl.replace(/\/+$/, '') + '/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!resp.ok) {
        const txt = await resp.text();
        console.error(`[Ollama] HTTP Error ${resp.status}:`, txt);
        throw new Error(`Ollama Error (${resp.status}): ${txt}`);
      }

      const jr = await resp.json();
      console.log('[Ollama] Response received:', JSON.stringify(jr).substring(0, 200));

      let assistantContent = '';
      if (jr?.message?.content) {
        assistantContent = jr.message.content;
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
        messages: [{ role: 'user', content: prompt }],
        stream: false
      };

      const resp = await fetch(this.baseUrl.replace(/\/+$/, '') + '/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) return;
      const jr = await resp.json();
      let summary = '';
      if (jr?.message?.content) {
        summary = jr.message.content;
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
