// src/utils/testAI.ts

import { MedicalAIService } from '../services/ai/MedicalAIService';
import { AIModelManager } from '../services/ai/AIModelManager';

export class AITestSuite {
  private aiService: MedicalAIService;
  private modelManager: AIModelManager;

  constructor() {
    this.aiService = new MedicalAIService();
    this.modelManager = new AIModelManager();
  }

  /**
   * Test complet du système IA
   */
  async runFullTest(): Promise<TestResult> {
    console.log('🧪 Début des tests IA...');
    
    const results: TestResult = {
      success: false,
      tests: [],
      errors: []
    };

    // Test 1: Initialisation du service IA
    try {
      console.log('Test 1: Initialisation IA...');
      await this.aiService.initialize();
      results.tests.push({
        name: 'Initialisation IA',
        passed: this.aiService.isReady(),
        message: 'Service IA initialisé avec succès'
      });
    } catch (error) {
      results.tests.push({
        name: 'Initialisation IA',
        passed: false,
        message: `Erreur: ${error}`
      });
      results.errors.push(`Initialisation IA: ${error}`);
    }

    // Test 2: Gestionnaire de modèles
    try {
      console.log('Test 2: Gestionnaire de modèles...');
      const models = await this.modelManager.loadModelsState();
      results.tests.push({
        name: 'Gestionnaire de modèles',
        passed: models.length > 0,
        message: `${models.length} modèles disponibles`
      });
    } catch (error) {
      results.tests.push({
        name: 'Gestionnaire de modèles',
        passed: false,
        message: `Erreur: ${error}`
      });
      results.errors.push(`Gestionnaire de modèles: ${error}`);
    }

    // Test 3: Analyse médicale simple (mode fallback)
    try {
      console.log('Test 3: Analyse médicale...');
      const testQuery = "J'ai mal à la tête depuis ce matin";
      const response = await this.aiService.analyzeMedicalQuery(testQuery, {
        age: 30,
        gender: 'Femme'
      });
      
      const passed = response.message.length > 0 && 
                    response.confidence > 0 && 
                    ['low', 'medium', 'high'].includes(response.riskLevel);
      
      results.tests.push({
        name: 'Analyse médicale',
        passed,
        message: passed ? `Réponse générée: "${response.message.substring(0, 50)}..."` : 'Échec analyse'
      });
      
      if (passed) {
        console.log('✅ Réponse IA reçue:', response.message);
        console.log('   Confiance:', response.confidence);
        console.log('   Risque:', response.riskLevel);
      }
    } catch (error) {
      results.tests.push({
        name: 'Analyse médicale',
        passed: false,
        message: `Erreur: ${error}`
      });
      results.errors.push(`Analyse médicale: ${error}`);
    }

    // Test 4: Détection d'urgence
    try {
      console.log('Test 4: Détection d\'urgence...');
      const urgentQuery = "J'ai une douleur thoracique intense et du mal à respirer";
      const urgentResponse = await this.aiService.analyzeMedicalQuery(urgentQuery, {
        age: 45,
        gender: 'Homme'
      });
      
      const passed = urgentResponse.urgencyDetected === true || 
                    urgentResponse.riskLevel === 'high';
      
      results.tests.push({
        name: 'Détection d\'urgence',
        passed,
        message: passed ? 'Urgence correctement détectée' : 'Échec détection urgence'
      });
    } catch (error) {
      results.tests.push({
        name: 'Détection d\'urgence',
        passed: false,
        message: `Erreur: ${error}`
      });
    }

    // Résultats finaux
    const passedTests = results.tests.filter(t => t.passed).length;
    const totalTests = results.tests.length;
    results.success = passedTests === totalTests;

    console.log(`\n🏁 Tests terminés: ${passedTests}/${totalTests} réussis`);
    
    if (results.success) {
      console.log('✅ Tous les tests sont passés ! Le système IA est opérationnel.');
    } else {
      console.log('⚠️ Certains tests ont échoué. Voir les détails ci-dessus.');
    }

    return results;
  }

  /**
   * Test rapide de base
   */
  async runQuickTest(): Promise<boolean> {
    try {
      await this.aiService.initialize();
      const response = await this.aiService.analyzeMedicalQuery("Test", {});
      return response.message.length > 0;
    } catch (error) {
      console.error('Test rapide échoué:', error);
      return false;
    }
  }

  /**
   * Statistiques des modèles
   */
  async getModelStats() {
    try {
      const stats = await this.modelManager.getModelsStats();
      console.log('📊 Statistiques des modèles:');
      console.log(`   Modèles disponibles: ${stats.totalModels}`);
      console.log(`   Modèles téléchargés: ${stats.downloadedModels}`);
      console.log(`   Espace utilisé: ${stats.usedSpace} MB`);
      console.log(`   Espace total: ${stats.totalSize} MB`);
      return stats;
    } catch (error) {
      console.error('Erreur stats modèles:', error);
      return null;
    }
  }
}

interface TestResult {
  success: boolean;
  tests: {
    name: string;
    passed: boolean;
    message: string;
  }[];
  errors: string[];
}

// Export pour utilisation dans l'app
export const testAI = new AITestSuite();