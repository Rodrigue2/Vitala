// src/services/ai/AIModelManager.ts

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ModelInfo {
  name: string;
  type: string;
  huggingface_model?: string;
  provider?: string;
  model_id?: string;
  specialization: string;
  context_length: number;
  response_style: string;
  size_mb: number;
  local: boolean;
}

export interface MedicalKnowledgeBase {
  symptoms_database: {
    urgences_feminines: string[];
    symptomes_courants: string[];
    alertes_grossesse: string[];
  };
  medical_advice: {
    consultation_urgente: string[];
    consultation_rapide: string[];
    auto_soins: string[];
  };
  pregnancy_tracking: {
    [key: string]: {
      weeks: string;
      key_symptoms: string[];
      important_exams: string[];
      advice: string;
    };
  };
}

export class AIModelManager {
  private modelsConfig: any = null;
  private knowledgeBase: MedicalKnowledgeBase | null = null;

  constructor() {
    this.loadEmbeddedAssets();
  }

  /**
   * Charge les assets embarqués (configuration et base de connaissances)
   */
  private async loadEmbeddedAssets(): Promise<void> {
    try {
      // Charger la configuration des modèles embarqués
      const modelsConfigAsset = require('../../../assets/ai/models/medical-models-config.json');
      this.modelsConfig = modelsConfigAsset;
      
      // Charger la base de connaissances médicale
      const knowledgeBaseAsset = require('../../../assets/ai/models/medical-knowledge-base.json');
      this.knowledgeBase = knowledgeBaseAsset.medical_knowledge_base;
      
      console.log('✅ Assets IA embarqués chargés avec succès');
    } catch (error) {
      console.error('❌ Erreur chargement assets embarqués:', error);
    }
  }

  /**
   * Obtient la configuration des modèles médicaux embarqués
   */
  getAvailableMedicalModels(): ModelInfo[] {
    if (!this.modelsConfig?.models) {
      console.warn('⚠️ Configuration des modèles non disponible');
      return [];
    }

    return Object.values(this.modelsConfig.models) as ModelInfo[];
  }

  /**
   * Obtient les prompts médicaux configurés
   */
  getMedicalPrompts(): any {
    return this.modelsConfig?.medical_prompts || {};
  }

  /**
   * Obtient les templates de réponse
   */
  getResponseTemplates(): any {
    return this.modelsConfig?.response_templates || {};
  }

  /**
   * Obtient la base de connaissances médicale
   */
  getMedicalKnowledgeBase(): MedicalKnowledgeBase | null {
    return this.knowledgeBase;
  }

  /**
   * Vérifie si les symptômes indiquent une urgence
   */
  checkUrgentSymptoms(userMessage: string): boolean {
    if (!this.knowledgeBase) return false;

    const urgentSymptoms = this.knowledgeBase.symptoms_database.urgences_feminines;
    const message = userMessage.toLowerCase();
    
    return urgentSymptoms.some(symptom => 
      message.includes(symptom.toLowerCase())
    );
  }

  /**
   * Obtient les conseils médicaux appropriés selon l'urgence
   */
  getMedicalAdvice(urgencyLevel: 'urgent' | 'normal' | 'auto'): string[] {
    if (!this.knowledgeBase) return [];

    switch (urgencyLevel) {
      case 'urgent':
        return this.knowledgeBase.medical_advice.consultation_urgente;
      case 'normal':
        return this.knowledgeBase.medical_advice.consultation_rapide;
      case 'auto':
        return this.knowledgeBase.medical_advice.auto_soins;
      default:
        return [];
    }
  }

  /**
   * Obtient les informations sur un trimestre de grossesse
   */
  getPregnancyInfo(trimester: number): any {
    if (!this.knowledgeBase) return null;

    const trimesterKey = `trimester_${trimester}`;
    return this.knowledgeBase.pregnancy_tracking[trimesterKey] || null;
  }

  /**
   * Initialise les modèles embarqués (pas de téléchargement nécessaire)
   */
  async initializeEmbeddedModels(): Promise<boolean> {
    try {
      await this.loadEmbeddedAssets();
      
      // Marquer les modèles comme disponibles
      await AsyncStorage.setItem('ai_models_initialized', 'true');
      await AsyncStorage.setItem('ai_models_version', '1.0.0');
      
      console.log('✅ Modèles IA embarqués initialisés');
      return true;
    } catch (error) {
      console.error('❌ Erreur initialisation modèles:', error);
      return false;
    }
  }

  /**
   * Vérifie si les modèles sont initialisés
   */
  async areModelsInitialized(): Promise<boolean> {
    try {
      const initialized = await AsyncStorage.getItem('ai_models_initialized');
      return initialized === 'true';
    } catch (error) {
      return false;
    }
  }

  /**
   * Obtient les statistiques des modèles embarqués
   */
  async getModelsStats(): Promise<{
    totalModels: number;
    availableModels: number;
    totalSize: number;
    isEmbedded: boolean;
  }> {
    
    const models = this.getAvailableMedicalModels();
    
    return {
      totalModels: models.length,
      availableModels: models.length, // Tous embarqués
      totalSize: models.reduce((sum, m) => sum + m.size_mb, 0),
      isEmbedded: true
    };
  }

  /**
   * Tous les modèles embarqués sont toujours disponibles
   */
  async isModelAvailable(modelName: string): Promise<boolean> {
    const models = this.getAvailableMedicalModels();
    return models.some(m => m.name === modelName);
  }
}