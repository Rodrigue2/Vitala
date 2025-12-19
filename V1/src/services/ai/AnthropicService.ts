// src/services/ai/AnthropicService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export class AnthropicService {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;
  private history: ChatMessage[] = [];
  private systemPrompt: string | null = null;

  constructor(opts?: { apiKey?: string; baseUrl?: string; model?: string }) {
    this.apiKey = opts?.apiKey || (process.env.ANTHROPIC_API_KEY as string) || '';
    this.baseUrl = (opts?.baseUrl || (process.env.ANTHROPIC_BASE_URL as string) || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
    // Claude Sonnet 4.5 model id (config-driven preferred)
    this.model = opts?.model || (process.env.ANTHROPIC_MODEL as string) || 'claude-sonnet-4.5';
  }

  async init(): Promise<void> {
    // Load optional system prompt from assets
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ps = require('../../../assets/ai/prompt_system.json');
      if (ps && (ps.system_prompt || ps.prompt)) {
        this.systemPrompt = ps.system_prompt || ps.prompt;
      }
    } catch (e) {}

    // Load persisted history
    try {
      const raw = await AsyncStorage.getItem('anthropic_chat_history');
      if (raw) this.history = JSON.parse(raw) as ChatMessage[];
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
    if (!this.apiKey) throw new Error('ANTHROPIC_API_KEY manquant');

    const userMsg: ChatMessage = { role: 'user', content: userText, timestamp: new Date().toISOString() };
    this.history.push(userMsg);

    // Convert history to Anthropic message format (no system role in messages array)
    const messages = this.history
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role, content: m.content }));

    const body = {
      model: this.model,
      // Optional system prompt
      system: this.systemPrompt || undefined,
      max_tokens: 1024,
      messages
    } as any;

    const resp = await fetch(this.baseUrl + '/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(body)
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`HTTP ${resp.status}: ${txt}`);
    }

    const jr = await resp.json();
    // Anthropic returns content array with text parts
    const content = jr?.content;
    let assistantText = '';
    if (Array.isArray(content) && content.length > 0) {
      const first = content[0];
      assistantText = first?.text || '';
    } else if (jr?.output_text) {
      assistantText = jr.output_text;
    }

    const assistantMsg: ChatMessage = { role: 'assistant', content: assistantText, timestamp: new Date().toISOString() };
    this.history.push(assistantMsg);

    // Persist history
    try {
      await AsyncStorage.setItem('anthropic_chat_history', JSON.stringify(this.history));
    } catch {}

    return assistantText;
  }
}

export default AnthropicService;