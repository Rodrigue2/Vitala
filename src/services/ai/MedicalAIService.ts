import { Platform } from 'react-native';
import { HfInference } from '@huggingface/inference';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OpenAI } from 'openai';
import { AIModelManager } from './AIModelManager';
import {
  getPatientProfile,
  createFullPatientProfile,
  updateHealthScore,
  updateMedicalProfile,
  getNotifications,
  saveEmergencyAlert
} from '../database';
import { TreatmentService } from '../TreatmentService';
import { PatientSummaryService } from './PatientSummaryService';

export interface MedicalContext {
  age?: number;
  gender?: 'Homme' | 'Femme';
  symptoms?: string[];
  medicalHistory?: string[];
  currentMedications?: string[];
  allergies?: string[];
  urgencyLevel?: 'low' | 'medium' | 'high' | 'emergency';
}

export interface AIResponse {
  message: string;
  confidence: number;
  urgencyDetected: boolean;
  recommendedAction?: string;
  followUpQuestions?: string[];
  riskLevel: 'low' | 'medium' | 'high';
}

export class MedicalAIService {
  private hf: HfInference;
  private openai: OpenAI;
  private isInitialized = false;
  private isModelLoaded = false;
  private modelManager: AIModelManager;
  private backendUrl = Platform.OS === 'android' ? 'http://10.0.2.2:8000/dr-esdras' : 'http://localhost:8000/dr-esdras';

  constructor() {
    // Initialize model manager with embedded assets
    this.modelManager = new AIModelManager();

    // Initialize Hugging Face
    this.hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

    // Initialize OpenAI as fallback
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Initialise le service IA avec les modèles embarqués
   */
  async initialize(): Promise<void> {
    try {
      console.log('🤖 Initialisation du service IA médical...');

      // Initialiser les modèles embarqués
      const modelsReady = await this.modelManager.initializeEmbeddedModels();
      if (!modelsReady) {
        throw new Error('Impossible d\'initialiser les modèles embarqués');
      }

      // Vérifier si les modèles sont prêts
      const modelStats = await this.modelManager.getModelsStats();
      console.log(`📊 ${modelStats.availableModels} modèles IA disponibles (${modelStats.totalSize}MB embarqués)`);

      this.isInitialized = true;
      this.isModelLoaded = true;
      console.log('✅ Service IA médical initialisé avec succès');

    } catch (error) {
      console.error('❌ Erreur initialisation IA:', error);
      this.isInitialized = false;
      this.isModelLoaded = false;
      throw error;
    }
  }

  /**
   * Vérifie si le service est initialisé et prêt
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Teste la connexion avec Hugging Face
   */
  private async testHuggingFaceConnection(): Promise<void> {
    try {
      const testResponse = await this.hf.textGeneration({
        model: 'gpt2',
        inputs: 'Test connection',
        parameters: {
          max_new_tokens: 10,
          temperature: 0.1,
        }
      });
      console.log('✅ Connexion Hugging Face OK');
    } catch (error) {
      console.warn('⚠️ Hugging Face non disponible, fallback OpenAI');
      throw error;
    }
  }

  /**
   * Précharge le modèle médical
   */
  private async preloadMedicalModel(): Promise<void> {
    try {
      // Utilisation d'un modèle plus moderne et maintenu
      const modelName = 'meta-llama/Meta-Llama-3-8B-Instruct';

      console.log(`📥 Vérification du modèle: ${modelName}`);

      // Test léger
      const testPrompt = "Hello";

      const response = await this.hf.textGeneration({
        model: modelName,
        inputs: testPrompt,
        parameters: {
          max_new_tokens: 50,
          temperature: 0.7,
          do_sample: true,
          pad_token_id: 50256
        }
      });

      // Sauvegarder en cache
      await AsyncStorage.setItem('medical_model_cache', JSON.stringify({
        modelName,
        timestamp: Date.now(),
        testResponse: response
      }));

      console.log('✅ Modèle médical préchargé et mis en cache');

    } catch (error) {
      console.error('❌ Erreur lors du préchargement:', error);
      throw error;
    }
  }

  /**
   * Analyse une question/symptôme médical avec IA
   */
  async analyzeMedicalQuery(
    userMessage: string,
    context: MedicalContext = {}
  ): Promise<AIResponse> {

    if (!this.isModelLoaded) {
      return this.getFallbackResponse(userMessage);
    }

    try {
      // 1. Essayer d'abord le nouveau backend Python Dr. Esdras
      try {
        const profile = await getPatientProfile();
        const fullSummary = await PatientSummaryService.getFullPatientSummary();
        const p_imc = profile?.poids && profile?.taille ? (profile.poids / ((profile.taille / 100) ** 2)).toFixed(1) : "non calculé";

        console.log("📡 Tentative via Backend Python Dr. Esdras...");
        const response = await fetch(this.backendUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: userMessage,
            context: {
              prenom: profile?.prenom || "Utilisateur",
              score: profile?.healthScore || 0,
              imc: p_imc,
              summary: fullSummary
            }
          })
        });

        if (response.ok) {
          const data = await response.json();
          const urgencyLevel = await this.detectUrgency(userMessage);
          console.log("✅ Réponse reçue du Backend Python");
          return {
            message: data.response,
            confidence: 0.9,
            urgencyDetected: urgencyLevel === 'high' || urgencyLevel === 'emergency',
            recommendedAction: this.getRecommendedAction(urgencyLevel, context),
            riskLevel: urgencyLevel === 'emergency' ? 'high' : (urgencyLevel === 'high' ? 'medium' : 'low')
          };
        }
      } catch (backendError) {
        console.warn("⚠️ Backend Python indisponible, passage au mode intégré:", backendError);
      }

