export interface PediatrieMilestone {
    id: string;
    label: string;
    min_age_months: number;
    max_age_months: number;
    croissance?: {
        weightKg?: number;
        heightCm?: number;
        headCircumferenceCm?: number;
    };
    vaccination?: {
        recommended: string[];
    };
    developpement: {
        skills: {
            category: string;
            question: string;
            status: 'acquis' | 'en_cours' | 'a_venir';
        }[];
        notes?: string;
    };
    nutrition: {
        feedingTypes: string[];
        advice: string[];
    };
    bilan: {
        prescriptions?: string[];
        nextAppointmentMonths: number;
    };
    examens: string[]; // Keep for legacy if needed or backward compatibility during transition
    conseils: string[]; // Keep for legacy
}

export const EXAMENS_PEDIATRIQUES: PediatrieMilestone[] = [
    {
        id: '0-1m',
        label: '0 à 1 mois',
        min_age_months: 0,
        max_age_months: 1,
        examens: ['Bilan néonatal complet', 'Réflexes, tonus', 'Dépistage auditif/visuel'],
        conseils: ['Soins du cordon', 'Sommeil', 'Allaitement'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Soulève brièvement la tête ?', status: 'en_cours' },
                { category: 'Relationnel', question: 'Suit du regard un objet ?', status: 'en_cours' }
            ]
        },
        nutrition: {
            feedingTypes: ['Allaitement maternel exclusif recommandé'],
            advice: ['Mise au sein à la demande', 'Surveiller les selles']
        },
        bilan: { nextAppointmentMonths: 1 }
    },
    {
        id: '1-2m',
        label: '1 à 2 mois',
        min_age_months: 1,
        max_age_months: 2,
        examens: ['Suivi croissance', 'Développement moteur/sensoriel'],
        conseils: ['Stimulation précoce', 'Sécurité'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Tient sa tête droite un instant ?', status: 'en_cours' },
                { category: 'Social', question: 'Fait ses premiers sourires ?', status: 'en_cours' }
            ]
        },
        nutrition: {
            feedingTypes: ['Lait 1er âge ou maternel'],
            advice: ['Surveiller les régurgitations']
        },
        bilan: { nextAppointmentMonths: 2 }
    },
    {
        id: '2-4m',
        label: '2 à 4 mois',
        min_age_months: 2,
        max_age_months: 4,
        examens: ['Suivi croissance', 'Tonus musulaire'],
        conseils: ['Jeux d\'éveil', 'Prévention mort subite'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Tient sa tête fermement ?', status: 'en_cours' },
                { category: 'Langage', question: 'Réagit aux sons forts ?', status: 'acquis' }
            ]
        },
        nutrition: {
            feedingTypes: ['Lait exclusif'],
            advice: ['Rythme régulier']
        },
        bilan: { nextAppointmentMonths: 4 }
    },
    {
        id: '4-6m',
        label: '4 à 6 mois',
        min_age_months: 4,
        max_age_months: 6,
        examens: ['Développement moteur/social', 'Dépistage retard'],
        conseils: ['Diversification alimentaire', 'Hygiène'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Tient assis avec appui ?', status: 'en_cours' },
                { category: 'Langage', question: 'Fait des vocalises (babillage) ?', status: 'acquis' },
                { category: 'Relationnel', question: 'Excellent contact visuel ?', status: 'acquis' }
            ],
            notes: "Croissance régulière, l'enfant suit bien son couloir de développement."
        },
        nutrition: {
            feedingTypes: ['Mixte', 'Diversification commencée'],
            advice: ['Introduction progressive des légumes verts', 'Lait 2ème âge si non allaité']
        },
        bilan: {
            prescriptions: ['Vitamine D'],
            nextAppointmentMonths: 6
        }
    },
    {
        id: '6-9m',
        label: '6 à 9 mois',
        min_age_months: 6,
        max_age_months: 9,
        examens: ['Suivi nutritionnel', 'Anémie/Carences', 'Langage'],
        conseils: ['Prévention accidents', 'Stimulation langage'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Tient assis seul sans soutien ?', status: 'en_cours' },
                { category: 'Langage', question: 'Réagit à son prénom ?', status: 'en_cours' },
                { category: 'Relationnel', question: 'Angoisse de séparation (8e mois) ?', status: 'a_venir' }
            ]
        },
        nutrition: {
            feedingTypes: ['Solides', 'Lait (Maternel ou 2e âge)'],
            advice: ['Introduire les protéines (viande/poisson)', 'Pas de sel/sucre ajouté', 'Texture : mixé puis écrasé']
        },
        bilan: {
            nextAppointmentMonths: 9
        }
    },
    {
        id: '9-12m',
        label: '9 à 12 mois',
        min_age_months: 9,
        max_age_months: 12,
        examens: ['Bilan des 1 an', 'Marche'],
        conseils: ['Hygiène dentaire', 'Sécurisation maison'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Se tient debout avec appui ?', status: 'en_cours' },
                { category: 'Langage', question: 'Dit "Papa" ou "Maman" ?', status: 'en_cours' }
            ]
        },
        nutrition: {
            feedingTypes: ['Alimentation diversifiée'],
            advice: ['Favoriser l\'autonomie (morceaux)', '3 repas et 2 collations']
        },
        bilan: { nextAppointmentMonths: 12 }
    },
    {
        id: '12-18m',
        label: '12 à 18 mois',
        min_age_months: 12,
        max_age_months: 18,
        examens: ['Acquisition de la marche', 'Propreté'],
        conseils: ['Limiter les écrans', 'Lecture d\'histoires'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Marche seul ?', status: 'en_cours' },
                { category: 'Langage', question: 'Utilise quelques mots simples ?', status: 'en_cours' }
            ]
        },
        nutrition: {
            feedingTypes: ['Table familiale'],
            advice: ['Lait de croissance ou entier', 'Varier les saveurs']
        },
        bilan: { nextAppointmentMonths: 18 }
    },
    {
        id: '18-24m',
        label: '18 à 24 mois',
        min_age_months: 18,
        max_age_months: 24,
        examens: ['Développement psychomoteur', 'Langage'],
        conseils: ['Socialisation', 'Limites et cadre'],
        developpement: {
            skills: [
                { category: 'Motricité', question: 'Courir, monter les escaliers ?', status: 'en_cours' },
                { category: 'Langage', question: 'Fait des phrases de 2 mots ?', status: 'en_cours' }
            ]
        },
        nutrition: {
            feedingTypes: ['Alimentation normale'],
            advice: ['Éviter les produits transformés', 'Bonne hydratation (eau)']
        },
        bilan: { nextAppointmentMonths: 24 }
    }
];
