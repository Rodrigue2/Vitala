/**
 * VITALIA-CORE : MOTEUR DE TRIAGE MÉDICAL EXPERT (V4)
 * Focus : Déterminisme, Précision Clinique, UX Décisionnelle
 */

export type Specialty = 
  | 'cardiologue' | 'pneumologie' | 'neurologie' | 'gastro' 
  | 'rhumatologie' | 'dermatologie' | 'ophtalmologie' | 'orl' 
  | 'dentiste' | 'urologie' | 'gynecologue' | 'pediatrie' 
  | 'interne' | 'generaliste' | 'nephrologie'
  | 'endocrinologie' | 'chirurgie' | 'oncologie';

export interface SymptomDef {
  weight: number;      // 1-10
  isCritical: boolean; // Déclenche EMERGENCY si true
  affinities: Partial<Record<Specialty, number>>; // 0.0 à 1.0
}

export interface TriageInput {
  zone: string;
  symptoms: string[];
  generalSymptoms: string[]; // These will be merged for calculation
  age: number;
  sex: 'male' | 'female' | 'neutral';
  duration: 'acute' | 'subacute' | 'chronic';
}

export interface Recommendation {
  specialty: string;
  label: string;
  confidence: number;
  reason?: string;
}

export interface NextAction {
  label: string;
  code: string;
}

export interface TriageResult {
  severityScore: number;
  isEmergency: boolean;
  careMode: string;
  recommendation: {
    primary: Recommendation;
    alternatives: Recommendation[];
  };
  actions: {
    primary: NextAction;
    secondary: NextAction;
    tertiary?: NextAction;
  };
}


const SPECIALTY_LABELS: Record<string, string> = {
    cardiologue: 'Cardiologie',
    pneumologie: 'Pneumologie',
    neurologie: 'Neurologie',
    ophtalmologie: 'Ophtalmologie',
    orl: 'ORL',
    dentiste: 'Dentisterie',
    gastro: 'Gastro-entérologie',
    rhumatologie: 'Rhumatologie',
    dermatologie: 'Dermatologie',
    urologie: 'Urologie',
    nephrologie: 'Néphrologie',
    gynecologue: 'Gynécologie',
    pediatrie: 'Pédiatrie',
    interne: 'Médecine interne',
    oncologie: 'Oncologie',
    generaliste: 'Médecine générale',
    endocrinologie: 'Endocrinologie',
    chirurgie: 'Chirurgie générale'
};

const SPECIALIST_TITLES: Record<string, string> = {
    cardiologue: 'cardiologue',
    pneumologie: 'pneumologue',
    neurologie: 'neurologue',
    ophtalmologie: 'ophtalmologue',
    orl: 'ORL',
    dentiste: 'dentiste',
    gastro: 'gastro-entérologue',
    rhumatologie: 'rhumatologue/orthopédiste',
    dermatologie: 'dermatologue',
    urologie: 'urologue',
    nephrologie: 'néphrologue',
    gynecologue: 'gynécologue',
    pediatrie: 'pédiatre',
    interne: 'interniste',
    oncologie: 'oncologue',
    generaliste: 'généraliste',
    endocrinologie: 'endocrinologue',
    chirurgie: 'chirurgien'
};

// --- REGISTRE DES SYMPTÔMES (CORRESPONDANCE AVEC L'UI) ---

