import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PatientSummaryService } from './PatientSummaryService';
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
  private userProfileContext: string | null = null;
  private systemPrompt: string | null = null;
  private history: ChatMessage[] = [];
  private memory: { summary?: string | null; last_updated?: string | null } = { summary: null, last_updated: null };
  private userMessagesSinceMemory = 0;
  private memoryUpdateInterval = 5; // default, can be overridden by env

  constructor(opts?: OllamaServiceOptions) {
    let defaultBaseUrl = 'http://85.215.100.73:11434/api'; // Serveur distant Ollama
    if (Platform.OS === 'web' || Platform.OS === 'ios') {
      // Sur web/ios, on garde l'IP distante car 127.0.0.1 ne fonctionnerait pas pour un serveur externe
      defaultBaseUrl = 'http://85.215.100.73:11434/api';
    }

    this.baseUrl = opts?.baseUrl || (process.env.OLLAMA_API_BASE as string) || defaultBaseUrl;
    this.model = opts?.model || 'llama3:latest'; // Utilisation du modèle llama3 disponible sur le serveur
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

    // --- CHARGE LE DOSSIER MÉDICAL COMPLET DE L'UTILISATEUR ---
    try {
      this.userProfileContext = await PatientSummaryService.getFullPatientSummary();
      console.log('✅ Dossier médical injecté dans le contexte IA');
    } catch (_e) {
      console.warn('⚠️ Impossible de charger le dossier médical complet:', _e);
      // Fallback sur AsyncStorage si le nouveau service échoue
      const profileRaw = await AsyncStorage.getItem('user_profile_local');
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        this.userProfileContext = `CONTEXTE PATIENT PRINCIPAL:\n- Nom: ${p.prenom} ${p.nom}\n- Age: ${p.age} ans\n- Sexe: ${p.sexe}\n- Poids: ${p.poids}kg\n- Taille: ${p.taille}cm`;
      }
    }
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

    // Prepare messages for Ollama with Context
    let apiMessages: ChatMessage[] = [];

    // 1. Add System Prompt + User Context
    let fullSystemPrompt = this.systemPrompt || "Tu es Dr. Esdras, un assistant médical virtuel.";
    if (this.userProfileContext) {
      fullSystemPrompt += `\n\n${this.userProfileContext}`;
    }
    apiMessages.push({ role: 'system', content: fullSystemPrompt });

    // 2. Add History (excluding redundant system prompt)
    const conversationHistory = this.history.filter(m => m.role !== 'system');
    apiMessages = [...apiMessages, ...conversationHistory];

    const payload = {
      model: this.model,
      messages: apiMessages,
      stream: false
    };

    try {
      console.log(`[Ollama] Sending request to: ${this.baseUrl}/chat`);

      // Setup timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // Shorter timeout for faster fallback

      const resp = await fetch(this.baseUrl.replace(/\/+$/, '') + '/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!resp.ok) {
        throw new Error(`Ollama HTTP Error ${resp.status}`);
      }

      const jr = await resp.json();
      const assistantContent = jr?.message?.content || jr?.response || "Erreur de lecture.";

      const assistantMsg: ChatMessage = { role: 'assistant', content: assistantContent, timestamp: new Date().toISOString() };
      this.history.push(assistantMsg);
      this.persistData();
      return assistantContent;

    } catch (error) {
      console.warn('[Ollama] Failed, falling back to SimpleGPTService:', error);

      // FALLBACK TO SIMPLE GPT SERVICE
      try {
        const { SimpleGPTService } = require('./SimpleGPTService');
        const simpleGpt = new SimpleGPTService();

        // Convert history for SimpleGPT
        const simpleContext = this.history
          .filter(m => m.role !== 'system')
          .slice(-5)
          .map(m => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content,
            timestamp: new Date(m.timestamp || Date.now())
          }));

        const response = await simpleGpt.sendMessage(userText, simpleContext);

        const assistantContent = response.message;
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: assistantContent,
          timestamp: new Date().toISOString()
        };

        this.history.push(assistantMsg);
        this.persistData();

        return assistantContent;
      } catch (fallbackError) {
        console.error('[Ollama Fallback] Failed too:', fallbackError);
        const errorMsg = "Je rencontre une difficulté technique pour me connecter à mes serveurs. Veuillez vérifier votre connexion internet.";
        this.history.push({ role: 'assistant', content: errorMsg, timestamp: new Date().toISOString() });
        return errorMsg;
      }
    }
  }

  private async persistData() {
    try {
      AsyncStorage.setItem('ollama_chat_history', JSON.stringify(this.history));
    } catch (e) { }
  }

  getMemory() {
    return { ...this.memory };
  }

  async clearMemory() {
    this.memory = { summary: null, last_updated: null };
    try {
      await AsyncStorage.removeItem('ollama_memory');
    } catch (e) { }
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
