import AsyncStorage from '@react-native-async-storage/async-storage';

export interface DailyProgramData {
    day: number;
    phaseTitle: string;
    objective: string;
    actions: string[];
    motivation: string;
    effect: string;
}

export class HTAProgramService {
    static readonly STORAGE_KEY = '@hta_program_current_day';

    /**
     * Get the user's current day in the 90-day HTA program.
     */
    static async getCurrentDay(): Promise<number> {
        try {
            const dayStr = await AsyncStorage.getItem(this.STORAGE_KEY);
            if (dayStr) {
                return parseInt(dayStr, 10);
            }
            return 1;
        } catch (e) {
            console.error('Error fetching HTA program day', e);
            return 1;
        }
    }

    /**
     * Increment the day. Fast-forward mode is enabled (no 24h block).
     */
    static async completeDay(currentDay: number): Promise<number> {
        try {
            const nextDay = Math.min(currentDay + 1, 90);
            await AsyncStorage.setItem(this.STORAGE_KEY, nextDay.toString());
            return nextDay;
        } catch (e) {
            console.error('Error saving HTA program day', e);
            return currentDay;
        }
    }

    /**
     * Reset the program to day 1.
     */
    static async resetProgram(): Promise<number> {
        try {
            await AsyncStorage.setItem(this.STORAGE_KEY, '1');
            return 1;
        } catch (e) {
            console.error('Error resetting HTA program', e);
            return 1;
        }
    }

