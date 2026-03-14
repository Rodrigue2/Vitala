export interface PEVItem {
    id: string;
    nom: string;
    age_requis_jours: number;
    type: 'vaccin' | 'examen';
    description: string;
}

export const CALENDRIER_PEV_IVOIRIEN: PEVItem[] = [
    // NAISSANCE
    { id: 'bcg', nom: 'BCG', age_requis_jours: 0, type: 'vaccin', description: 'Protection contre la tuberculose' },
    { id: 'hepb0', nom: 'Hépatite B', age_requis_jours: 0, type: 'vaccin', description: 'Prévention de l\'hépatite B néonatale' },
    { id: 'polio0', nom: 'Polio 0', age_requis_jours: 0, type: 'vaccin', description: 'Poliomyélite – dose de naissance' },

    // 6 SEMAINES
    { id: 'penta1', nom: 'DTC-HepB-Hib 1', age_requis_jours: 42, type: 'vaccin', description: 'Diphtérie, Tétanos, Coqueluche, Hépatite B, Hib' },
    { id: 'polio1', nom: 'Polio 1', age_requis_jours: 42, type: 'vaccin', description: 'Poliomyélite oral 1' },
    { id: 'pneumo1', nom: 'Pneumocoque 1', age_requis_jours: 42, type: 'vaccin', description: 'Prévention pneumonie et méningite' },
    { id: 'rotavirus1', nom: 'Rotavirus 1', age_requis_jours: 42, type: 'vaccin', description: 'Prévention des diarrhées sévères' },

    // 10 SEMAINES
    { id: 'penta2', nom: 'DTC-HepB-Hib 2', age_requis_jours: 70, type: 'vaccin', description: 'Diphtérie, Tétanos, Coqueluche, Hépatite B, Hib' },
    { id: 'polio2', nom: 'Polio 2', age_requis_jours: 70, type: 'vaccin', description: 'Poliomyélite oral 2' },
    { id: 'pneumo2', nom: 'Pneumocoque 2', age_requis_jours: 70, type: 'vaccin', description: 'Prévention pneumonie et méningite' },
    { id: 'rotavirus2', nom: 'Rotavirus 2', age_requis_jours: 70, type: 'vaccin', description: 'Prévention des diarrhées sévères' },

    // 14 SEMAINES
    { id: 'penta3', nom: 'DTC-HepB-Hib 3', age_requis_jours: 98, type: 'vaccin', description: 'Diphtérie, Tétanos, Coqueluche, Hépatite B, Hib' },
    { id: 'polio3', nom: 'Polio 3', age_requis_jours: 98, type: 'vaccin', description: 'Poliomyélite oral 3' },
    { id: 'pneumo3', nom: 'Pneumocoque 3', age_requis_jours: 98, type: 'vaccin', description: 'Prévention pneumonie et méningite' },
    { id: 'vpi', nom: 'Polio injectable', age_requis_jours: 98, type: 'vaccin', description: 'Vaccin Polio Inactivé (VPI)' },

    // 6 MOIS
    { id: 'palu1', nom: 'Paludisme dose 1', age_requis_jours: 180, type: 'vaccin', description: 'Vaccin antipaludique (R21/Matrix-M)' },

    // 8 MOIS
    { id: 'palu2', nom: 'Paludisme dose 2', age_requis_jours: 240, type: 'vaccin', description: 'Vaccin antipaludique – rappel 1' },

    // 9 MOIS
    { id: 'var1', nom: 'Rougeole-Rubéole', age_requis_jours: 274, type: 'vaccin', description: 'Vaccin Rougeole-Rubéole 1ère dose' },
    { id: 'vaa', nom: 'Fièvre Jaune', age_requis_jours: 274, type: 'vaccin', description: 'Vaccin antiamaril' },
    { id: 'menA', nom: 'Méningite A', age_requis_jours: 274, type: 'vaccin', description: 'Vaccin méningococcique A' },
    { id: 'palu3', nom: 'Paludisme dose 3', age_requis_jours: 274, type: 'vaccin', description: 'Vaccin antipaludique – rappel 2' },

    // 15 MOIS
    { id: 'var2', nom: 'Rougeole-Rubéole 2', age_requis_jours: 456, type: 'vaccin', description: '2ème dose Rougeole-Rubéole' },
    { id: 'palu4', nom: 'Paludisme dose 4', age_requis_jours: 456, type: 'vaccin', description: 'Vaccin antipaludique – rappel 3' },

    // 9 ANS (filles uniquement)
    { id: 'hpv', nom: 'HPV', age_requis_jours: 3285, type: 'vaccin', description: 'Prévention cancer du col de l\'utérus (Filles uniquement)' },
];
