// src/services/ai/FlaskGPTService.ts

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
 * Service pour appeler le serveur Flask GPT-2 local
 * Utilise le vrai modèle GPT-2 embarqué via flask_server.py
 */
export class FlaskGPTService {
    // URL pour émulateur Android (10.0.2.2 = localhost de la machine hôte)
    private readonly flaskUrl = 'http://10.0.2.2:3000/generate';
    private readonly healthUrl = 'http://10.0.2.2:3000/health';
    private isInitialized = false;
    private contextMemory: ChatMessage[] = [];

    // Prompt système COURT pour GPT-2 (le modèle ne peut pas gérer de longs prompts)
    private readonly systemPrompt = `Dr Esdras, assistant médical. Réponds en 2-3 phrases courtes.`;

    constructor() {
        this.isInitialized = true;
        console.log('🤖 FlaskGPTService initialisé - Connexion au serveur Flask GPT-2');
    }

    /**
     * Envoie un message au serveur Flask GPT-2
     */
    async sendMessage(
        message: string,
        context: ChatMessage[] = [],
        useMedicalContext = true
    ): Promise<GPTResponse> {
        try {
            console.log('📤 Envoi message au serveur Flask GPT-2:', message);

            // Construire un prompt TRÈS COURT pour GPT-2
            const prompt = `${this.systemPrompt}\nPatient: ${message}\nDr Esdras:`;

            console.log('📝 Prompt envoyé:', prompt);

            // Appel au serveur Flask
            const response = await fetch(this.flaskUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    prompt: prompt
                }),
            });

            if (!response.ok) {
                throw new Error(`Erreur serveur Flask: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            const generatedText = data.text || '';
            const cleanedResponse = this.cleanResponse(generatedText);

            console.log('✅ Réponse GPT-2 reçue:', cleanedResponse);

            return {
                message: cleanedResponse,
                success: true
            };

        } catch (error) {
            console.error('❌ Erreur FlaskGPTService:', error);

            // Vérifier si c'est une erreur de connexion
            if (error instanceof TypeError && error.message.includes('fetch')) {
                return {
                    message: "⚠️ Le serveur Flask GPT-2 n'est pas démarré. Lancez 'python flask_server.py' pour utiliser l'IA locale.",
                    success: false,
                    error: 'Serveur Flask non disponible'
                };
            }

            return {
                message: "Je rencontre un problème technique. Assurez-vous que le serveur Flask est démarré.",
                success: false,
                error: error instanceof Error ? error.message : 'Erreur inconnue'
            };
        }
    }

    /**
     * Nettoie la réponse générée par GPT-2
     */
    private cleanResponse(rawResponse: string): string {
        let cleaned = rawResponse;

        // Extraire seulement la partie après "Dr Esdras:"
        const drEsdrasIndex = cleaned.lastIndexOf('Dr Esdras:');
        if (drEsdrasIndex !== -1) {
            cleaned = cleaned.substring(drEsdrasIndex + 'Dr Esdras:'.length).trim();
        }

        // Supprimer les parties "Patient:" qui pourraient suivre
        const patientIndex = cleaned.indexOf('Patient:');
        if (patientIndex !== -1) {
            cleaned = cleaned.substring(0, patientIndex).trim();
        }

        // Nettoyer les artefacts
        cleaned = cleaned
            .replace(/^Dr Esdras:\s*/i, '')
            .replace(/\n\n+/g, '\n')
            .trim();

        // Si la réponse est vide ou trop courte, retourner un message par défaut
        if (cleaned.length < 10) {
            return "Je suis à votre écoute. Pouvez-vous me donner plus de détails ? 🩺";
        }

        // Limiter à 3 phrases maximum
        const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
        if (sentences.length > 3) {
            cleaned = sentences.slice(0, 3).join('. ') + '.';
        }

        return cleaned;
    }

    /**
     * Vérifie si le service est prêt
     */
    isReady(): boolean {
        return this.isInitialized;
    }

    /**
     * Test de connexion au serveur Flask
     */
    async testConnection(): Promise<boolean> {
        try {
            const response = await fetch(this.healthUrl, {
                method: 'GET',
            });

            if (response.ok) {
                console.log('✅ Serveur Flask GPT-2 disponible');
                return true;
            }

            console.warn('⚠️ Serveur Flask GPT-2 non disponible');
            return false;
        } catch (error) {
            console.error('❌ Impossible de se connecter au serveur Flask:', error);
            return false;
        }
    }

    /**
     * Obtient des statistiques du service
     */
    getStats(): {
        conversationHistory: number;
        isReady: boolean;
        serverUrl: string;
    } {
        return {
            conversationHistory: this.contextMemory.length,
            isReady: this.isInitialized,
            serverUrl: this.flaskUrl
        };
    }
}