      // Construction du prompt médical contextualisé
      const medicalPrompt = await this.buildMedicalPrompt(userMessage, context);

      // Détection d'urgence d'abord
      const urgencyLevel = await this.detectUrgency(userMessage);

      // Génération de la réponse avec IA
      const aiResponse = await this.generateMedicalResponse(medicalPrompt, context);

      // Analyse et structuration de la réponse
      return {
        message: aiResponse.text,
        confidence: aiResponse.confidence,
        urgencyDetected: urgencyLevel === 'high' || urgencyLevel === 'emergency',
        recommendedAction: this.getRecommendedAction(urgencyLevel, context),
        followUpQuestions: await this.generateFollowUpQuestions(userMessage, context),
        riskLevel: urgencyLevel === 'emergency' ? 'high' :
          urgencyLevel === 'high' ? 'medium' : 'low'
      };

    } catch (error) {
      console.error('❌ Erreur analyse IA:', error);
      return this.getFallbackResponse(userMessage);
    }
  }

  /**
   * Construit un prompt médical contextualisé
   */
  private async buildMedicalPrompt(userMessage: string, context: MedicalContext): Promise<string> {
    const fullSummary = await PatientSummaryService.getFullPatientSummary();
    const profile = await getPatientProfile();

    const prenom = profile?.prenom || "Émile";
    const score = profile?.healthScore || 37;
    const poids = profile?.poids || 0;
    const taille = profile?.taille || 1;
    const imc = poids > 0 ? (poids / ((taille / 100) ** 2)).toFixed(1) : "non calculé";
    const groupe = profile?.groupeSanguin || "Inconnu";

    let prompt = `# PERSONA & MISSION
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

Patient: "${userMessage}"

Dr Esdras:`;

    return prompt;
  }

  /**
   * Génère une réponse médicale avec IA
   */
  private async generateMedicalResponse(
    prompt: string,
    context: MedicalContext
  ): Promise<{ text: string; confidence: number }> {

    // Liste de modèles à essayer en cas d'échec (410 Gone ou autre)
    const modelCandidates = [
      'meta-llama/Llama-3.2-3B-Instruct',
      'meta-llama/Meta-Llama-3.1-8B-Instruct',
      'mistralai/Mistral-7B-Instruct-v0.2',
      'microsoft/Phi-3.5-mini-instruct',
      'HuggingFaceH4/zephyr-7b-beta',
      'google/gemma-2-2b-it'
    ];

    for (const modelName of modelCandidates) {
      try {
        console.log(`📡 [MedicalAI] Tentative avec : ${modelName}`);

        // Essayer Hugging Face
        const response = await this.hf.textGeneration({
          model: modelName,
          inputs: prompt,
          parameters: {
            max_new_tokens: 500,
            temperature: 0.7,
            repetition_penalty: 1.2
          }
        });

        if (response && response.generated_text) {
          console.log(`✅ [MedicalAI] Réponse reçue via ${modelName}`);
          const drResponse = this.extractDoctorResponse(response.generated_text);
          return {
            text: drResponse || this.getDefaultResponse(context),
            confidence: 0.85
          };
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        if (errorMsg.includes('410')) {
          console.warn(`⚠️ [MedicalAI] Modèle ${modelName} indisponible (410), essai suivant...`);
          continue;
        }
        console.error(`❌ [MedicalAI] Erreur avec ${modelName}:`, errorMsg);
      }
    }

    console.warn('⚠️ [MedicalAI] Tous les modèles Hugging Face ont échoué, tentative fallback OpenAI...');

    // Fallback OpenAI
    try {
      if (this.openai && (this.openai as any).apiKey) {
        const completion = await this.openai.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "Tu es Dr Esdras, le Médecin IA officiel de Vitalia. Expert avec 20 ans d'expérience."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 500,
          temperature: 0.7,
        });

        return {
          text: completion.choices[0]?.message?.content || this.getDefaultResponse(context),
          confidence: 0.9
        };
      }
    } catch (openAiError) {
      console.error('❌ [MedicalAI] Fallback OpenAI aussi en erreur:', openAiError);
    }

    return {
      text: this.getDefaultResponse(context),
      confidence: 0.1
    };
  }

  /**
   * Extrait la réponse du docteur du texte généré
   */
  private extractDoctorResponse(fullText: string): string {
    const drEsdrasMatch = fullText.match(/Dr Esdras:\s*(.*?)(?:\n|$)/i);
    if (drEsdrasMatch) {
      return drEsdrasMatch[1].trim();
    }

    // Si pas de match, prendre la dernière partie après les ":"
    const lastColonMatch = fullText.split(':').pop();
    return lastColonMatch?.trim() || '';
  }

  /**
   * Détecte le niveau d'urgence dans un message
   */
  private async detectUrgency(message: string): Promise<'low' | 'medium' | 'high' | 'emergency'> {
    const emergencyKeywords = [
      'douleur thoracique', 'difficulté respirer', 'perte conscience',
      'hémorragie', 'accident', 'urgence', 'ça va très mal',
      'douleur intense', 'ne peut plus bouger', 'évanouissement'
    ];

    const highKeywords = [
      'fièvre élevée', 'vomissements', 'douleur forte',
      'saignement', 'malaise', 'vertiges importants'
    ];

    const messageLower = message.toLowerCase();

    if (emergencyKeywords.some(keyword => messageLower.includes(keyword))) {
      return 'emergency';
    }

    if (highKeywords.some(keyword => messageLower.includes(keyword))) {
      return 'high';
    }

    if (messageLower.includes('douleur') || messageLower.includes('mal')) {
      return 'medium';
    }

    return 'low';
  }

  /**
   * Génère des questions de suivi pertinentes
   */
  private async generateFollowUpQuestions(
    userMessage: string,
    context: MedicalContext
  ): Promise<string[]> {

    const questions: string[] = [];

    if (userMessage.toLowerCase().includes('douleur')) {
      questions.push('Sur une échelle de 1 à 10, comment évaluez-vous votre douleur ?');
      questions.push('Depuis quand avez-vous cette douleur ?');
      questions.push('La douleur est-elle constante ou par épisodes ?');
    }

    if (userMessage.toLowerCase().includes('fièvre')) {
      questions.push('Avez-vous pris votre température ?');
      questions.push('Avez-vous d\'autres symptômes associés ?');
    }

    if (context.gender === 'Femme' && userMessage.toLowerCase().includes('ventre')) {
      questions.push('Où êtes-vous dans votre cycle menstruel ?');
      questions.push('Avez-vous des nausées ?');
    }

    return questions.slice(0, 3); // Maximum 3 questions
  }

  /**
   * Détermine l'action recommandée selon l'urgence
   */
  private getRecommendedAction(urgencyLevel: string, context: MedicalContext): string {
    switch (urgencyLevel) {
      case 'emergency':
        return 'CONSULTATION_URGENTE';
      case 'high':
        return 'CONSULTATION_RAPIDE';
      case 'medium':
        return 'CONSULTATION_PROGRAMMEE';
      default:
        return 'SURVEILLANCE';
    }
  }

  /**
   * Réponse par défaut en cas d'erreur IA
   */
  private getDefaultResponse(context: MedicalContext): string {
    return `D’après mes connaissances médicales, il est important d’analyser vos symptômes avec attention. Je ne peux pas établir de diagnostic formel, mais je vous recommande de consulter un professionnel de santé pour une évaluation appropriée. Si vos symptômes s’aggravent ou en cas d’urgence, contactez immédiatement les services médicaux d'urgence. Souhaitez-vous préciser certains symptômes ou avez-vous d’autres questions ?`;
  }

  /**
   * Réponse de fallback quand l'IA n'est pas disponible
   */
  private getFallbackResponse(userMessage: string): AIResponse {
    return {
      message: this.getDefaultResponse({}),
      confidence: 0.3,
      urgencyDetected: userMessage.toLowerCase().includes('urgence') ||
        userMessage.toLowerCase().includes('urgent'),
      recommendedAction: 'CONSULTATION_PROGRAMMEE',
      followUpQuestions: [
        'Pouvez-vous décrire vos symptômes plus précisément ?',
        'Depuis quand ressentez-vous ces symptômes ?'
      ],
      riskLevel: 'medium'
    };
  }

  /**
   * Nettoie le cache des modèles
   */
  async clearModelCache(): Promise<void> {
    await AsyncStorage.removeItem('medical_model_cache');
    this.isModelLoaded = false;
  }
}