const SYMPTOM_REGISTRY: Record<string, SymptomDef> = {
  // CŒUR & POUMONS
  "douleur_thoracique": { weight: 9, isCritical: true, affinities: { cardiologue: 1.0, pneumologie: 0.4 } },
  "difficulte_a_respirer": { weight: 9, isCritical: true, affinities: { pneumologie: 1.0, cardiologue: 0.6 } },
  "palpitations": { weight: 5, isCritical: false, affinities: { cardiologue: 1.0 } },
  "essoufflement": { weight: 6, isCritical: false, affinities: { cardiologue: 0.8, pneumologie: 0.8 } },
  "malaise": { weight: 7, isCritical: true, affinities: { cardiologue: 0.7, neurologie: 0.5, interne: 0.5 } },
  "fatigue_inhabituelle": { weight: 3, isCritical: false, affinities: { interne: 1.0, cardiologue: 0.4 } },
  "gonflement_des_jambes": { weight: 4, isCritical: false, affinities: { cardiologue: 0.7, nephrologie: 0.7 } },
  "toux": { weight: 3, isCritical: false, affinities: { pneumologie: 1.0, generaliste: 0.8 } },
  "respiration_rapide": { weight: 7, isCritical: true, affinities: { pneumologie: 1.0, cardiologue: 0.5 } },
  "sifflement_respiratoire": { weight: 6, isCritical: false, affinities: { pneumologie: 1.0 } },

  // TÊTE & NEURO
  "perte_de_connaissance": { weight: 10, isCritical: true, affinities: { neurologie: 1.0, interne: 0.5 } },
  "convulsions": { weight: 10, isCritical: true, affinities: { neurologie: 1.0 } },
  "confusion": { weight: 8, isCritical: true, affinities: { neurologie: 1.0, interne: 0.6 } },
  "maux_de_tete": { weight: 3, isCritical: false, affinities: { generaliste: 1.0, neurologie: 0.3 } },
  "vertiges": { weight: 4, isCritical: false, affinities: { orl: 0.8, neurologie: 0.8, generaliste: 0.5 } },
  "sensibilite_a_la_lumiere": { weight: 3, isCritical: false, affinities: { neurologie: 0.7, ophtalmologie: 0.7 } },
  "traumatisme_cranien": { weight: 9, isCritical: true, affinities: { neurologie: 1.0, rhumatologie: 0.4 } },

  // VENTRE & DIGESTIF
  "douleur_abdominale": { weight: 4, isCritical: false, affinities: { gastro: 1.0, generaliste: 0.5 } },
  "nausees": { weight: 2, isCritical: false, affinities: { gastro: 0.8, generaliste: 1.0 } },
  "vomissements": { weight: 3, isCritical: false, affinities: { gastro: 0.8, generaliste: 1.0 } },
  "jaunisse_yeux/peau_jaunes": { weight: 7, isCritical: false, affinities: { interne: 1.0, gastro: 0.8 } },
  "diarrhee": { weight: 2, isCritical: false, affinities: { gastro: 1.0, generaliste: 1.0 } },
  "constipation": { weight: 2, isCritical: false, affinities: { gastro: 1.0, generaliste: 0.5 } },

  // OS & TRAUMATO
  "fracture_suspectee": { weight: 8, isCritical: false, affinities: { rhumatologie: 1.0 } },
  "douleur_osseuse": { weight: 4, isCritical: false, affinities: { rhumatologie: 1.0 } },
  "douleur_dorsale": { weight: 4, isCritical: false, affinities: { rhumatologie: 1.0 } },
  "raideur": { weight: 3, isCritical: false, affinities: { rhumatologie: 1.0 } },

  // GYNÉCO & URO
  "douleur_pelvienne": { weight: 5, isCritical: false, affinities: { gynecologue: 1.0, urologie: 0.4 } },
  "saignements_anormaux": { weight: 6, isCritical: false, affinities: { gynecologue: 1.0 } },
  "brulure_en_urinant": { weight: 4, isCritical: false, affinities: { urologie: 1.0, generaliste: 0.8 } },
  "sang_dans_urines": { weight: 7, isCritical: false, affinities: { urologie: 1.0, nephrologie: 0.8 } },

  // GÉNÉRAL
  "fievre": { weight: 3, isCritical: false, affinities: { generaliste: 1.0, interne: 0.6 } },
  "fatigue": { weight: 1, isCritical: false, affinities: { generaliste: 1.0 } },
  "perte_de_poids": { weight: 5, isCritical: false, affinities: { interne: 1.0, oncologie: 0.8 } },
  "sueurs_nocturnes": { weight: 4, isCritical: false, affinities: { interne: 1.0, oncologie: 0.8 } },
};

export class TriageService {

    /**
     * Calcule la sévérité via la Loi du Maximum Pondéré
     */
    private static calculateSeverity(symptoms: SymptomDef[], duration: string): number {
        if (symptoms.length === 0) return 0;

        const isEmergency = symptoms.some(s => s.isCritical);
        if (isEmergency) return 10;

        const maxWeight = Math.max(...symptoms.map(s => s.weight));
        const extraSymptomBonus = (symptoms.length - 1) * 0.5;
        
        let score = Math.min(9.5, maxWeight + extraSymptomBonus);

        // Si chronique, on réduit légèrement l'urgence perçue (sauf si déjà critique)
        if (duration === 'chronic') score -= 1.5;

        return Math.max(1, score);
    }

    /**
     * Détermine la spécialité primaire et ses alternatives
     */
    private static resolveSpecialties(input: TriageInput, symptoms: SymptomDef[]) {
        const scores: Partial<Record<Specialty, number>> = {};

        symptoms.forEach(sym => {
            Object.entries(sym.affinities).forEach(([spec, affinity]) => {
                const s = spec as Specialty;
                scores[s] = (scores[s] || 0) + (sym.weight * affinity);
            });
        });

        // Modificateur d'âge ou de zone (Pédiatrie)
        if (input.age <= 12 || input.zone === 'pediatrie') {
            scores['pediatrie'] = (scores['pediatrie'] || 0) + 50; // Boost massif pour garantir la spécialité
        }

        // Modificateur de sexe (Gynéco/Uro)
        if (input.sex === 'female' && (input.symptoms.includes('Douleur pelvienne') || input.zone === 'reproductive')) {
            scores['gynecologue'] = (scores['gynecologue'] || 0) + 10;
        } else if (input.sex === 'male' && input.zone === 'bladder') {
          scores['urologie'] = (scores['urologie'] || 0) + 10;
        }

        return Object.entries(scores)
            .map(([name, score]) => ({ name: name as Specialty, score: score as number }))
            .sort((a, b) => b.score - a.score);
    }

