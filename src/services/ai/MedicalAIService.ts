// src/services/ai/MedicalAIService.ts

import { HfInference } from '@huggingface/inference';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OpenAI } from 'openai';
import { AIModelManager } from './AIModelManager';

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
  private modelManager: AIModelManager;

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
      console.log('✅ Service IA médical initialisé avec succès');
      
    } catch (error) {
      console.error('❌ Erreur initialisation IA:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  /**
   * Vérifie si le service est initialisé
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
      // Utilisation d'un modèle médical spécialisé ou general
      const modelName = 'microsoft/DialoGPT-medium'; // Modèle conversationnel
      
      console.log(`📥 Préchargement du modèle: ${modelName}`);
      
      // Test du modèle avec une requête simple
      const testPrompt = "Bonjour, je suis un assistant médical. Comment puis-je vous aider ?";
      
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
      // Construction du prompt médical contextualisé
      const medicalPrompt = this.buildMedicalPrompt(userMessage, context);
      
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
  private buildMedicalPrompt(userMessage: string, context: MedicalContext): string {
    let prompt = `Tu es Dr Esdras, un assistant médical IA avancé, bienveillant et professionnel. Tu analyses chaque question comme le ferait un médecin expert, en t'appuyant sur les dernières connaissances médicales. `;

    // Contexte du patient
    if (context.age) {
      prompt += `Le patient a ${context.age} ans. `;
    }
    if (context.gender) {
      prompt += `Sexe: ${context.gender}. `;
    }
    if (context.symptoms && context.symptoms.length > 0) {
      prompt += `Symptômes actuels: ${context.symptoms.join(', ')}. `;
    }
    if (context.medicalHistory && context.medicalHistory.length > 0) {
      prompt += `Antécédents: ${context.medicalHistory.join(', ')}. `;
    }

    prompt += `\n\nPatient: "${userMessage}"\n\n`;
    prompt += `Dr Esdras: Commence ta réponse par une phrase du type "D’après mes connaissances médicales..." ou "Je vais analyser vos symptômes...". Réponds de manière nuancée, empathique et professionnelle. Si c'est urgent, recommande une consultation immédiate. Propose si possible une question de suivi ou une suggestion. Limite ta réponse à 100 mots maximum.`;

    return prompt;
  }

  /**
   * Génère une réponse médicale avec IA
   */
  private async generateMedicalResponse(
    prompt: string, 
    context: MedicalContext
  ): Promise<{ text: string; confidence: number }> {
    
    try {
      // Essayer Hugging Face d'abord
      const response = await this.hf.textGeneration({
        model: 'microsoft/DialoGPT-medium',
        inputs: prompt,
        parameters: {
          max_new_tokens: 150,
          temperature: 0.7,
          do_sample: true,
          pad_token_id: 50256,
          repetition_penalty: 1.2
        }
      });

      // Extraire la réponse du Dr Esdras
      const fullText = response.generated_text || '';
      const drResponse = this.extractDoctorResponse(fullText);
      
      return {
        text: drResponse || this.getDefaultResponse(context),
        confidence: 0.8
      };

    } catch (error) {
      console.warn('⚠️ Hugging Face error, trying OpenAI fallback:', error);
      
      // Fallback OpenAI
      try {
        const completion = await this.openai.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system", 
              content: "Tu es Dr Esdras, un assistant médical IA professionnel et bienveillant. Réponds en français."
            },
            {
              role: "user", 
              content: prompt
            }
          ],
          max_tokens: 150,
          temperature: 0.7,
        });

        return {
          text: completion.choices[0]?.message?.content || this.getDefaultResponse(context),
          confidence: 0.9
        };

      } catch (openAiError) {
        console.error('❌ OpenAI aussi en erreur:', openAiError);
        throw openAiError;
      }
    }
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
   * Vérifie si le service IA est opérationnel
   */
  isReady(): boolean {
    return this.isModelLoaded;
  }

  /**
   * Nettoie le cache des modèles
   */
  async clearModelCache(): Promise<void> {
    await AsyncStorage.removeItem('medical_model_cache');
    this.modelCache.clear();
    this.isModelLoaded = false;
  }
}