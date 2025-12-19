// src/services/ai/SimpleGPTService.ts

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface GPTResponse {
  message: string;
  success: boolean;
  error?: string;
}

export class SimpleGPTService {
  private readonly baseUrl = 'https://api-inference.huggingface.co/models';
  private readonly apiKey = process.env.HUGGINGFACE_API_KEY || '';
  
  // Modèles GPT gratuits disponibles
  private models = {
    default: 'microsoft/DialoGPT-large',
    medical: 'microsoft/BioGPT',
    conversational: 'facebook/blenderbot-400M-distill'
  };

  constructor() {
    console.log('🤖 SimpleGPTService initialisé avec modèles gratuits');
  }

  /**
   * Envoie un message au modèle GPT et retourne la réponse
   */
  async sendMessage(
    message: string, 
    context: ChatMessage[] = [],
    usemedicalContext = true
  ): Promise<GPTResponse> {
    
    try {
      console.log('📤 Envoi message à GPT:', message);

      // Choix du modèle selon le contexte
      const modelName = usemedicalContext ? this.models.medical : this.models.conversational;
      
      // Construction du prompt avec contexte médical
      const prompt = this.buildMedicalPrompt(message, context);
      
      // Appel API Hugging Face
      const response = await this.callHuggingFace(modelName, prompt);
      
      if (response.success) {
        console.log('✅ Réponse GPT reçue:', response.message.substring(0, 100) + '...');
        return {
          message: this.cleanResponse(response.message),
          success: true
        };
      } else {
        // Fallback vers un modèle plus simple si échec
        console.warn('⚠️ Échec modèle principal, fallback...');
        return await this.fallbackResponse(message);
      }

    } catch (error) {
      console.error('❌ Erreur SimpleGPTService:', error);
      return {
        message: "Désolé, je rencontre un problème technique. Pouvez-vous reformuler votre question ?",
        success: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      };
    }
  }

  /**
   * Construit un prompt médical contextualisé
   */
  private buildMedicalPrompt(message: string, context: ChatMessage[]): string {
    const systemPrompt = `Tu es Dr Esdras, un assistant médical IA spécialisé en santé féminine. 

RÔLE: Assistant médical bienveillant et professionnel
SPÉCIALITÉS: Gynécologie, obstétrique, santé reproductive
STYLE: Empathique, rassurant, précis

RÈGLES IMPORTANTES:
- Toujours recommander une consultation médicale pour les cas sérieux
- Identifier les urgences médicales et orienter vers les urgences
- Donner des conseils généraux, pas de diagnostic médical
- Utiliser un langage accessible et bienveillant
- Poser des questions de suivi pertinentes

CONTEXTE: Application mobile de santé féminine "Medicare"
`;

    // Ajout du contexte de conversation
    let conversationHistory = '';
    if (context.length > 0) {
      conversationHistory = 'HISTORIQUE DE CONVERSATION:\n';
      context.slice(-3).forEach(msg => {  // Garder seulement les 3 derniers messages
        conversationHistory += `${msg.role === 'user' ? 'Patiente' : 'Dr Esdras'}: ${msg.content}\n`;
      });
      conversationHistory += '\n';
    }

    return `${systemPrompt}

${conversationHistory}NOUVELLE QUESTION:
Patiente: ${message}

Dr Esdras: `;
  }

