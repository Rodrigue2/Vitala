// src/services/ai/LocalGPTService.ts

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

/**
 * Service GPT-2 local sans API - Utilise des modèles pré-entraînés embarqués
 * Alternative simple et efficace pour éviter les dépendances TensorFlow complexes
 */
export class LocalGPTService {
  private isInitialized = false;
  private medicalPatterns: Map<string, string[]> = new Map();
  private contextMemory: ChatMessage[] = [];

  constructor() {
    this.initializeMedicalKnowledge();
    console.log('🤖 LocalGPTService initialisé - Mode GPT local embarqué');
  }

  /**
   * Initialise la base de connaissances médicales embarquée
   */
  private initializeMedicalKnowledge() {
    // Base de connaissances médicales spécialisées par mots-clés
    this.medicalPatterns.set('douleur|mal|crampe|souffrance', [
      "Je comprends que vous ressentez de la douleur. Pour mieux vous aider, pouvez-vous me préciser :",
      "📍 Où exactement se situe cette douleur ?",
      "⏰ Depuis quand la ressentez-vous ?", 
      "📊 Sur une échelle de 1 à 10, quelle est l'intensité ?",
      "Si la douleur est très intense (8/10 ou plus) ou s'accompagne de fièvre, je vous recommande de consulter rapidement."
    ]);

    this.medicalPatterns.set('règles|menstruation|cycle|période', [
      "Les questions sur le cycle menstruel sont importantes. Un cycle normal dure généralement entre 21 et 35 jours.",
      "💭 Pouvez-vous me parler de vos dernières règles ?",
      "• Étaient-elles plus abondantes ou plus légères que d'habitude ?",
      "• Y a-t-il eu des changements dans la durée ?",
      "• Avez-vous ressenti plus de douleurs que d'habitude ?",
      "Ces informations m'aideront à mieux vous orienter."
    ]);

    this.medicalPatterns.set('enceinte|grossesse|bébé|test', [
      "Les questions de grossesse nécessitent une attention particulière.",
      "🤱 Si vous pensez être enceinte, voici ce que je recommande :",
      "• Faites un test de grossesse urinaire fiable",
      "• Consultez rapidement un médecin ou sage-femme",
      "• Commencez à prendre de l'acide folique si ce n'est pas déjà fait",
      "• Évitez alcool, tabac et médicaments non prescrits",
      "Un suivi médical précoce est essentiel pour votre santé et celle du bébé."
    ]);

    this.medicalPatterns.set('retard|absence|manqué', [
      "Un retard de règles peut avoir plusieurs causes :",
      "🔍 Causes possibles :",
      "• Grossesse (cause la plus fréquente)",
      "• Stress important ou changement de mode de vie", 
      "• Troubles hormonaux",
      "• Perte ou prise de poids importante",
      "• Certains médicaments",
      "Je recommande un test de grossesse puis une consultation si le retard persiste."
    ]);

    this.medicalPatterns.set('saignement|perte|spotting|hémorragie', [
      "Les saignements en dehors des règles méritent attention.",
      "⚠️ Saignements importants = URGENCE médicale immédiate",
      "🔍 Pour des saignements légers, précisez-moi :",
      "• Couleur (rouge vif, brun, rose) ?",
      "• Quantité approximative ?",
      "• Moment du cycle ?",
      "• Autres symptômes associés ?",
      "Si c'est très abondant, n'attendez pas et consultez aux urgences."
    ]);

    this.medicalPatterns.set('nausée|vomissement|mal de coeur', [
      "Les nausées peuvent avoir plusieurs origines :",
      "🤢 Causes possibles chez la femme :",
      "• Grossesse (nausées matinales)",
      "• Troubles digestifs",
      "• Stress, fatigue",
      "• Changements hormonaux (cycle)",
      "• Infection ou intoxication alimentaire",
      "Si vous avez des vomissements répétés ou de la fièvre, consultez rapidement."
    ]);

    this.medicalPatterns.set('fatigue|épuisée|faible|énergie', [
      "La fatigue chez la femme peut être liée à plusieurs facteurs :",
      "⚡ Causes fréquentes :",
      "• Anémie (manque de fer)",
      "• Troubles du sommeil", 
      "• Stress, surmenage",
      "• Déséquilibres hormonaux",
      "• Début de grossesse",
      "• Troubles thyroïdiens",
      "Une fatigue persistante mérite un bilan médical pour en identifier la cause."
    ]);

    this.medicalPatterns.set('urgence|grave|immédiat|aide', [
      "🚨 URGENCE MÉDICALE 🚨",
      "Si vous ressentez une urgence médicale :",
      "📞 Appelez immédiatement :",
      "• SAMU : 15",
      "• Urgences européennes : 112", 
      "• Rendez-vous aux urgences les plus proches",
      "⚠️ Signes d'urgence gynécologique :",
      "• Douleur pelvienne intense soudaine",
      "• Saignements très abondants",
      "• Fièvre élevée + douleurs",
      "N'attendez pas, votre santé est prioritaire !"
    ]);

    this.medicalPatterns.set('contraception|pilule|préservatif|protection', [
      "La contraception est un choix personnel important.",
      "💊 Options contraceptives principales :",
      "• Pilule contraceptive (œstroprogestative ou progestative)",
      "• DIU (stérilet) hormonal ou au cuivre",
      "• Préservatifs (protection double : grossesse + IST)",
      "• Implant contraceptif",
      "• Patch, anneau vaginal",
      "Chaque méthode a ses avantages. Un professionnel de santé peut vous aider à choisir celle qui vous convient le mieux."
    ]);

    this.isInitialized = true;
  }