    /**
     * Mappe le score de sévérité vers l'UX Action
     */
    private static getUXActions(severity: number, specialistTitle: string = 'généraliste') {
        if (severity >= 9) {
            return {
                careMode: "EMERGENCY",
                primaryLabel: "Aller à l'hôpital le plus proche",
                primaryAction: "SHOW_MAP",
                secondaryLabel: "RDV en clinique immédiatement",
                secondaryAction: "BOOK_URGENT",
                tertiaryLabel: "APPELER LES URGENCES (SAMU)",
                tertiaryAction: "CALL_EMERGENCY"
            };
        }

        if (severity >= 7) {
            return {
                careMode: "URGENT_VISIT",
                primaryLabel: "Prendre RDV Urgent (24h)",
                primaryAction: "BOOK_URGENT",
                secondaryLabel: `Trouver un ${specialistTitle}`,
                secondaryAction: "FIND_GP"
            };
        }
        if (severity >= 4) {
            return {
                careMode: "PHYSICAL_CONSULTATION",
                primaryLabel: `RDV avec un ${specialistTitle}`,
                primaryAction: "BOOK_STANDARD",
                secondaryLabel: "Téléconsultation possible",
                secondaryAction: "START_VIDEO"
            };
        }
        return {
            careMode: "TELECONSULTATION",
            primaryLabel: "Téléconsultation",
            primaryAction: "START_VIDEO",
            secondaryLabel: `RDV avec un ${specialistTitle}`,
            secondaryAction: "BOOK_STANDARD"
        };
    }

    private static normalizeSymptomId(label: string): string {
        return label
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // remove accents
            .replace(/\s+/g, '_')           // replace spaces with underscores
            .replace(/[()]/g, '');          // remove parentheses
    }

    private static generateExplanation(input: TriageInput, result: any, primarySpec: string): string {
        const symptomsJoined = [...input.symptoms, ...input.generalSymptoms].join(', ');
        let explanation = `Le patient présente des symptômes de type ${input.duration === 'acute' ? 'aigu' : 'persistant'} incluant : ${symptomsJoined}. `;
        
        if (input.age > 50 && input.symptoms.includes('Douleur thoracique')) {
            explanation += `L'âge supérieur à 50 ans combiné à des douleurs thoraciques indique un risque cardiaque élevé. `;
        } else if (input.age <= 12) {
            explanation += `L'âge pédiatrique priorise une prise en charge spécialisée pour enfants. `;
        }

        if (result.isEmergency) {
            explanation += `Condition classée en URGENCE en raison de la présence de signes critiques.`;
        } else {
            explanation += `Le score de sévérité est de ${result.severityScore}/10, recommandant une orientation en ${SPECIALTY_LABELS[primarySpec] || primarySpec}.`;
        }

        return explanation;
    }

    public static computeTriage(input: TriageInput): TriageResult {
        const allSymptomLabels = Array.from(new Set([...input.symptoms, ...input.generalSymptoms]));
        const symptomDefs = allSymptomLabels
            .map(label => {
                const id = this.normalizeSymptomId(label);
                return SYMPTOM_REGISTRY[id];
            })
            .filter(Boolean);

        const severity = this.calculateSeverity(symptomDefs, input.duration);
        const rankedSpecialties = this.resolveSpecialties(input, symptomDefs);

        let primarySpec = (rankedSpecialties[0]?.name || 'generaliste') as Specialty;
        
        if (input.zone === 'mouth') {
            primarySpec = 'dentiste';
        } else if (primarySpec === 'interne') {
            primarySpec = 'generaliste';
        }

        const specialistTitle = SPECIALIST_TITLES[primarySpec] || 'généraliste';
        const ux = this.getUXActions(severity, specialistTitle);

        let alternativesList: Specialty[] = rankedSpecialties.slice(1, 4).map(s => s.name as Specialty);
        if (input.zone === 'mouth') {
            alternativesList = ['generaliste', ...alternativesList.filter(s => s !== 'dentiste' && s !== 'generaliste')].slice(0, 2) as Specialty[];
        } else if (rankedSpecialties[0]?.name === 'interne') {
            alternativesList = ['interne', ...alternativesList.filter(s => s !== 'generaliste' && s !== 'interne')].slice(0, 2) as Specialty[];
        } else {
            alternativesList = alternativesList.filter(s => s !== primarySpec).slice(0, 2);
        }
        
        const output = {
            severityScore: parseFloat(severity.toFixed(1)),
            isEmergency: severity >= 9,
            careMode: ux.careMode,
            recommendation: {
                primary: {
                    specialty: primarySpec,
                    label: SPECIALTY_LABELS[primarySpec] || primarySpec,
                    confidence: rankedSpecialties.length > 0 ? 0.85 : 0.5,
                    reason: ""
                },
                alternatives: alternativesList.map(name => ({
                    specialty: name,
                    label: SPECIALTY_LABELS[name] || name,
                    confidence: 0.6
                }))
            },
            actions: {
                primary: { label: ux.primaryLabel, code: ux.primaryAction },
                secondary: { label: ux.secondaryLabel, code: ux.secondaryAction },
                tertiary: ux.tertiaryLabel ? { label: ux.tertiaryLabel, code: ux.tertiaryAction } : undefined
            }
        };


        output.recommendation.primary.reason = this.generateExplanation(input, output, primarySpec);

        return output as TriageResult;
    }
}
