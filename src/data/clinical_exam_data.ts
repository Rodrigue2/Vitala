export interface ClinicalExamField {
    id: string;
    label: string;
    options: string[];
    type: 'checkbox-group' | 'input' | 'radio-group';
}

export interface ClinicalExamSection {
    title?: string;
    fields: ClinicalExamField[];
}

export interface ClinicalExamConfig {
    minAgeMonths: number;
    maxAgeMonths: number;
    label: string;
    sections: ClinicalExamSection[];
    advice: string[];
}

export const PHYSICAL_EXAM_CONFIGS: ClinicalExamConfig[] = [
    {
        minAgeMonths: 0,
        maxAgeMonths: 12,
        label: "0 – 1 an : Nourrisson",
        sections: [
            {
                fields: [
                    { id: 'muscles', label: "Réflexes et tonus musculaire", options: ["Normal", "Anormal"], type: 'checkbox-group' },
                    { id: 'vision', label: "Vision", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'audition', label: "Audition", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'drepanocytose', label: "Dépistage drépanocytose", options: ["Fait", "Non"], type: 'checkbox-group' },
                    { id: 'autres', label: "Autres examens", options: [], type: 'input' },
                ]
            }
        ],
        advice: ["Allaitement ou lait adapté", "Sommeil adapté", "Prévention accidents domestiques"]
    },
    {
        minAgeMonths: 12,
        maxAgeMonths: 24,
        label: "1 – 2 ans : Petit enfant",
        sections: [
            {
                fields: [
                    { id: 'motricite', label: "Motricité fine et globale", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'langage', label: "Langage", options: ["Normale", "Retard"], type: 'checkbox-group' },
                    { id: 'dentition', label: "Dentition", options: ["Normale", "Problème"], type: 'checkbox-group' },
                    { id: 'nutrition', label: "Dépistage nutrition", options: ["Ok", "Suivi"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Diversification alimentaire", "Vaccinations à jour", "Sécurité à la maison"]
    },
    {
        minAgeMonths: 24,
        maxAgeMonths: 60,
        label: "2 – 5 ans : Enfant préscolaire",
        sections: [
            {
                fields: [
                    { id: 'posture', label: "Posture / Motricité", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'vue', label: "Vue", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'audition', label: "Audition", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'dentition', label: "Dentition", options: ["Normale", "Caries"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Activité physique quotidienne", "Nutrition équilibrée", "Prévention des accidents"]
    },
    {
        minAgeMonths: 60,
        maxAgeMonths: 120,
        label: "6 – 10 ans : Enfant scolaire",
        sections: [
            {
                fields: [
                    { id: 'ta', label: "Tension artérielle (mmHg)", options: [], type: 'input' },
                    { id: 'scoliose', label: "Scoliose", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'vision', label: "Vision", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'audition', label: "Audition", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'dentition', label: "Dentition", options: ["Normale", "Caries"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Hygiène quotidienne", "Activité physique régulière", "Sommeil régulier", "Éducation alimentaire"]
    },
    {
        minAgeMonths: 120,
        maxAgeMonths: 180,
        label: "11 – 15 ans : Préadolescent / Adolescent",
        sections: [
            {
                fields: [
                    { id: 'ta', label: "Tension artérielle (mmHg)", options: [], type: 'input' },
                    { id: 'puberte', label: "Développement pubertaire", options: ["Normal", "Retard"], type: 'checkbox-group' },
                    { id: 'scoliose', label: "Scoliose", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'vision', label: "Vision", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'audition', label: "Audition", options: ["Normale", "Anormale"], type: 'checkbox-group' },
                    { id: 'psy', label: "Dépistage troubles alimentaires / psychologiques", options: ["Ok", "Suivi"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Hygiène corporelle", "Activité physique régulière", "Alimentation équilibrée", "Prévention comportements à risque"]
    }
];

export const DEVELOPMENT_EXAM_CONFIGS: ClinicalExamConfig[] = [
    {
        minAgeMonths: 0,
        maxAgeMonths: 6,
        label: "0 – 6 mois",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'tonus', label: "Contrôle de la tête et tonus musculaire", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'reflexes', label: "Réflexes de succion et préhension", options: ["Non observé", "Partiel", "Normal"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'contact', label: "Contact visuel et réactions aux sons", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'stimuli', label: "Réponse aux stimuli (jouets colorés, voix)", options: ["Non observé", "Partiel", "Normal"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et affective",
                fields: [
                    { id: 'attachement', label: "Attachement sécurisant avec les parents", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'interaction', label: "Interaction régulière (sourire, câlins)", options: ["Non observée", "Partielle", "Présente"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 6,
        maxAgeMonths: 12,
        label: "6 – 12 mois",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'assise', label: "Position assise", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'mobilite', label: "Rampement / mobilité", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'coordination', label: "Coordination main-œil", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'visages', label: "Reconnaissance des visages", options: ["Non observée", "Partielle", "Normale"], type: 'checkbox-group' },
                    { id: 'prenom', label: "Réaction au prénom / premiers mots", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'gestuelle', label: "Communication gestuelle", options: ["Non observée", "Partielle", "Présente"], type: 'checkbox-group' },
                    { id: 'frustration', label: "Gestion des frustrations", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 12,
        maxAgeMonths: 36,
        label: "1 – 3 ans",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'marche', label: "Marche autonome, course, escalade", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'motricite_fine', label: "Motricité fine (empiler, dessiner)", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'consignes', label: "Compréhension consignes simples", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'exploration', label: "Exploration active", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'autonomie', label: "Autonomie (manger, habillage)", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'jeux', label: "Jeux symboliques et imagination", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'emotions', label: "Gestion émotions (colère, peur, joie)", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 36,
        maxAgeMonths: 60,
        label: "3 – 5 ans",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'coordination', label: "Coordination globale", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'motricite_fine', label: "Motricité fine (découpage, coloriage)", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'langage', label: "Langage structuré", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'problemes', label: "Résolution problèmes simples", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'pairs', label: "Interaction avec pairs", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'empathie', label: "Empathie et règles sociales", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'roles', label: "Jeux de rôle et créativité", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 60,
        maxAgeMonths: 84,
        label: "5 – 7 ans",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'sport', label: "Activités sportives", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'coordination', label: "Coordination œil-main", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'lecture', label: "Lecture / calcul", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'curiosite', label: "Curiosité et questions", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'confiance', label: "Confiance en soi", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'regulation', label: "Gestion émotions / autorégulation", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'cooperation', label: "Coopération dans les jeux", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 84,
        maxAgeMonths: 120,
        label: "7 – 10 ans",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'collectif', label: "Sports collectifs / endurance", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'autonomie', label: "Autonomie soins personnels", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'logique', label: "Pensée logique / cause-effet", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'planif', label: "Planification simple", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'conflits', label: "Gestion conflits", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'amities', label: "Amitiés / socialisation", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'estime', label: "Estime de soi", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 120,
        maxAgeMonths: 144,
        label: "10 – 12 ans",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'puberte', label: "Surveillance puberté", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'sport', label: "Activité sportive régulière", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'raisonnement', label: "Raisonnement situations complexes", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'ethique', label: "Réflexion morale / éthique", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'identite', label: "Identité personnelle", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'stress', label: "Gestion stress / émotions", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'groupe', label: "Appartenance au groupe", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    },
    {
        minAgeMonths: 144,
        maxAgeMonths: 180,
        label: "12 – 15 ans",
        sections: [
            {
                title: "Développement physique",
                fields: [
                    { id: 'puberte', label: "Croissance / puberté", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'sport', label: "Sport adapté", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Développement cognitif",
                fields: [
                    { id: 'critique', label: "Raisonnement abstrait / critique", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'projets', label: "Projets personnels", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            },
            {
                title: "Santé mentale et sociale",
                fields: [
                    { id: 'estime', label: "Estime de soi / indépendance", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'stress', label: "Gestion stress / émotions intenses", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'comm', label: "Communication avec pairs / adultes", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                    { id: 'risques', label: "Sensibilisation comportements à risque", options: ["Faible", "Moyen", "Fort"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Encourager jeu libre et structuré", "Maintenir rythme de sommeil adapté", "Favoriser alimentation équilibrée", "Suivi régulier par un professionnel", "Écouter et valider émotions de l’enfant"]
    }
];

export const NUTRITION_EXAM_CONFIGS: ClinicalExamConfig[] = [
    {
        minAgeMonths: 0,
        maxAgeMonths: 6,
        label: "👶 0 – 6 MOIS",
        sections: [
            {
                title: "🥛 Alimentation",
                fields: [
                    { id: 'mode_alim', label: "Mode d'alimentation", options: ["Allaitement maternel exclusif", "Lait infantile"], type: 'checkbox-group' },
                    { id: 'type_lait', label: "Si lait infantile : Type", options: [], type: 'input' },
                    { id: 'quantite_lait', label: "Quantité moyenne / 24h (ml)", options: [], type: 'input' },
                    { id: 'prise_alim', label: "Qualité de la prise", options: ["Bonne prise alimentaire", "Difficultés alimentaires"], type: 'checkbox-group' },
                    { id: 'precisions_alim', label: "Précisions (si difficultés)", options: [], type: 'input' },
                ]
            },
            {
                title: "😴 Sommeil",
                fields: [
                    { id: 'duree_sommeil', label: "Durée moyenne / 24h (h)", options: [], type: 'input' },
                    { id: 'qualite_sommeil', label: "Qualité", options: ["Sommeil suffisant (14–17h/j)", "Réveils nocturnes fréquents"], type: 'checkbox-group' },
                ]
            },
            {
                title: "🧼 Hygiène & stimulation",
                fields: [
                    { id: 'tummy_time', label: "Tummy time quotidien (min/j)", options: [], type: 'input' },
                ]
            }
        ],
        advice: ["Bain 2–3x / semaine", "Soins visage", "Soins du siège", "Tummy time quotidien (sous surveillance)"]
    },
    {
        minAgeMonths: 6,
        maxAgeMonths: 12,
        label: "👶 6 – 12 MOIS",
        sections: [
            {
                title: "🍲 Diversification",
                fields: [
                    { id: 'aliments_solides', label: "Introduction aliments solides", options: ["Fait", "Non"], type: 'checkbox-group' },
                    { id: 'repas_jour', label: "Nombre de repas / jour", options: [], type: 'input' },
                    { id: 'evitement', label: "Évitements", options: ["Sucre évité", "Sel évité"], type: 'checkbox-group' },
                ]
            },
            {
                title: "😴 Sommeil",
                fields: [
                    { id: 'duree_sommeil', label: "Durée moyenne / 24h (h)", options: [], type: 'input' },
                    { id: 'respect_sommeil', label: "Statut", options: ["12–16h respectées", "Troubles du sommeil"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Purées légumes", "Fruits", "Céréales", "Protéines (viande/poisson/œuf)", "Nettoyage des premières dents", "Exploration motrice active", "Jeux adaptés à l’âge"]
    },
    {
        minAgeMonths: 12,
        maxAgeMonths: 36,
        label: "👶 1 – 3 ANS",
        sections: [
            {
                title: "🍽️ Alimentation",
                fields: [
                    { id: 'hydratation', label: "Hydratation (verres/jour)", options: [], type: 'input' },
                    { id: 'hydratation_statut', label: "Statut hydratation", options: ["≥ 4–5 verres", "Insuffisant"], type: 'checkbox-group' },
                    { id: 'appetit', label: "Appétit", options: ["Appétit satisfaisant", "Sélectivité alimentaire"], type: 'checkbox-group' },
                ]
            },
            {
                title: "😴 Sommeil",
                fields: [
                    { id: 'duree_sommeil', label: "Durée moyenne / 24h (h)", options: [], type: 'input' },
                    { id: 'respect_sommeil', label: "11–14h respectées", options: ["Oui", "Non"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Diversification complète", "Légumes quotidiens", "Fruits quotidiens", "Protéines régulières", "Féculents adaptés", "Lavage des mains acquis", "Brossage dents quotidien", "Motricité fine développée", "Motricité globale développée"]
    },
    {
        minAgeMonths: 36,
        maxAgeMonths: 72,
        label: "👦 3 – 6 ANS",
        sections: [
            {
                title: "🍽️ Habitudes alimentaires",
                fields: [
                    { id: 'hydratation', label: "Hydratation (verres/jour)", options: [], type: 'input' },
                    { id: 'hydratation_statut', label: "Statut hydratation", options: ["≥ 5–6 verres", "Insuffisant"], type: 'checkbox-group' },
                ]
            },
            {
                title: "😴 Sommeil",
                fields: [
                    { id: 'duree_nuit', label: "Durée moyenne / nuit (h)", options: [], type: 'input' },
                    { id: 'respect_sommeil', label: "10–13h respectées", options: ["Oui", "Non"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Assiette équilibrée", "Petit-déjeuner quotidien", "Limitation sucreries", "Limitation snacks industriels", "Activité physique ≥ 1h/j", "Bain quotidien", "Brossage dents matin/soir"]
    },
    {
        minAgeMonths: 72,
        maxAgeMonths: 120,
        label: "🧑 6 – 10 ANS",
        sections: [
            {
                title: "🍽️ Nutrition",
                fields: [
                    { id: 'hydratation', label: "Hydratation (verres/jour)", options: [], type: 'input' },
                    { id: 'hydratation_statut', label: "Statut hydratation", options: ["≥ 6–8 verres", "Insuffisant"], type: 'checkbox-group' },
                ]
            },
            {
                title: "📏 Croissance",
                fields: [
                    { id: 'statut_poids', label: "Statut pondéral", options: ["Normal", "Surpoids", "Obésité", "Maigreur"], type: 'checkbox-group' },
                ]
            },
            {
                title: "😴 Sommeil",
                fields: [
                    { id: 'duree_nuit', label: "Durée moyenne / nuit (h)", options: [], type: 'input' },
                    { id: 'respect_sommeil', label: "9–12h respectées", options: ["Oui", "Non"], type: 'checkbox-group' },
                ]
            }
        ],
        advice: ["Petit-déjeuner complet quotidien", "Portions adaptées", "Lecture étiquettes alimentaires comprise", "Activité physique ≥ 1h/j", "Hygiène corporelle autonome", "Hygiène dentaire autonome"]
    },
    {
        minAgeMonths: 120,
        maxAgeMonths: 180,
        label: "👨‍🦱 10 – 15 ANS",
        sections: [
            {
                title: "🍽️ Équilibre alimentaire",
                fields: [
                    { id: 'hydratation', label: "Hydratation (verres/jour)", options: [], type: 'input' },
                    { id: 'hydratation_statut', label: "Statut hydratation", options: ["≥ 7–10 verres", "Insuffisant"], type: 'checkbox-group' },
                ]
            },
            {
                title: "📏 Croissance & puberté",
                fields: [
                    { id: 'tanner', label: "Stade pubertaire (Tanner)", options: [], type: 'input' },
                    { id: 'harmonie', label: "Harmonie croissance", options: ["Croissance harmonieuse", "Déséquilibre pondéral"], type: 'checkbox-group' },
                ]
            },
            {
                title: "😴 Sommeil",
                fields: [
                    { id: 'duree_nuit', label: "Durée moyenne / nuit (h)", options: [], type: 'input' },
                    { id: 'respect_sommeil', label: "8–10h respectées", options: ["Oui", "Non"], type: 'checkbox-group' },
                ]
            },
            {
                title: "🧠 Mode de vie & hygiène",
                fields: [
                    { id: 'temps_ecran', label: "Temps écran / jour (h)", options: [], type: 'input' },
                ]
            }
        ],
        advice: ["Glucides complexes suffisants", "Protéines adaptées", "Lipides de qualité", "Fruits & légumes quotidiens", "Limitation sodas", "Limitation fritures", "Limitation snacks sucrés", "Activité physique régulière", "Hygiène corporelle complète", "Temps d’écran contrôlé", "Activités sociales/familiales régulières"]
    }
];