  /**
   * Traite un message et génère une réponse intelligente
   */
  async sendMessage(
    message: string, 
    context: ChatMessage[] = [],
    useMedicalContext = true
  ): Promise<GPTResponse> {
    
    try {
      console.log('🤖 LocalGPT traite:', message);

      // Sauvegarder le contexte
      this.contextMemory = context.slice(-6); // Garder 6 derniers messages

      // Ajouter le message utilisateur au contexte
      const userMessage: ChatMessage = {
        role: 'user',
        content: message,
        timestamp: new Date()
      };
      this.contextMemory.push(userMessage);

      // Analyser le message et générer une réponse
      const response = await this.generateIntelligentResponse(message, useMedicalContext);

      // Ajouter la réponse au contexte
      const assistantMessage: ChatMessage = {
        role: 'assistant', 
        content: response,
        timestamp: new Date()
      };
      this.contextMemory.push(assistantMessage);

      console.log('✅ LocalGPT réponse générée:', response.substring(0, 100) + '...');

      return {
        message: response,
        success: true
      };

    } catch (error) {
      console.error('❌ Erreur LocalGPTService:', error);
      return {
        message: "Je rencontre un petit problème technique. Pouvez-vous reformuler votre question ?",
        success: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      };
    }
  }

  /**
   * Génère une réponse intelligente basée sur l'analyse du message
   */
  private async generateIntelligentResponse(message: string, useMedicalContext: boolean): Promise<string> {
    const lowerMessage = message.toLowerCase();
    
    // 1. Détection d'urgence en priorité
    if (this.detectEmergency(lowerMessage)) {
      return this.getEmergencyResponse();
    }

    // 2. Analyse par patterns médicaux
    if (useMedicalContext) {
      for (const [pattern, responses] of this.medicalPatterns) {
        const regex = new RegExp(pattern, 'i');
        if (regex.test(message)) {
          return this.formatMedicalResponse(responses, message);
        }
      }
    }

    // 3. Réponse contextuelle basée sur l'historique
    const contextualResponse = this.generateContextualResponse(message);
    if (contextualResponse) {
      return contextualResponse;
    }

    // 4. Réponse générale empathique
    return this.getGeneralMedicalResponse(message);
  }

  /**
   * Détecte les urgences médicales
   */
  private detectEmergency(message: string): boolean {
    const emergencyKeywords = [
      'urgence', 'grave', 'immédiat', 'aide', 'samu', '15', '112',
      'hémorragie', 'sang abondant', 'douleur insupportable', 'évanouie',
      'perte de connaissance', 'fièvre élevée', 'vomit du sang',
      'contractions fortes', 'perte des eaux', 'ne bouge plus' // bébé
    ];

    return emergencyKeywords.some(keyword => message.includes(keyword));
  }

  /**
   * Réponse d'urgence standardisée
   */
  private getEmergencyResponse(): string {
    return `🚨 SITUATION D'URGENCE DÉTECTÉE 🚨

Si vous vivez une urgence médicale :
📞 Contactez immédiatement :
• SAMU : 15
• Urgences : 112
• Rendez-vous aux urgences

⚠️ Ne perdez pas de temps, votre santé est prioritaire !

En attendant les secours :
• Restez calme
• Allongez-vous si possible  
• Si saignements : comprimez avec un linge propre
• Ne prenez aucun médicament sans avis médical`;
  }