    /**
     * Retrieve the structured content for the specified day.
     */
    static getDayContent(day: number): DailyProgramData {
        const d = Math.max(1, Math.min(day, 90));

        // Jours personnalisés 1-14
        const predefinedDays: { [key: number]: DailyProgramData } = {
            1: {
                day: 1,
                phaseTitle: "EFFET WAOUH",
                objective: "Reprendre le contrôle immédiatement.",
                actions: [
                    "Mesure ta tension au calme absolu.",
                    "Fais l'exercice de respiration 'Cohérence Cardiaque' pendant 3 minutes.",
                    "Reprends ta tension juste après l'exercice."
                ],
                motivation: "Tu viens de faire le premier pas pour protéger ton cœur. Et ça prend moins de 5 minutes !",
                effect: "Baisse immédiate de la tension systolique (-0.5 à -1.0 cmHg) liée à la relaxation."
            },
            2: {
                day: 2,
                phaseTitle: "CRÉATION D’HABITUDE",
                objective: "Fixer le bon rythme.",
                actions: [
                    "Mesure de la tension au réveil.",
                    "Boire un grand verre d'eau.",
                    "5 minutes d'étirement doux."
                ],
                motivation: "La régularité est ta meilleure arme. Chaque prise compte.",
                effect: "Commencer à mieux comprendre les variations de son corps."
            },
            3: {
                day: 3,
                phaseTitle: "CRÉATION D’HABITUDE",
                objective: "Observer l'effet du mouvement.",
                actions: [
                    "Mesure de la tension (matin ou soir).",
                    "Marcher 10 minutes à un rythme normal.",
                    "Respiration 3 minutes avant de dormir."
                ],
                motivation: "10 minutes de marche, c'est déjà un signal fort envoyé à tes artères.",
                effect: "Diminution du stress avant le coucher."
            },
            4: {
                day: 4,
                phaseTitle: "CRÉATION D’HABITUDE",
                objective: "Lâcher prise.",
                actions: [
                    "Mesure de la tension.",
                    "Remplacer un café/thé par de l'eau.",
                    "3 min de reset mental :\n- En position assis ou couché\n- Ferme les yeux, mains sur les cuisses ou le ventre\n- Fais des inspirations et expirations\n- Ne pense à rien, juste à ta respiration"
                ],
                motivation: "Moins d'excitants, c'est plus de repos pour ton cœur.",
                effect: "Prévention des pics d'anxiété."
            },
            5: {
                day: 5,
                phaseTitle: "CRÉATION D’HABITUDE",
                objective: "Bouger intelligemment.",
                actions: [
                    "Mesure de la tension.",
                    "Prendre les escaliers plutôt que l'ascenseur.",
                    "Respiration guidée 'Cohérence Cardiaque'."
                ],
                motivation: "Tes vaisseaux sanguins adorent quand tu montes des marches !",
                effect: "Sensation de vitalité."
            },
            6: {
                day: 6,
                phaseTitle: "CRÉATION D’HABITUDE",
                objective: "Focus sur le repos.",
                actions: [
                    "Mesure de la tension.",
                    "Éteindre les écrans 30 minutes avant de dormir.",
                    "Étirements."
                ],
                motivation: "Le sommeil profond répare littéralement ton cœur.",
                effect: "Un endormissement plus facile, une tension matinale plus basse."
            },
            7: {
                day: 7,
                phaseTitle: "CRÉATION D’HABITUDE",
                objective: "Bilan de la Première Semaine.",
                actions: [
                    "Mesure de la tension.",
                    "Marche de 15 minutes.",
                    "Se féliciter d'avoir tenu 7 jours."
                ],
                motivation: "Première semaine bouclée ! Ton cœur te remercie déjà.",
                effect: "Ta première vraie moyenne de tension est calculée !"
            },
            8: {
                day: 8,
                phaseTitle: "ENGAGEMENT",
                objective: "L'ennemi caché (le sel).",
                actions: [
                    "Mesure de la tension.",
                    "Retirer la salière de la table.\n- Réduis le sel ajouté (plus jamais de sel quand la nouriture est prete )\n- Privilégie les aliments naturellement moins salés\n- Tu fais baisser la pression sur ton cœur et ta tension."
                ],
                motivation: "🔥 Streak: 8 jours consécutifs ! Tu viens de couper le robinet du sel.",
                effect: "Baisse progressive de la tension si tu es sensible au sel."
            },
            9: {
                day: 9,
                phaseTitle: "ENGAGEMENT",
                objective: "L'allié naturel (l'eau).",
                actions: [
                    "Mesure de la tension.",
                    "Boire 2 verres d'eau en plus qu'hier.",
                    "Marche de 10 min."
                ],
                motivation: "Un cœur bien hydraté pompe le sang avec beaucoup moins d'effort.",
                effect: "Meilleure énergie dans l'après-midi."
            },
            10: {
                day: 10,
                phaseTitle: "ENGAGEMENT",
                objective: "Le pouvoir du Potassium.",
                actions: [
                    "Mesure tension.",
                    "Manger une banane ou un avocat.\n- Riches en potassium, ils aident ton corps à éliminer l’excès de sel et à faire baisser naturellement la tension artérielle, tout en protégeant ton cœur."
                ],
                motivation: "Le potassium naturel aide tes vaisseaux à se détendre. C'est magique !",
                effect: "Stabilisation de la pression artérielle."
            },
            11: {
                day: 11,
                phaseTitle: "ENGAGEMENT",
                objective: "Gérer ses pensées.",
                actions: [
                    "Mesure tension.",
                    "5 min de respiration ventrale."
                ],
                motivation: "Ton mental et ta tension sont liés. Respire, tu es aux commandes.",
                effect: "Diminution des pics de tension liés au stress."
            },
            12: {
                day: 12,
                phaseTitle: "ENGAGEMENT",
                objective: "Maintien du rythme.",
                actions: [
                    "Mesure tension.",
                    "15 minutes de marche active."
                ],
                motivation: "L'oxygénation de ton sang s'améliore à chaque pas.",
                effect: "Sensation de légèreté."
            },
            13: {
                day: 13,
                phaseTitle: "ENGAGEMENT",
                objective: "Découverte des herbes.",
                actions: [
                    "Mesure tension.",
                    "Cuisiner avec l'une des combinaisons suivantes au lieu du sel :\n- Ail + Oignon + Persil\n- Ail + Gingembre + Poivre\n- Coriandre + Citron + Ail\n- Basilic + Huile d’olive + Ail",
                    "Respiration 3 min."
                ],
                motivation: "Cuisiner savoureux sans sel, c’est le secret protecteur des artères.",
                effect: "Modification des récepteurs de goût après quelques jours."
            },
            14: {
                day: 14,
                phaseTitle: "ENGAGEMENT",
                objective: "Bilan des 2 semaines.",
                actions: [
                    "Re-mesure et calcul moyenne.",
                    "Récompense-toi (une activité plaisir)."
                ],
                motivation: "📊 Progression en cours ! Regarde ta courbe, tu as pris le contrôle.",
                effect: "Baisse visible de la moyenne sur 14 jours !"
            }
        };

        if (predefinedDays[d]) {
            return predefinedDays[d];
        }

        // Generate dynamic days for 15-90
        if (d >= 15 && d <= 21) {
            return {
                day: d,
                phaseTitle: "SEMAINE DASH EXPRESS",
                objective: "Remplacer le 'mauvais' par le 'bon'.",
                actions: [
                    "Prise de tension quotidienne.",
                    "Ajouter 1 fruit frais par jour.",
                    "20 minutes d'activité (marche, vélo, jardinage)."
                ],
                motivation: "Les fibres capturent le cholestérol et protègent tes artères !",
                effect: "Énergie améliorée / Baisse de la tension (-0.2 à -0.3 cmHg)."
            };
        }

        if (d >= 22 && d <= 30) {
            return {
                day: d,
                phaseTitle: "SEMAINE ENDURANCE",
                objective: "Atteindre les 30 minutes de marche.",
                actions: [
                    "Prise de tension.",
                    "30 minutes de marche d'un trait.",
                    "Respiration avant le coucher."
                ],
                motivation: "Ton muscle cardiaque devient plus fort. Il bat plus lentement et s'économise.",
                effect: "Baisse de la tension de repos (-0.4 cmHg estimée)."
            };
        }

        if (d >= 31 && d <= 60) {
            // Alternating focuses to keep it dynamic, or we can just provide a general personalization setup
            const type = d % 3; // 0, 1, 2
            if (type === 0) {
                return {
                    day: d,
                    phaseTitle: "PERSONNALISATION (STRESS)",
                    objective: "Désamorcer le système nerveux central.",
                    actions: [
                        "Tension le soir.",
                        "Méditation guidée (10 min)."
                    ],
                    motivation: "Une tension qui baisse d'abord dans la tête.",
                    effect: "Baisse majeure de la tension en soirée."
                };
            } else if (type === 1) {
                return {
                    day: d,
                    phaseTitle: "PERSONNALISATION (POIDS)",
                    objective: "La balance énergétique.",
                    actions: [
                        "Tension le matin.",
                        "Finir le repas à 80% de satiété.",
                        "Marche post-repas (10 min)."
                    ],
                    motivation: "-1 kg sur la balance = -0.1 cmHg de pression !",
                    effect: "Perte des premiers kilos et tension allégée."
                };
            } else {
                return {
                    day: d,
                    phaseTitle: "PERSONNALISATION (SEL)",
                    objective: "Lecture des étiquettes.",
                    actions: [
                        "Tension le matin.",
                        "Identifier et éviter un aliment industriel aujourd'hui (chips, surgelés, boissons gazeuses et sodas, céréales sucrées au petit déjeuner)."
                    ],
                    motivation: "70% du sel consommé est caché dans les produits tout faits.",
                    effect: "Disparition d'éventuels gonflements légers, tension régulée."
                };
            }
        }

        if (d >= 61 && d < 90) {
            return {
                day: d,
                phaseTitle: "LE MODE PILOTE AUTOMATIQUE",
                objective: "Transformation en habitude à vie.",
                actions: [
                    "Tension (seulement 2x par semaine).",
                    "30 min d'activité physique (marche, vélo...)",
                    "Alimentation DASH (moins de sel, plus de potassium)",
                    "3 min de respiration",
                    "Méditation (facultatif)"
                ],
                motivation: "Tu n'y penses même plus, ton corps le réclame de lui-même.",
                effect: "Tension stabilisée de façon pérenne dans de bonnes valeurs (<13/8.5)."
            };
        }

        // Day 90
        return {
            day: 90,
            phaseTitle: "LE SOMMET",
            objective: "Bilan des 3 mois et Célébration.",
            actions: [
                "Prendre sa tension.",
                "Contempler l'historique sur 90 jours.",
                "Active programme de maintenance 12/8"
            ],
            motivation: "Félicitations. C’est simple. Tu as pu le faire. Et tu continueras demain.",
            effect: "Diminution drastique de ton risque cardiovasculaire à 10 ans !"
        };
    }
}
