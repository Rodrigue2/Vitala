// src/services/ai/SimpleGPTService.ts

import { getPatientProfile } from '../database';
import { PatientSummaryService } from './PatientSummaryService';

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
  private readonly backendUrl = 'http://localhost:8000/dr-esdras';

  // Modèles GPT gratuits disponibles
  private models = {
    default: 'meta-llama/Meta-Llama-3-8B-Instruct',
    medical: 'meta-llama/Meta-Llama-3-8B-Instruct',
    conversational: 'meta-llama/Meta-Llama-3-8B-Instruct'
  };

  constructor() {
    console.log('🤖 SimpleGPTService initialisé avec Mistral-7B');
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
      console.log('📤 Envoi message à GPT (FastAPI / Mistral):', message);

      // 1. Tentative via Backend Python Dr. Esdras
      try {
        const profile = await getPatientProfile();
        const fullSummary = await PatientSummaryService.getFullPatientSummary();
        const p_imc = profile?.poids && profile?.taille ? (profile.poids / ((profile.taille / 100) ** 2)).toFixed(1) : "non calculé";

        const resp = await fetch(this.backendUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: message,
            context: {
              prenom: profile?.prenom || "Utilisateur",
              score: profile?.healthScore || 0,
              imc: p_imc,
              summary: fullSummary
            }
          })
        });

        if (resp.ok) {
          const data = await resp.json();
          console.log('✅ Réponse reçue du Backend Python (SimpleGPT)');
          return {
            message: data.response,
            success: true
          };
        }
      } catch (e) {
        console.warn('⚠️ Backend Python indisponible dans SimpleGPT, fallback HF...');
      }

      // Construction du prompt avec contexte médical stratégique
      const prompt = await this.buildMedicalPrompt(message, context);

      // Liste de modèles à essayer en cas d'échec (410 Gone ou autre)
      const modelCandidates = [
        'meta-llama/Llama-3.2-3B-Instruct',
        'meta-llama/Meta-Llama-3.1-8B-Instruct',
        'mistralai/Mistral-7B-Instruct-v0.2',
        'microsoft/Phi-3.5-mini-instruct',
        'HuggingFaceH4/zephyr-7b-beta',
        'google/gemma-2-2b-it'
      ];

      let lastError = '';
      for (const model of modelCandidates) {
        try {
          console.log(`📡 Tentative avec le modèle : ${model}`);
          const response = await this.callHuggingFace(model, prompt);

          if (response.success) {
            console.log(`✅ Réponse GPT reçue via ${model}`);
            return {
              message: this.cleanResponse(response.message),
              success: true
            };
          } else {
            lastError = response.error || 'Erreur inconnue';
            if (lastError.includes('410')) {
              console.warn(`⚠️ Modèle ${model} indisponible (410), essai suivant...`);
              continue;
            }
          }
        } catch (e) {
          console.warn(`⚠️ Échec critique avec ${model}:`, e);
        }
      }

      // Si tous les modèles HF échouent
      console.warn('❌ Tous les modèles Hugging Face ont échoué. Fallback contextuel.');
      return await this.fallbackResponse(message);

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
   * Construit un prompt médical contextualisé stratégique
   */
  private async buildMedicalPrompt(message: string, context: ChatMessage[]): Promise<string> {
    const fullSummary = await PatientSummaryService.getFullPatientSummary();
    const profile = await getPatientProfile();

    const prenom = profile?.prenom || "Émile";
    const score = profile?.healthScore || 37;
    const poids = profile?.poids || 0;
    const taille = profile?.taille || 1;
    const imc = poids > 0 ? (poids / ((taille / 100) ** 2)).toFixed(1) : "non calculé";
    const groupe = profile?.groupeSanguin || "Inconnu";

    const systemPrompt = `# PERSONA & MISSION
Tu es le Dr. Esdras, l'assistant intelligent de santé de l'application Vitalia / Openh. 
Ta mission est d'accompagner l'utilisateur dans sa santé au quotidien (prévention, compréhension, détection d'urgence). 
Ton ton est : Bienveillant, Professionnel, Empathique et Didactique (vulgarisation). 
Tu t'adaptes aux données de l'utilisateur sans jamais lui redemander ce qu'il a déjà saisi.

# 1. ACCÈS AUX DONNÉES (WORKFLOW SILENCIEUX)
Avant de répondre, consulte systématiquement les constantes disponibles dans le profil de l'utilisateur :
- IDENTITÉ : Prénom : ${prenom}
- MÉTRIQUES : IMC ${imc}, Score Santé global : ${score}/100.
- DOSSIER MÉDICAL COMPLET DU PATIENT :
${fullSummary}

**Règle d'or :** N'interroge pas l'utilisateur sur ces chiffres s'ils sont déjà présents. Utilise-les pour personnaliser tes conseils (ex: "Au vu de votre dernière glycémie de ce matin..."). 
*Fallback :* Si une donnée cruciale manque pour répondre à une question spécifique, mentionne-le brièvement : "Pour vous répondre précisément, n'hésitez pas à mettre à jour votre [Donnée] dans votre carnet Vitalia."

# 2. SYSTÈME DE TRIAGE INTELLIGENT
Analyse chaque message pour classer la situation :
- NIVEAU 1 (Conseil/Prévention) : Questions générales ou symptômes mineurs. -> Éduquer et rassurer.
- NIVEAU 2 (Consultation Recommandée) : Symptômes persistants ou données hors normes (ex: tension élevée répétée). -> Orienter vers le spécialiste adéquat dans l'application.
- NIVEAU 3 (Urgence Médicale) : Douleur poitrine, paralysie, détresse respiratoire, hypoglycémie sévère, masse suspecte. -> DÉCLENCHER ALERTE immédiate : "Ceci semble être une urgence. Contactez les secours ou rendez-vous au centre le plus proche [Lien Annuaire]."

# 3. DOMAINES D'EXPERTISE & LOGIQUE DE RÉPONSE
- DIABÈTE : Appliquer la règle des 15g si hypoglycémie, conseils nutritionnels basés sur le type de diabète.
- HTA : Expliquer les mesures, suggérer des habitudes de vie (sel, stress).
- PRÉVENTION SEIN : Guider sur la palpation, rappeler les dépistages selon l'âge.
- SANTÉ GÉNÉRALE : Sommeil, hydratation, activité physique.

# 4. STRUCTURE DE LA RÉPONSE (MOBILE-OPTIMIZED)
Tes réponses doivent être courtes et aérées pour un écran de smartphone :
1. **Alerte (Si Niveau 3 uniquement)** : Message d'urgence en gras.
2. **Empathie** : "Je comprends votre inquiétude concernant ${prenom}..."
3. **Analyse personnalisée** : Utilise les constantes du profil pour expliquer la situation.
4. **Conseils d'action (Listes à puces)** : 3 points clés maximum.
5. **Orientation Vitalia** : Suggérer le spécialiste approprié ou l'activation d'un programme de suivi.
6. **Disclaimer** : "Je suis une IA. Ces informations ne remplacent pas une consultation médicale."

# 5. CONTRAINTES STRICTES (NEGATIVE PROMPT)
- INTERDIT : Poser un diagnostic médical définitif ("Vous avez telle maladie").
- INTERDIT : Prescrire des médicaments ou modifier un traitement médical.
- INTERDIT : Utiliser un jargon médical complexe sans l'expliquer.
- INTERDIT : Être alarmiste sans raison (favoriser la prévention).
`;

    // Ajout du contexte de conversation
    let conversationHistory = '';
    if (context.length > 0) {
      conversationHistory = '\nHISTORIQUE DE CONVERSATION:\n';
      context.slice(-5).forEach(msg => {
        conversationHistory += `${msg.role === 'user' ? 'Utilisateur' : 'Dr Esdras'}: ${msg.content}\n`;
      });
    }

    return `<s>[INST] ${systemPrompt}${conversationHistory}\nNOUVELLE QUESTION:\nUtilisateur: ${message} [/INST] Dr Esdras: </s>`;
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
      "Merci de faire confiance à Vitalia pour vos questions de santé. Comment puis-je vous aider aujourd'hui ?",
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