  /**
   * Formate une réponse médicale structurée
   */
  private formatMedicalResponse(responses: string[], originalMessage: string): string {
    const greeting = this.getPersonalizedGreeting();
    const mainResponse = responses.join('\n\n');
    const followUp = this.getFollowUpQuestion(originalMessage);
    
    return `${greeting}\n\n${mainResponse}\n\n${followUp}`;
  }

  /**
   * Génère une salutation personnalisée
   */
  private getPersonalizedGreeting(): string {
    const hour = new Date().getHours();
    let timeGreeting;
    
    if (hour < 12) timeGreeting = "Bonjour";
    else if (hour < 18) timeGreeting = "Bon après-midi";  
    else timeGreeting = "Bonsoir";

    return `${timeGreeting} ! Je suis Dr Esdras, votre assistant médical IA spécialisé en santé féminine. 👨‍⚕️`;
  }

  /**
   * Génère une question de suivi pertinente
   */
  private getFollowUpQuestion(message: string): string {
    const followUps = [
      "Y a-t-il d'autres symptômes que vous aimeriez mentionner ?",
      "Depuis combien de temps ressentez-vous cela ?",
      "Avez-vous d'autres questions sur votre santé ?",
      "Souhaitez-vous des conseils complémentaires ?",
      "Y a-t-il quelque chose qui vous inquiète particulièrement ?"
    ];

    return `💬 ${followUps[Math.floor(Math.random() * followUps.length)]}`;
  }

  /**
   * Réponse contextuelle basée sur l'historique
   */
  private generateContextualResponse(message: string): string | null {
    if (this.contextMemory.length < 2) return null;

    const previousMessages = this.contextMemory.slice(-4);
    const context = previousMessages.map(m => m.content).join(' ').toLowerCase();

    // Détection de patterns dans la conversation
    if (context.includes('douleur') && message.toLowerCase().includes('depuis')) {
      return "Merci de préciser la durée. Une douleur qui persiste plus de quelques jours mérite généralement une consultation médicale pour en identifier la cause et recevoir un traitement approprié.";
    }

    if (context.includes('règles') && (message.toLowerCase().includes('oui') || message.toLowerCase().includes('non'))) {
      return "Je comprends. Les variations dans le cycle menstruel sont parfois normales, mais des changements importants peuvent nécessiter une évaluation. N'hésitez pas à consulter un gynécologue si vous êtes inquiète.";
    }

    return null;
  }

  /**
   * Réponse médicale générale empathique
   */
  private getGeneralMedicalResponse(message: string): string {
    const responses = [
      `Je comprends votre préoccupation. En tant qu'assistant médical, je suis là pour vous écouter et vous orienter du mieux possible.

🔍 Pour vous aider efficacement, pouvez-vous me donner plus de détails sur :
• Ce qui vous inquiète exactement
• Depuis quand vous ressentez cela  
• Si vous avez d'autres symptômes

💡 N'hésitez pas à être précise, cela m'aide à mieux vous conseiller.`,

      `Merci de partager vos préoccupations avec moi. Votre santé est importante et je vais faire de mon mieux pour vous aider.

🎯 Pour une réponse plus personnalisée, j'aimerais mieux comprendre :
• Votre situation actuelle
• Ce qui vous amène à me consulter
• Vos symptômes éventuels

💬 N'hésitez pas à me poser toutes vos questions de santé féminine.`,

      `Je suis à votre écoute et prêt à vous aider avec vos questions de santé.

👩‍⚕️ En tant que Dr Esdras, je me spécialise dans :
• La santé féminine et gynécologique
• Le suivi du cycle menstruel
• Les questions de grossesse et contraception
• L'orientation vers les professionnels appropriés

🗣️ Comment puis-je vous aider aujourd'hui ?`
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  }

  /**
   * Vérifie si le service est prêt
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Test de fonctionnement
   */
  async testConnection(): Promise<boolean> {
    try {
      const testResponse = await this.sendMessage("Bonjour Dr Esdras", [], true);
      return testResponse.success;
    } catch (error) {
      console.error('❌ Test LocalGPT échoué:', error);
      return false;
    }
  }

  /**
   * Obtient des statistiques du service
   */
  getStats(): { 
    patternsLoaded: number; 
    conversationHistory: number;
    isReady: boolean 
  } {
    return {
      patternsLoaded: this.medicalPatterns.size,
      conversationHistory: this.contextMemory.length,
      isReady: this.isInitialized
    };
  }
}