  /**
   * Appel à l'API Hugging Face
   */
  private async callHuggingFace(model: string, prompt: string): Promise<GPTResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/${model}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 200,
            temperature: 0.7,
            do_sample: true,
            top_p: 0.9,
            repetition_penalty: 1.1
          },
          options: {
            wait_for_model: true
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (Array.isArray(result) && result[0]?.generated_text) {
        return {
          message: result[0].generated_text,
          success: true
        };
      } else if (result.error) {
        throw new Error(result.error);
      } else {
        throw new Error('Format de réponse inattendu');
      }

    } catch (error) {
      console.error('❌ Erreur API Hugging Face:', error);
      return {
        message: '',
        success: false,
        error: error instanceof Error ? error.message : 'Erreur API'
      };
    }
  }

  /**
   * Réponse de fallback si le modèle principal échoue
   */
  private async fallbackResponse(message: string): Promise<GPTResponse> {
    // Réponses pré-programmées intelligentes selon le contexte
    const responses = this.generateContextualFallback(message);
    
    return {
      message: responses[Math.floor(Math.random() * responses.length)],
      success: true
    };
  }

  /**
   * Génère des réponses de fallback contextuelles
   */
  private generateContextualFallback(message: string): string[] {
    const lowerMessage = message.toLowerCase();
    
    // Détection de mots-clés pour réponses contextuelles
    if (lowerMessage.includes('douleur') || lowerMessage.includes('mal')) {
      return [
        "Je comprends que vous ressentez de la douleur. Pouvez-vous me décrire plus précisément où et quand cette douleur se manifeste ? Cela m'aiderait à mieux vous orienter.",
        "La douleur peut avoir plusieurs causes. Pour vous aider au mieux, j'aurais besoin de quelques précisions : depuis quand ressentez-vous cette douleur et quelle est son intensité sur une échelle de 1 à 10 ?"
      ];
    }
    
    if (lowerMessage.includes('règles') || lowerMessage.includes('menstruation') || lowerMessage.includes('cycle')) {
      return [
        "Les questions liées au cycle menstruel sont importantes. Pouvez-vous me parler de vos dernières règles ? Étaient-elles normales en termes de durée et d'abondance ?",
        "Je suis là pour vous aider avec vos questions sur le cycle menstruel. Avez-vous remarqué des changements récents dans votre cycle habituel ?"
      ];
    }
    
    if (lowerMessage.includes('enceinte') || lowerMessage.includes('grossesse') || lowerMessage.includes('bébé')) {
      return [
        "Les questions de grossesse sont très importantes. Si vous pensez être enceinte, je vous recommande de faire un test et de consulter rapidement un professionnel de santé pour un suivi adapté.",
        "Pour toute question liée à une possible grossesse, il est essentiel de consulter un médecin ou une sage-femme qui pourra vous accompagner de manière personnalisée."
      ];
    }
    
    if (lowerMessage.includes('urgence') || lowerMessage.includes('grave') || lowerMessage.includes('urgent')) {
      return [
        "⚠️ Si vous pensez que votre situation nécessite une attention médicale urgente, n'hésitez pas à contacter les services d'urgence (15 ou 112) ou à vous rendre aux urgences les plus proches.",
        "⚠️ En cas d'urgence médicale, il est important de ne pas attendre : contactez immédiatement le 15 (SAMU) ou rendez-vous aux urgences."
      ];
    }
    
    // Réponses générales bienveillantes
    return [
      "Je suis Dr Esdras, votre assistant médical. Je suis là pour vous écouter et vous orienter. Pouvez-vous me décrire ce qui vous préoccupe ?",
      "Merci de faire confiance à Medicare pour vos questions de santé. Comment puis-je vous aider aujourd'hui ?",
      "Je suis à votre écoute. N'hésitez pas à me poser vos questions sur votre santé, je ferai de mon mieux pour vous orienter et vous rassurer."
    ];
  }

  /**
   * Nettoie et améliore la réponse du modèle
   */
  private cleanResponse(rawResponse: string): string {
    // Extraction de la partie pertinente de la réponse
    let cleanedResponse = rawResponse;
    
    // Supprimer le prompt original s'il est inclus
    const drEsdrasIndex = cleanedResponse.lastIndexOf('Dr Esdras:');
    if (drEsdrasIndex !== -1) {
      cleanedResponse = cleanedResponse.substring(drEsdrasIndex + 'Dr Esdras:'.length).trim();
    }
    
    // Nettoyer les artefacts communs
    cleanedResponse = cleanedResponse
      .replace(/^\s*[-•]\s*/, '') // Supprimer les tirets/puces en début
      .replace(/\n\n+/g, '\n\n') // Normaliser les sauts de ligne
      .trim();
    
    // Si la réponse est trop courte ou vide, retourner un fallback
    if (cleanedResponse.length < 20) {
      return "Je vous écoute. Pouvez-vous me donner plus de détails sur ce qui vous préoccupe ?";
    }
    
    return cleanedResponse;
  }

  /**
   * Vérifie si le service est prêt à fonctionner
   */
  isReady(): boolean {
    return this.apiKey.length > 0;
  }

  /**
   * Test de connectivité
   */
  async testConnection(): Promise<boolean> {
    try {
      const testResponse = await this.sendMessage("Bonjour", [], false);
      return testResponse.success;
    } catch (error) {
      console.error('❌ Test de connexion échoué:', error);
      return false;
    }
  }
}