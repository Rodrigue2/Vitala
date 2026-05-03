export interface ProstateModule {
    id: string;
    titre: string;
    categorie: 'prevention' | 'surveillance' | 'alerte';
    message_court: string;
    details: string;
    actions: string[];
    icon: string;
    color: string;
    condition?: (score: number, responses: any) => boolean;
}

export const PROSTATE_MODULES: ProstateModule[] = [
    // --- PRÉVENTION ---
    {
        id: "PROS_001",
        titre: "Dépistage intelligent",
        categorie: "prevention",
        message_court: "Faites un test PSA à partir de 45 ans",
        details: "Le dosage du PSA est une simple prise de sang qui permet de surveiller la santé de votre prostate.",
        actions: ["Discuter du test PSA avec mon médecin", "Vérifier la fréquence selon mon risque familial"],
        icon: "calendar-outline",
        color: "#3B82F6",
        condition: (score) => score <= 4
    },
    {
        id: "PROS_002",
        titre: "Hydratation optimale",
        categorie: "prevention",
        message_court: "Boire 1,5 à 2L d'eau par jour",
        details: "Une bonne hydratation améliore la fonction urinaire et réduit les irritations de la vessie.",
        actions: ["Boire régulièrement tout au long de la journée", "Réduire les boissons irritantes (alcool, café)"],
        icon: "water-outline",
        color: "#3B82F6"
    },
    {
        id: "PROS_003",
        titre: "Alimentation protectrice",
        categorie: "prevention",
        message_court: "Privilégiez le lycopène et les légumes verts",
        details: "Certains aliments comme la tomate cuite sont riches en lycopène, un antioxydant protecteur pour la prostate.",
        actions: ["Ajouter des tomates et brocolis à mes menus", "Réduire la consommation de viande rouge"],
        icon: "restaurant-outline",
        color: "#10B981"
    },
    {
        id: "PROS_004",
        titre: "Activité physique",
        categorie: "prevention",
        message_court: "30 min de marche par jour",
        details: "L'exercice régulier aide à réguler les hormones et réduit le risque de troubles prostatiques.",
        actions: ["Marcher 30 minutes quotidiennement", "Pratiquer une activité sportive modérée"],
        icon: "fitness-outline",
        color: "#6366F1"
    },
    {
        id: "PROS_005",
        titre: "Sexualité et prostate",
        categorie: "prevention",
        message_court: "Une activité régulière est protectrice",
        details: "Des études suggèrent qu'une éjaculation régulière pourrait avoir un effet protecteur sur la prostate.",
        actions: ["Maintenir une vie sexuelle épanouie"],
        icon: "heart-outline",
        color: "#EC4899"
    },

    // --- SURVEILLANCE ---
    {
        id: "PROS_006",
        titre: "Uriner trop souvent",
        categorie: "surveillance",
        message_court: "Réduisez les irritants",
        details: "Si vous urinez souvent, certains gestes simples peuvent soulager votre vessie.",
        actions: ["Éviter de boire 2h avant de dormir", "Limiter le café et le thé", "Pratiquer des exercices de renforcement"],
        icon: "timer-outline",
        color: "#F59E0B",
        condition: (_, res) => res[3] > 0 // Q3: Pollakiurie
    },
    {
        id: "PROS_007",
        titre: "Jet urinaire faible",
        categorie: "surveillance",
        message_court: "Ne pas forcer",
        details: "Un jet faible est souvent le signe d'une hypertrophie bénigne. Il est important de ne pas forcer.",
        actions: ["Prendre son temps aux toilettes", "Surveiller l'évolution du jet", "Consulter si le jet s'interrompt"],
        icon: "speedometer-outline",
        color: "#F59E0B",
        condition: (_, res) => res[5] > 0 // Q5: Jet faible
    },
    {
        id: "PROS_008",
        titre: "Se lever la nuit",
        categorie: "surveillance",
        message_court: "Limiter les liquides le soir",
        details: "La nycturie peut impacter votre sommeil et votre qualité de vie.",
        actions: ["Limiter les liquides après 19h", "Vérifier votre glycémie et tension"],
        icon: "moon-outline",
        color: "#F59E0B",
        condition: (_, res) => res[4] > 0 // Q4: Nycturie
    },
    {
        id: "PROS_009",
        titre: "Sensation de vidange",
        categorie: "surveillance",
        message_court: "Pratiquez la double miction",
        details: "L'impression que la vessie n'est pas vide peut être gênante.",
        actions: ["Pratiquer la double miction (attendre 1 min et recommencer)", "Se relaxer pendant l'effort"],
        icon: "refresh-outline",
        color: "#F59E0B",
        condition: (_, res) => res[6] > 0 // Q6: Vidange incomplète
    },

    // --- ALERTE ---
    {
        id: "PROS_010",
        titre: "Sang dans les urines",
        categorie: "alerte",
        message_court: "🚨 URGENCE MÉDICALE",
        details: "La présence de sang (hématurie) nécessite une consultation urgente.",
        actions: ["Consulter un médecin ou urologue sous 24h", "Ne pas attendre le prochain bilan"],
        icon: "warning-outline",
        color: "#EF4444",
        condition: (_, res) => res[8] > 0 // Q8: Sang
    },
    {
        id: "PROS_011",
        titre: "Douleur pelvienne",
        categorie: "alerte",
        message_court: "Signe potentiel d'inflammation",
        details: "Une douleur persistante peut indiquer une prostatite ou une autre pathologie.",
        actions: ["Consulter pour écarter une infection", "Noter la fréquence des douleurs"],
        icon: "bandage-outline",
        color: "#EF4444",
        condition: (_, res) => res[7] > 0 // Q7: Douleur
    },
    {
        id: "PROS_012",
        titre: "Blocage urinaire",
        categorie: "alerte",
        message_court: "🚨 URGENCE IMMÉDIATE",
        details: "L'impossibilité totale d'uriner est une urgence absolue.",
        actions: ["Se rendre aux urgences immédiatement si blocage total"],
        icon: "alert-circle-outline",
        color: "#EF4444",
        condition: (score) => score >= 20
    },
    {
        id: "PROS_013",
        titre: "Perte de poids",
        categorie: "alerte",
        message_court: "Surveillez votre poids",
        details: "Un amaigrissement inexpliqué associé à des troubles urinaires doit être signalé.",
        actions: ["Consulter votre médecin traitant rapidement"],
        icon: "trending-down-outline",
        color: "#EF4444",
        condition: (score) => score >= 15
    }
];
