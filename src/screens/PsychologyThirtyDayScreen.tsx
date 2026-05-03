import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Dimensions, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";

const { width } = Dimensions.get('window');

const FONTS = {
  serif: Platform.OS === 'ios' ? 'Lora' : 'serif',
  mono: Platform.OS === 'ios' ? 'DM Mono' : 'monospace',
};

const GREEN_COLOR = '#2D7A55';

function RealSlider({ val, onChange, accent }: { val: number, onChange: (v: number) => void, accent: string }) {
  const [barW, setBarW] = React.useState(0);
  const pct = val / 10;
  const thumbLeft = barW > 0 ? pct * barW - 11 : 0;
  const handleTouch = (e: any) => {
    if (barW > 0) {
      const x = Math.max(0, Math.min(barW, e.nativeEvent.locationX));
      onChange(Math.round((x / barW) * 10));
    }
  };
  return (
    <View onLayout={(e) => setBarW(e.nativeEvent.layout.width)} style={{ height: 30, justifyContent: 'center' }}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
      onResponderGrant={handleTouch} onResponderMove={handleTouch}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: '#DDD9D3' }}>
        <View style={{ width: barW > 0 ? `${pct * 100}%` : '0%', height: '100%', backgroundColor: accent, borderRadius: 3 }} />
      </View>
      {barW > 0 && (<View style={{ position: 'absolute', left: thumbLeft, top: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', borderWidth: 2.5, borderColor: accent, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.18, shadowRadius: 4, elevation: 4 }} />)}
    </View>
  );
}

function ThermSlider({ val, onChange, accent }: { val: number, onChange: (v: number) => void, accent: string }) {
  return <RealSlider val={val} onChange={onChange} accent={accent} />;
}


const WEEKS = [
  {
    num: 1, label: "Pleine conscience",
    days: "J1–J7", color: "#9EC4B0", accent: "#3D8A64",
    desc: "Attention au moment présent · Désidentification des pensées",
    icon: "🌿", model: "MBSR condensé"
  },
  {
    num: 2, label: "Émotions positives",
    days: "J8–J14", color: "#F0C87A", accent: "#B8860B",
    desc: "Gratitude · Saveur · Amplification des expériences positives",
    icon: "☀️", model: "Psychologie positive · Seligman"
  },
  {
    num: 3, label: "Sens & Valeurs",
    days: "J15–J21", color: "#C4A0D4", accent: "#7A4FA5",
    desc: "Clarification des valeurs · Objectifs alignés · Engagement",
    icon: "🧭", model: "ACT · Hayes"
  },
  {
    num: 4, label: "Résilience sociale",
    days: "J22–J30", color: "#A0C0D4", accent: "#3A6A8A",
    desc: "Connexion · Altruisme · Bilan de résilience personnelle",
    icon: "🌊", model: "PERMA · Bien-être durable"
  }
];

const DAYS = [
  // SEMAINE 1 — PLEINE CONSCIENCE
  {
    num: 1, week: 1, theme: "Arriver", title: "Se poser dans l'instant présent",
    color: "#9EC4B0", accent: "#3D8A64", icon: "🌿",
    mechanism: "Mindfulness — Ancrage", duration: "12 min",
    psycho: "La pleine conscience n'est pas de vider son esprit — c'est d'observer ce qui s'y passe sans le combattre. Aujourd'hui, on commence simplement : arriver. Être là. Rien d'autre.",
    exercise: {
      title: "Méditation d'arrivée — Body scan express",
      type: "arrival",
      steps: [
        "Ferme les yeux. Sens le poids de ton corps dans ton siège.",
        "3 respirations profondes — inspire par le nez, expire par la bouche.",
        "Observe : qu'est-ce qui est présent en toi en ce moment ? Pas de jugement.",
        "Nomme 1 sensation physique, 1 émotion, 1 pensée — puis laisse-les passer."
      ]
    },
    task: "Faire cette méditation de 5 minutes, deux fois dans la journée. Noter ce qui a été difficile."
  },
  {
    num: 2, week: 1, theme: "Observer", title: "Distinguer pensées, émotions, sensations",
    color: "#9EC4B0", accent: "#3D8A64", icon: "👁",
    mechanism: "Désidentification cognitive", duration: "15 min",
    psycho: "On confond souvent pensées, émotions et sensations. Les démêler, c'est développer une lucidité intérieure qui transforme la façon dont on réagit aux événements.",
    exercise: {
      title: "La carte du moment présent",
      type: "mapping",
      layers: [
        { label: "Sensations physiques", icon: "🫀", example: "Tension dans les épaules, légèreté dans la poitrine" },
        { label: "Émotions", icon: "🌊", example: "Une teinte d'anxiété, fond de calme" },
        { label: "Pensées", icon: "💭", example: "\"J'aurais dû finir ce travail\"" },
        { label: "Envies d'action", icon: "⚡", example: "Envie de vérifier mon téléphone" },
      ]
    },
    task: "Compléter la carte 1× le matin et 1× le soir. Observer les différences."
  },
  {
    num: 3, week: 1, theme: "Respirer", title: "La respiration comme ancre permanente",
    color: "#9EC4B0", accent: "#3D8A64", icon: "🌬",
    mechanism: "Attention focalisée", duration: "10 min",
    psycho: "La respiration est le seul processus autonome qu'on peut aussi contrôler volontairement. C'est un pont entre le corps et l'esprit — toujours disponible, jamais épuisable.",
    exercise: {
      title: "3 pratiques respiratoires",
      type: "breathing3",
      techniques: [
        { name: "Cohérence cardiaque", pattern: "5s inspire · 5s expire", usage: "Régulation quotidienne", icon: "💙" },
        { name: "4-7-8 (apaisante)", pattern: "4s inspire · 7s retenir · 8s expire", usage: "Avant de dormir ou en anxiété", icon: "🌙" },
        { name: "Wim Hof légère", pattern: "30× inspire fort · expire doux · pause", usage: "Énergie et clarté mentale", icon: "⚡" },
      ]
    },
    task: "Pratiquer la cohérence cardiaque 3× aujourd'hui. Tester la 4-7-8 avant de dormir."
  },
  {
    num: 4, week: 1, theme: "Accepter", title: "L'acceptation radicale — ne pas résister",
    color: "#9EC4B0", accent: "#3D8A64", icon: "🤲",
    mechanism: "ACT — Acceptation", duration: "15 min",
    psycho: "L'acceptation n'est pas la résignation. C'est arrêter de dépenser de l'énergie à combattre ce qui est — pour libérer cette énergie vers ce qu'on peut vraiment changer.",
    exercise: {
      title: "Le cercle de contrôle",
      type: "control_circle",
      zones: [
        { label: "Ce que je contrôle", color: "#3D8A64", items: ["Mes actions", "Mes mots", "Mon attention", "Mes choix"] },
        { label: "Ce que j'influence", color: "#7AB89A", items: ["Mes relations proches", "Mon travail", "Mon environnement"] },
        { label: "Ce que je ne contrôle pas", color: "#444", items: ["Les opinions des autres", "Le passé", "Les événements extérieurs"] },
      ]
    },
    task: "Lister 3 situations actuelles stressantes. Placer chacune dans le bon cercle. Agir uniquement sur le 1er."
  },
  {
    num: 5, week: 1, theme: "Savourer", title: "Pleine conscience dans les actes ordinaires",
    color: "#9EC4B0", accent: "#3D8A64", icon: "☕",
    mechanism: "Mindfulness informelle", duration: "Toute la journée",
    psycho: "La pleine conscience n'est pas que dans la méditation assise. Elle peut irriguer chaque moment ordinaire — manger, marcher, écouter. C'est là que son impact est le plus profond.",
    exercise: {
      title: "Rituels de pleine conscience informelle",
      type: "informal",
      rituals: [
        { action: "Premier café/thé du matin", instruction: "Tenir la tasse à deux mains. Sentir la chaleur. 3 gorgées en pleine conscience avant de toucher ton téléphone." },
        { action: "Trajet ou marche", instruction: "5 minutes sans écouteurs. Observer 5 détails que tu n'avais jamais remarqués." },
        { action: "Repas du midi", instruction: "Les 5 premières bouchées en silence. Textures, saveurs, températures." },
        { action: "Passage coucher", instruction: "Scan corporel de 3 minutes avant de fermer les yeux." },
      ]
    },
    task: "Choisir 2 rituels et les pratiquer toute la journée. Aucun effort de concentration — juste présence."
  },
  {
    num: 6, week: 1, theme: "Accueillir", title: "Méditer avec les émotions difficiles",
    color: "#9EC4B0", accent: "#3D8A64", icon: "🌧",
    mechanism: "RAIN — Pleine conscience émotionnelle", duration: "15 min",
    psycho: "On passe beaucoup d'énergie à fuir les émotions inconfortables. La pratique RAIN propose l'inverse : les accueillir, les comprendre, et les laisser se dissoudre d'elles-mêmes.",
    exercise: {
      title: "Protocole RAIN",
      type: "rain",
      steps: [
        { letter: "R", word: "Reconnaître", desc: "Nomme l'émotion présente. \"Je reconnais que je ressens de la peur.\"" },
        { letter: "A", word: "Accepter", desc: "Laisse-la être là sans la combattre. \"C'est ok que cette émotion soit présente.\"" },
        { letter: "I", word: "Investiguer", desc: "Où la sens-tu dans ton corps ? Quelle est sa texture, sa couleur, sa densité ?" },
        { letter: "N", word: "Ne pas s'identifier", desc: "\"Cette émotion traverse mon expérience — elle n'est pas qui je suis.\"" },
      ]
    },
    task: "Appliquer RAIN sur une émotion difficile de la journée. Durée : 10 minutes."
  },
  {
    num: 7, week: 1, theme: "Bilan S1", title: "Intégration — La conscience comme mode de vie",
    color: "#9EC4B0", accent: "#3D8A64", icon: "🌱",
    mechanism: "Consolidation semaine 1", duration: "15 min",
    psycho: "Une semaine de pleine conscience ne crée pas l'illumination. Elle crée quelque chose de plus précieux : l'habitude d'observer avant de réagir. C'est la fondation de tout le reste.",
    exercise: {
      title: "Bilan semaine 1",
      type: "week_bilan",
      questions: [
        "Quelle pratique a été la plus naturelle pour moi ?",
        "Quand ai-je été le plus \"absent\" de moi-même cette semaine ?",
        "Une situation où observer m'a aidé à mieux réagir ?",
        "Mon niveau de présence moyen cette semaine (0–10) ?"
      ]
    },
    task: "Choisir 1 pratique de pleine conscience à garder comme habitude permanente."
  },

  // SEMAINE 2 — ÉMOTIONS POSITIVES
  {
    num: 8, week: 2, theme: "Gratitude", title: "Réentraîner l'attention vers le positif",
    color: "#F0C87A", accent: "#B8860B", icon: "✨",
    mechanism: "Psychologie positive — Gratitude", duration: "10 min",
    psycho: "Le cerveau a un biais naturel vers le négatif — c'est évolutif. La gratitude ne nie pas les difficultés. Elle rééquilibre une attention déformée par ce biais de survie.",
    exercise: {
      title: "Journal de gratitude en 3 niveaux",
      type: "gratitude",
      levels: [
        { num: 1, label: "Faits", example: "\"J'ai eu un café chaud ce matin\"", note: "Objectif, factuel" },
        { num: 2, label: "Personnes", example: "\"Mon collègue m'a aidé sur ce dossier\"", note: "Connexion sociale" },
        { num: 3, label: "Qualités en moi", example: "\"J'ai su rester calme dans cette situation\"", note: "Estime de soi" },
      ]
    },
    task: "Écrire 1 gratitude par niveau, chaque soir, pendant toute la semaine."
  },
  {
    num: 9, week: 2, theme: "Savourer", title: "L'art de prolonger les émotions positives",
    color: "#F0C87A", accent: "#B8860B", icon: "🍯",
    mechanism: "Savoring — Bryant & Veroff", duration: "12 min",
    psycho: "On sait bien ralentir pour souffrir — on rumine, on rejoue les mauvais moments. Le savoring, c'est apprendre à ralentir pour se délecter des bons. C'est une compétence qui s'entraîne.",
    exercise: {
      title: "4 techniques de savoring",
      type: "savoring",
      techniques: [
        { name: "Partage social", icon: "👥", desc: "Raconter une expérience positive à quelqu'un augmente son impact x2." },
        { name: "Ancrage sensoriel", icon: "🫶", desc: "Photographier mentalement : \"Je veux me souvenir exactement de ce moment.\"" },
        { name: "Absorption complète", icon: "🌊", desc: "Écartter toute distraction. Être 100% là, dans l'expérience." },
        { name: "Gratitude au présent", icon: "💛", desc: "\"Je suis reconnaissant(e) pour ce moment précis, maintenant.\"" },
      ]
    },
    task: "Appliquer le savoring sur 1 moment plaisant de la journée — aussi petit soit-il."
  },
  {
    num: 10, week: 2, theme: "Élargir", title: "La théorie broaden-and-build",
    color: "#F0C87A", accent: "#B8860B", icon: "🦋",
    mechanism: "Broaden-and-build · Fredrickson", duration: "12 min",
    psycho: "Les émotions positives élargissent notre attention, notre créativité, nos liens sociaux — et construisent des ressources durables de résilience. Ce n'est pas du luxe. C'est de la biologie.",
    exercise: {
      title: "Carte des ressources construites",
      type: "resources",
      categories: [
        { label: "Ressources cognitives", icon: "🧠", example: "Curiosité, apprentissage, créativité" },
        { label: "Ressources sociales", icon: "🤝", example: "Relations de confiance, appartenance" },
        { label: "Ressources physiques", icon: "💪", example: "Énergie, santé, vitalité" },
        { label: "Ressources psychologiques", icon: "🌱", example: "Résilience, sens, espoir" },
      ]
    },
    task: "Pour chaque catégorie, identifier 1 ressource que tu possèdes déjà et 1 que tu veux développer."
  },
  {
    num: 11, week: 2, theme: "Flot", title: "Trouver ses activités de flow",
    color: "#F0C87A", accent: "#B8860B", icon: "🎯",
    mechanism: "Flow · Csikszentmihalyi", duration: "15 min",
    psycho: "Le flow est cet état d'absorption totale où le temps disparaît — ni ennui, ni anxiété. Il survient quand le défi est légèrement supérieur à notre compétence. C'est une des sources de bonheur les plus solides.",
    exercise: {
      title: "Cartographie personnelle du flow",
      type: "flow_map",
      axes: { x: "Niveau de compétence", y: "Niveau de défi" },
      zones: [
        { label: "Flow 🎯", pos: "haut-droite", color: "#B8860B" },
        { label: "Anxiété 😰", pos: "haut-gauche", color: "#8B4040" },
        { label: "Ennui 😴", pos: "bas-droite", color: "#555" },
        { label: "Apathie 😶", pos: "bas-gauche", color: "#333" },
      ]
    },
    task: "Lister 3 activités où tu as déjà vécu du flow. Planifier l'une d'elles cette semaine."
  },
  {
    num: 12, week: 2, theme: "Connexion", title: "Les micro-moments de positivité relationnelle",
    color: "#F0C87A", accent: "#B8860B", icon: "💛",
    mechanism: "Love 2.0 · Fredrickson", duration: "10 min",
    psycho: "La connexion ne demande pas une relation profonde. Elle peut exister dans un regard avec un inconnu, un moment de rire avec un collègue. Ces micro-moments de résonance positive construisent la santé.",
    exercise: {
      title: "3 actes de connexion quotidiens",
      type: "connection",
      acts: [
        { label: "Présence totale", desc: "Avoir une conversation sans regarder ton téléphone. Écoute active — seulement écouter, sans préparer ta réponse." },
        { label: "Reconnaissance explicite", desc: "Dire à quelqu'un ce que tu apprécies chez lui — concrètement, avec des mots." },
        { label: "Curiosité sincère", desc: "Poser une question dont tu ne connais pas la réponse. Et vraiment vouloir entendre la réponse." },
      ]
    },
    task: "Pratiquer les 3 actes aujourd'hui. Noter l'effet sur ton propre état émotionnel."
  },
  {
    num: 13, week: 2, theme: "Optimisme", title: "Cultiver un optimisme réaliste",
    color: "#F0C87A", accent: "#B8860B", icon: "🌤",
    mechanism: "Optimisme appris · Seligman", duration: "12 min",
    psycho: "L'optimisme n'est pas naïf s'il est fondé sur des faits. Le modèle des 3P — Permanence, Personnalisation, Périmètre — explique pourquoi certains rebondissent vite et d'autres non.",
    exercise: {
      title: "Les 3P de Seligman",
      type: "three_p",
      dimensions: [
        { p: "Permanence", pessimiste: "\"Ça sera toujours comme ça\"", optimiste: "\"C'est temporaire\"", icon: "⏱" },
        { p: "Personnalisation", pessimiste: "\"C'est ma faute\"", optimiste: "\"C'est une combinaison de facteurs\"", icon: "🎭" },
        { p: "Périmètre", pessimiste: "\"Ça ruine tout\"", optimiste: "\"C'est limité à ce domaine\"", icon: "🔲" },
      ]
    },
    task: "Prendre un échec récent. Appliquer les 3P pour en proposer une version optimiste réaliste."
  },
  {
    num: 14, week: 2, theme: "Bilan S2", title: "Intégration — Émotions positives comme carburant",
    color: "#F0C87A", accent: "#B8860B", icon: "🌟",
    mechanism: "Consolidation semaine 2", duration: "15 min",
    psycho: "Les émotions positives ne sont pas la cerise sur le gâteau. Elles sont le carburant de la résilience, de la créativité, des liens sociaux. Tu as commencé à les cultiver activement cette semaine.",
    exercise: {
      title: "Ratio de positivité — Losada",
      type: "ratio",
      info: "Le ratio optimal est 3 émotions positives pour 1 négative. En dessous : détresse. Au-dessus de 11 : irréalisme.",
      sliders: [
        { label: "Positives", color: "#B8860B" },
        { label: "Négatives", color: "#8B4040" },
      ]
    },
    task: "Calculer ton ratio de la semaine. Identifier 1 levier concret pour l'améliorer."
  },

  // SEMAINE 3 — SENS & VALEURS
  {
    num: 15, week: 3, theme: "Clarifier", title: "Identifier ses valeurs fondamentales",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "🧭",
    mechanism: "ACT — Clarification des valeurs", duration: "20 min",
    psycho: "Les valeurs ne sont pas des règles. Ce sont des directions — la boussole qui oriente nos choix. Quand nos actions sont alignées avec nos valeurs, on ressent un sentiment profond de cohérence. Quand elles ne le sont pas, on ressent une tension sourde.",
    exercise: {
      title: "Cartographie des valeurs",
      type: "values",
      domains: ["Famille", "Amour", "Amitié", "Travail", "Créativité", "Santé", "Apprentissage", "Liberté", "Contribution", "Courage", "Authenticité", "Spiritualité"]
    },
    task: "Sélectionner tes 5 valeurs les plus importantes. Classer par ordre de priorité."
  },
  {
    num: 16, week: 3, theme: "Aligner", title: "Mesurer l'écart valeurs — vie réelle",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "⚖️",
    mechanism: "Cohérence valeurs-actions", duration: "15 min",
    psycho: "L'incongruence entre ce qu'on valorise et ce qu'on fait est une des sources les plus profondes de mal-être. Aujourd'hui, on mesure cet écart — sans se juger — pour mieux agir.",
    exercise: {
      title: "Roue de l'alignement",
      type: "alignment_wheel",
      note: "Pour chacune de tes 5 valeurs : à quel point ta vie actuelle l'honore-t-elle ? (0–10)"
    },
    task: "Identifier la valeur la plus sous-honorée. Quelle micro-action pourrait rétablir l'alignement demain ?"
  },
  {
    num: 17, week: 3, theme: "Sens", title: "Trouver le sens dans le quotidien",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "🕯",
    mechanism: "Logothérapie · Frankl", duration: "15 min",
    psycho: "Viktor Frankl a survécu aux camps de concentration grâce à cette conviction : l'être humain peut tout endurer s'il a un pourquoi. Le sens ne se trouve pas — il se crée. Dans chaque acte, chaque relation, chaque épreuve.",
    exercise: {
      title: "Les 3 sources de sens de Frankl",
      type: "frankl",
      sources: [
        { name: "Par la création", icon: "🎨", desc: "Ce que tu crées, accomplis, produis. Ton travail, tes projets, tes actes." },
        { name: "Par l'expérience", icon: "❤️", desc: "Ce que tu vis, ressens, reçois. L'amour, la beauté, la vérité." },
        { name: "Par l'attitude", icon: "🏔", desc: "Face à une épreuve inévitable — le sens que tu choisis de lui donner." },
      ]
    },
    task: "Pour chaque source, identifier 1 exemple concret dans ta vie actuelle."
  },
  {
    num: 18, week: 3, theme: "Purpose", title: "Définir sa raison d'être — Ikigaï",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "🌸",
    mechanism: "Ikigaï · Convergence", duration: "20 min",
    psycho: "L'ikigaï japonais (\"raison d'être\") émerge à l'intersection de 4 dimensions. Ce n'est pas une révélation mystique — c'est une cartographie honnête de soi.",
    exercise: {
      title: "Les 4 cercles de l'Ikigaï",
      type: "ikigai",
      circles: [
        { label: "Ce que j'aime", icon: "❤️", color: "#E57373" },
        { label: "Ce en quoi je suis doué(e)", icon: "⭐", color: "#FFB74D" },
        { label: "Ce dont le monde a besoin", icon: "🌍", color: "#81C784" },
        { label: "Ce pour quoi je peux être payé(e)", icon: "💰", color: "#64B5F6" },
      ]
    },
    task: "Remplir les 4 cercles. Chercher 1 convergence entre eux — même partielle."
  },
  {
    num: 19, week: 3, theme: "Engagement", title: "Passer de la valeur à l'action engagée",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "🚀",
    mechanism: "ACT — Action engagée", duration: "15 min",
    psycho: "Une valeur sans action reste une intention. L'action engagée consiste à agir dans la direction de ses valeurs — même en présence d'inconfort, de doute, de peur. Le mouvement précède la motivation.",
    exercise: {
      title: "Plan d'action engagée",
      type: "action_plan",
      levels: [
        { label: "Micro-action (aujourd'hui)", icon: "⚡", example: "Appeler quelqu'un que j'ai négligé" },
        { label: "Action hebdomadaire", icon: "📅", example: "Reprendre une activité alignée avec ma valeur créativité" },
        { label: "Projet mensuel", icon: "🎯", example: "Lancer ce projet qui attend depuis 6 mois" },
      ]
    },
    task: "Définir 1 action à chaque niveau. Commencer la micro-action aujourd'hui."
  },
  {
    num: 20, week: 3, theme: "Obstacles", title: "Anticiper et traverser les obstacles intérieurs",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "🧗",
    mechanism: "WOOP · Oettingen", duration: "15 min",
    psycho: "La pensée positive seule ne suffit pas — elle peut même freiner l'action. La méthode WOOP combine le rêve et l'obstacle : c'est la formule scientifiquement validée pour transformer les intentions en actes.",
    exercise: {
      title: "Protocole WOOP",
      type: "woop",
      steps: [
        { letter: "W", word: "Wish", desc: "Quel est mon souhait pour les 30 prochains jours ?" },
        { letter: "O", word: "Outcome", desc: "Quel serait le meilleur résultat possible ?" },
        { letter: "O", word: "Obstacle", desc: "Quel obstacle intérieur pourrait bloquer ?" },
        { letter: "P", word: "Plan", desc: "Si [obstacle] alors je [action précise]." },
      ]
    },
    task: "Compléter un WOOP complet pour ton objectif principal de ce mois."
  },
  {
    num: 21, week: 3, theme: "Bilan S3", title: "Intégration — Vivre en cohérence",
    color: "#C4A0D4", accent: "#7A4FA5", icon: "🌀",
    mechanism: "Consolidation semaine 3", duration: "15 min",
    psycho: "Vivre en cohérence avec ses valeurs n'est pas un état permanent — c'est une pratique quotidienne, une boussole qu'on consulte et recalibre sans cesse. Tu as cette boussole maintenant.",
    exercise: {
      title: "Bilan semaine 3 — Cohérence & Sens",
      type: "week_bilan",
      questions: [
        "Quelle valeur ai-je le mieux honorée cette semaine ?",
        "Quelle action engagée m'a demandé le plus de courage ?",
        "Un moment où j'ai ressenti du sens profond ?",
        "Score d'alignement (0–10)"
      ]
    },
    task: "Relire ses 5 valeurs. Ajuster si nécessaire. Elles peuvent évoluer."
  },

  // SEMAINE 4 — RÉSILIENCE SOCIALE
  {
    num: 22, week: 4, theme: "Connexion", title: "Nourrir ses liens significatifs",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🤝",
    mechanism: "Capital social", duration: "15 min",
    psycho: "L'étude Harvard sur le bonheur (80 ans, 700 participants) a une conclusion claire : la qualité des relations est le prédicteur le plus fort de santé et de longévité. Pas la richesse, ni la célébrité. Les liens.",
    exercise: {
      title: "Cartographie relationnelle",
      type: "social_map",
      circles: [
        { label: "Cercle intime (2–5)", desc: "Confiance absolue" },
        { label: "Cercle proche (5–15)", desc: "Contacts réguliers" },
        { label: "Cercle social (15–50)", desc: "Connaissances" },
      ]
    },
    task: "Identifier 1 relation du cercle intime à nourrir activement cette semaine."
  },
  {
    num: 23, week: 4, theme: "Altruisme", title: "Donner comme pratique de bien-être",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🎁",
    mechanism: "Psychologie de l'altruisme", duration: "10 min",
    psycho: "Aider les autres active les mêmes zones de récompense dans le cerveau que recevoir. L'altruisme renforce l'estime de soi, réduit le stress et augmente le sentiment de sens.",
    exercise: {
      title: "Les 5 actes de bonté — Lyubomirsky",
      type: "kindness",
      note: "Pratiquer 5 actes de bonté en 1 journée augmente le bien-être de façon mesurable.",
      examples: [
        "Laisser passer quelqu'un devant toi",
        "Écrire un remerciement sincère",
        "Offrir ton aide spontanément",
        "Faire un compliment authentique",
        "Donner de ton temps"
      ]
    },
    task: "Réaliser 5 actes de bonté aujourd'hui. Observer l'effet sur ton propre état."
  },
  {
    num: 24, week: 4, theme: "Pardonner", title: "Le pardon comme libération personnelle",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🕊",
    mechanism: "Psychologie du pardon · Enright", duration: "15 min",
    psycho: "Le pardon n'est pas pour l'autre. C'est pour toi. Porter une rancœur, c'est boire du poison en espérant que l'autre en souffre. Le pardon libère l'énergie psychique.",
    exercise: {
      title: "4 étapes du pardon",
      type: "forgiveness",
      steps: [
        { num: 1, label: "Décider", desc: "Se libérer soi-même." },
        { num: 2, label: "Comprendre", desc: "Le contexte de l'autre." },
        { num: 3, label: "Compassion", desc: "Reconnaître la part humaine." },
        { num: 4, label: "Lâcher", desc: "Vivre au présent." },
      ]
    },
    task: "Identifier 1 rancœur que tu portes. Traverser les 4 étapes en 15 minutes d'écriture."
  },
  {
    num: 25, week: 4, theme: "Corps", title: "Le corps comme pilier de la résilience",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🏃",
    mechanism: "Neurosciences — Corps & cerveau", duration: "15 min",
    psycho: "Le cerveau et le corps ne sont pas séparés. L'exercice physique est l'antidépresseur le mieux documenté qui soit — sans effets secondaires.",
    exercise: {
      title: "Bilan des 3 piliers biologiques",
      type: "bio_pillars",
      pillars: [
        { label: "Mouvement", icon: "🏃", target: "150 min / semaine", metric: "Activité" },
        { label: "Sommeil", icon: "🌙", target: "7–9h régulières", metric: "Qualité" },
        { label: "Nutrition", icon: "🥗", target: "Anti-inflammatoire", metric: "Équilibre" },
      ]
    },
    task: "Identifier le pilier le plus déficitaire. Définir 1 changement concret."
  },
  {
    num: 26, week: 4, theme: "Adversité", title: "La croissance post-traumatique",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🌳",
    mechanism: "Post-Traumatic Growth · Tedeschi", duration: "15 min",
    psycho: "La résilience n'est pas de rebondir comme avant. C'est souvent de revenir différent — plus fort, plus sage, plus ancré.",
    exercise: {
      title: "Cartographie de ta résilience",
      type: "resilience_map",
      domains: [
        { label: "Forces révélées", icon: "💪" },
        { label: "Relations approfondies", icon: "🤝" },
        { label: "Nouvelles priorités", icon: "🧭" },
        { label: "Sens trouvé", icon: "🕯" },
      ]
    },
    task: "Penser à une épreuve passée. Identifier un élément positif construit."
  },
  {
    num: 27, week: 4, theme: "Écrire", title: "L'écriture expressive comme outil de résilience",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "✍️",
    mechanism: "Expressive writing · Pennebaker", duration: "20 min",
    psycho: "20 minutes d'écriture sur une expérience émotionnelle difficile favorise l'intégration narrative — la paix avec son histoire.",
    exercise: {
      title: "Protocole Pennebaker",
      type: "writing",
      prompt: "Écris sans t'arrêter pendant 20 minutes sur une expérience émotionnelle difficile de ta vie. Ne te censure pas."
    },
    task: "Écrire 20 minutes. Pas de relecture immédiate."
  },
  {
    num: 28, week: 4, theme: "Gratitude (2)", title: "La lettre de gratitude — acte final",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "💌",
    mechanism: "Gratitude expressive · Seligman", duration: "20 min",
    psycho: "Écrire une lettre de gratitude à quelqu'un qui a eu un impact positif est l'une des interventions les plus fortes en psychologie positive.",
    exercise: {
      title: "La lettre de gratitude de Seligman",
      type: "gratitude_letter",
      structure: [
        "Destinataire ?",
        "Acte concret ?",
        "Impact sur ta vie ?",
        "Message non-dit ?"
      ]
    },
    task: "Écrire la lettre complète. Prévoir de la remettre ou la lire."
  },
  {
    num: 29, week: 4, theme: "Intégrer", title: "Construire son système de bien-être durable",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🏛",
    mechanism: "PERMA consolidé", duration: "20 min",
    psycho: "Le modèle PERMA identifie 5 piliers du bien-être durable. Aujourd'hui, tu construis ton architecture personnelle.",
    exercise: {
      title: "Architecture personnelle PERMA",
      type: "perma",
      pillars: [
        { letter: "P", label: "Positive Emotions", icon: "😊", question: "Tes sources quotidiennes ?" },
        { letter: "E", label: "Engagement", icon: "🎯", question: "Tes activités Flow ?" },
        { letter: "R", label: "Relationships", icon: "🤝", question: "Tes 3 piliers sociaux ?" },
        { letter: "M", label: "Meaning", icon: "🕯", question: "Ton pourquoi central ?" },
        { letter: "A", label: "Accomplishment", icon: "🏆", question: "Tes objectifs de sens ?" },
      ]
    },
    task: "Remplir chaque pilier. C'est ton plan de route."
  },
  {
    num: 30, week: 4, theme: "Célébrer", title: "Bilan final — Portrait de ta résilience",
    color: "#A0C0D4", accent: "#3A6A8A", icon: "🌅",
    mechanism: "Consolidation globale", duration: "20 min",
    psycho: "30 jours. Des outils intégrés, des pratiques installées, une connaissance plus profonde de toi-même. C'est la fondation.",
    exercise: {
      title: "Portrait de résilience — Avant / Après",
      type: "final_bilan",
      sections: [
        { label: "S1 — Pleine conscience" },
        { label: "S2 — Émotions positives" },
        { label: "S3 — Sens & Valeurs" },
        { label: "S4 — Résilience sociale" },
      ]
    },
    task: "Compléter le portrait. Le sauvegarder. Y revenir dans 3 mois."
  }
];

function ArrivalExercise({ steps }: { steps: string[] }) {
  return (
    <View style={{ gap: 10 }}>
      {steps.map((s, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12, padding: 16, borderRadius: 12, backgroundColor: "rgba(158,196,176,0.06)", borderColor: "rgba(61,138,100,0.15)", borderWidth: 1 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(61,138,100,0.2)", borderColor: "rgba(61,138,100,0.3)", borderWidth: 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 11, color: "#9EC4B0", fontFamily: FONTS.mono, fontWeight: "700" }}>{i + 1}</Text>
          </View>
          <Text style={{ flex: 1, fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

function MappingExercise({ layers }: { layers: any[] }) {
  return (
    <View style={{ gap: 8 }}>
      {layers.map((l, i) => (
        <View key={i} style={{ padding: 12, borderRadius: 12, backgroundColor: "rgba(158,196,176,0.05)", borderColor: "rgba(61,138,100,0.12)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
            <Text>{l.icon}</Text>
            <Text style={{ fontSize: 10, color: "#9EC4B0", fontFamily: FONTS.mono, letterSpacing: 1 }}>{l.label.toUpperCase()}</Text>
          </View>
          <Text style={{ fontSize: 12, color: "#555", fontFamily: FONTS.serif, fontStyle: "italic" }}>{l.example}</Text>
        </View>
      ))}
    </View>
  );
}

function Breathing3Exercise({ techniques }: { techniques: any[] }) {
  const [active, setActive] = useState(0);
  return (
    <View>
      <View style={{ flexDirection: "row", gap: 6, marginBottom: 16 }}>
        {techniques.map((t, i) => (
          <TouchableOpacity key={i} onPress={() => setActive(i)} style={{ flex: 1, padding: 10, borderRadius: 10, backgroundColor: active === i ? "rgba(61,138,100,0.2)" : "rgba(255,255,255,0.04)", borderColor: active === i ? "rgba(61,138,100,0.4)" : "transparent", borderWidth: 1.5, alignItems: "center" }}>
            <Text style={{ fontSize: 24 }}>{t.icon}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ padding: 18, borderRadius: 14, backgroundColor: "rgba(61,138,100,0.06)", borderColor: "rgba(61,138,100,0.15)", borderWidth: 1 }}>
        <Text style={{ fontSize: 14, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif, marginBottom: 6 }}>{techniques[active].name}</Text>
        <Text style={{ fontSize: 12, color: "#9EC4B0", fontFamily: FONTS.mono, marginBottom: 8 }}>{techniques[active].pattern}</Text>
        <Text style={{ fontSize: 12, color: "#666", fontFamily: FONTS.mono }}>{techniques[active].usage}</Text>
      </View>
    </View>
  );
}

function ControlCircle({ zones }: { zones: any[] }) {
  return (
    <View style={{ gap: 8 }}>
      {zones.map((z, i) => (
        <View key={i} style={{ padding: 14, borderRadius: 12, backgroundColor: `${z.color}11`, borderColor: `${z.color}33`, borderWidth: 1 }}>
          <Text style={{ fontSize: 10, color: z.color, fontFamily: FONTS.mono, letterSpacing: 1, marginBottom: 8 }}>{z.label.toUpperCase()}</Text>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {z.items.map((item: string, jIdx: number) => (
              <View key={jIdx} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, backgroundColor: `${z.color}18` }}>
                <Text style={{ fontSize: 10, color: z.color === "#444" ? "#888" : z.color, fontFamily: FONTS.mono }}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function InformalExercise({ rituals }: { rituals: any[] }) {
  const [checked, setChecked] = useState<number[]>([]);
  const toggle = (i: number) => setChecked(checked.includes(i) ? checked.filter(x => x !== i) : [...checked, i]);
  return (
    <View style={{ gap: 8 }}>
      {rituals.map((r, i) => (
        <TouchableOpacity key={i} onPress={() => toggle(i)} style={{ padding: 14, borderRadius: 12, backgroundColor: checked.includes(i) ? "rgba(61,138,100,0.1)" : "rgba(157,196,176,0.04)", borderColor: checked.includes(i) ? "rgba(61,138,100,0.35)" : "rgba(157,196,176,0.1)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ width: 18, height: 18, borderRadius: 5, backgroundColor: checked.includes(i) ? "#3D8A64" : "rgba(255,255,255,0.06)", borderColor: checked.includes(i) ? "transparent" : "rgba(255,255,255,0.15)", borderWidth: 1, alignItems: "center", justifyContent: "center" }}>
              {checked.includes(i) && <Ionicons name="checkmark" size={12} color="white" />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, color: checked.includes(i) ? "#9EC4B0" : "#888", fontFamily: FONTS.mono, letterSpacing: 1, marginBottom: 4 }}>{r.action.toUpperCase()}</Text>
              <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{r.instruction}</Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function RainExercise({ steps }: { steps: any[] }) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <View style={{ gap: 8 }}>
      {steps.map((s, i) => (
        <TouchableOpacity key={i} onPress={() => setActive(active === i ? null : i)} style={{ padding: 14, borderRadius: 12, backgroundColor: active === i ? "rgba(61,138,100,0.1)" : "rgba(157,196,176,0.04)", borderColor: active === i ? "rgba(61,138,100,0.35)" : "rgba(157,196,176,0.1)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: "#3D8A64", fontFamily: FONTS.mono }}>{s.letter}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif, marginBottom: active === i ? 4 : 0 }}>{s.word}</Text>
              {active === i && <Text style={{ fontSize: 12, color: "#3a3a3a", fontFamily: FONTS.serif }}>{s.desc}</Text>}
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function RatioExercise({ info, sliders }: { info: string, sliders: any[] }) {
  const [vals, setVals] = useState([7, 3]);
  const ratio = vals[1] > 0 ? (vals[0] / vals[1]).toFixed(1) : "∞";
  const isGood = vals[1] > 0 && vals[0] / vals[1] >= 3;
  return (
    <View>
      <Text style={{ fontSize: 12, color: "#888", fontFamily: FONTS.serif, fontStyle: "italic", marginBottom: 16 }}>{info}</Text>
      {sliders.map((s, i) => (
        <View key={i} style={{ marginBottom: 14 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
            <Text style={{ fontSize: 12, color: "#3a3a3a", fontFamily: FONTS.mono }}>{s.label}</Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: "#1a1a1a", fontFamily: FONTS.mono }}>{vals[i]}/10</Text>
          </View>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.05)" }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: s.color, width: `${vals[i] * 10}%` }} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
             {[0,1,2,3,4,5,6,7,8,9,10].map(v => (
               <TouchableOpacity key={v} onPress={() => setVals(vals.map((curr, idx) => idx === i ? v : curr))} style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
                 <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: vals[i] === v ? 'white' : 'transparent' }} />
               </TouchableOpacity>
             ))}
          </View>
        </View>
      ))}
      <View style={{ padding: 14, borderRadius: 12, backgroundColor: isGood ? "rgba(61,138,100,0.1)" : "rgba(139,64,64,0.1)", borderColor: isGood ? "rgba(61,138,100,0.3)" : "rgba(139,64,64,0.3)", borderWidth: 1, alignItems: "center" }}>
        <Text style={{ fontSize: 11, color: "#666", fontFamily: FONTS.mono, letterSpacing: 1, marginBottom: 4 }}>RATIO DE POSITIVITÉ</Text>
        <Text style={{ fontSize: 22, color: isGood ? "#9EC4B0" : "#E57373", fontWeight: "700", fontFamily: FONTS.mono }}>{ratio}:1</Text>
        <Text style={{ fontSize: 10, color: "#555", fontFamily: FONTS.mono, marginTop: 4 }}>{isGood ? "✓ OPTIMAL (≥ 3:1)" : "⚠ SEUIL NON ATTEINT (3:1)"}</Text>
      </View>
    </View>
  );
}

function ValuesExercise({ domains }: { domains: string[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (v: string) => {
    if (selected.includes(v)) setSelected(selected.filter(x => x !== v));
    else if (selected.length < 5) setSelected([...selected, v]);
  };
  return (
    <View>
      <Text style={{ fontSize: 10, color: "#7A4FA5", fontFamily: FONTS.mono, letterSpacing: 1, marginBottom: 12 }}>SÉLECTIONNE TES 5 VALEURS ({selected.length}/5)</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {domains.map((v, i) => (
          <TouchableOpacity key={i} onPress={() => toggle(v)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: selected.includes(v) ? "rgba(122,79,165,0.25)" : "rgba(196,160,212,0.06)", borderColor: selected.includes(v) ? "rgba(122,79,165,0.5)" : "rgba(196,160,212,0.12)", borderWidth: 1.5 }}>
            <Text style={{ fontSize: 12, color: selected.includes(v) ? "#C4A0D4" : "#666", fontFamily: FONTS.serif }}>{v}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function IkigaiExercise({ circles }: { circles: any[] }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {circles.map((c, i) => (
        <View key={i} style={{ width: '48%', padding: 14, borderRadius: 14, backgroundColor: `${c.color}11`, borderColor: `${c.color}33`, borderWidth: 1 }}>
          <Text style={{ fontSize: 24, marginBottom: 6 }}>{c.icon}</Text>
          <Text style={{ fontSize: 10, color: c.color, fontFamily: FONTS.mono, marginBottom: 6 }}>{c.label.toUpperCase()}</Text>
          <View style={{ height: 1, backgroundColor: `${c.color}22`, marginBottom: 8 }} />
          <View style={{ height: 20, borderRadius: 4, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1, borderStyle: "dashed" }} />
        </View>
      ))}
    </View>
  );
}

function WeekBilanExercise({ questions }: { questions: string[] }) {
  const [answers, setAnswers] = useState<string[]>(new Array(questions.length).fill(""));
  return (
    <View style={{ gap: 12 }}>
      {questions.map((q, i) => (
        <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1 }}>
          <Text style={{ fontSize: 13, color: "#9EC4B0", fontFamily: FONTS.mono, marginBottom: 8 }}>{q}</Text>
          <View style={{ height: 40, borderRadius: 8, backgroundColor: "rgba(0,0,0,0.2)", borderColor: "rgba(158,196,176,0.15)", borderWidth: 1, borderStyle: "dashed", justifyContent: "center", paddingHorizontal: 10 }}>
            <Text style={{ fontSize: 12, color: "#555", fontFamily: FONTS.serif, fontStyle: "italic" }}>Écris ta réflexion ici...</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function WoopExercise({ steps }: { steps: any[] }) {
  return (
    <View style={{ gap: 10 }}>
       {steps.map((s, i) => (
         <View key={i} style={{ padding: 14, borderRadius: 12, backgroundColor: "rgba(196,160,212,0.05)", borderColor: "rgba(122,79,165,0.2)", borderWidth: 1 }}>
           <View style={{ flexDirection: "row", gap: 10, marginBottom: 4 }}>
             <Text style={{ fontSize: 14, fontWeight: "800", color: "#C4A0D4", fontFamily: FONTS.mono }}>{s.letter}</Text>
             <Text style={{ fontSize: 11, color: "#7A4FA5", fontFamily: FONTS.mono, letterSpacing: 1 }}>{s.word.toUpperCase()}</Text>
           </View>
           <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{s.desc}</Text>
         </View>
       ))}
    </View>
  );
}

function ConnectionExercise({ acts }: { acts: any[] }) {
  return (
    <View style={{ gap: 8 }}>
      {acts.map((a, i) => (
        <View key={i} style={{ padding: 14, borderRadius: 14, backgroundColor: "rgba(240,200,122,0.04)", borderColor: "rgba(184,134,11,0.15)", borderWidth: 1 }}>
          <Text style={{ fontSize: 13, color: "#F0C87A", fontWeight: "700", fontFamily: FONTS.serif, marginBottom: 4 }}>{a.label}</Text>
          <Text style={{ fontSize: 12, color: "#888", fontFamily: FONTS.serif, lineHeight: 18 }}>{a.desc}</Text>
        </View>
      ))}
    </View>
  );
}

function FinalBilanExercise({ sections }: { sections: any[] }) {
  return (
    <View style={{ gap: 12 }}>
      {sections.map((s, i) => (
        <View key={i} style={{ padding: 16, borderRadius: 14, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: 14, color: "#1a1a1a", fontFamily: FONTS.serif }}>{s.label}</Text>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {[1, 2, 3, 4, 5].map(v => (
              <View key={v} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(158,196,176,0.3)" }} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function PermaExercise({ pillars }: { pillars: any[] }) {
  return (
    <View style={{ gap: 8 }}>
      {pillars.map((p, i) => (
        <View key={i} style={{ padding: 14, borderRadius: 12, backgroundColor: "rgba(160,192,212,0.05)", borderColor: "rgba(58,106,138,0.2)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 6 }}>
            <Text style={{ fontSize: 18 }}>{p.icon}</Text>
            <Text style={{ fontSize: 11, color: "#A0C0D4", fontFamily: FONTS.mono, letterSpacing: 1 }}>{p.label.toUpperCase()}</Text>
          </View>
          <Text style={{ fontSize: 13, color: "#888", fontStyle: "italic", fontFamily: FONTS.serif }}>{p.question}</Text>
        </View>
      ))}
    </View>
  );
}

function ThreePExercise({ dimensions }: { dimensions: any[] }) {
  return (
    <View style={{ gap: 10 }}>
      {dimensions.map((d, i) => (
        <View key={i} style={{ padding: 14, borderRadius: 14, backgroundColor: "rgba(240,200,122,0.04)", borderColor: "rgba(184,134,11,0.15)", borderWidth: 1 }}>
           <View style={{ flexDirection: "row", gap: 8, marginBottom: 8, alignItems: "center" }}>
             <Text>{d.icon}</Text>
             <Text style={{ fontSize: 12, color: "#F0C87A", fontWeight: "700", fontFamily: FONTS.mono }}>{d.p.toUpperCase()}</Text>
           </View>
           <View style={{ flexDirection: "row", gap: 8 }}>
             <View style={{ flex: 1, padding: 8, borderRadius: 8, backgroundColor: "rgba(139,64,64,0.1)" }}>
               <Text style={{ fontSize: 10, color: "#E57373", fontFamily: FONTS.serif, fontStyle: "italic" }}>{d.pessimiste}</Text>
             </View>
             <View style={{ flex: 1, padding: 8, borderRadius: 8, backgroundColor: "rgba(61,138,100,0.1)" }}>
               <Text style={{ fontSize: 10, color: "#9EC4B0", fontFamily: FONTS.serif, fontStyle: "italic" }}>{d.optimiste}</Text>
             </View>
           </View>
        </View>
      ))}
    </View>
  );
}

function ListExercise({ items, color }: { items: any[], color: string }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((item, i) => (
        <View key={i} style={{ padding: 14, borderRadius: 12, backgroundColor: `${color}06`, borderColor: `${color}22`, borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 4 }}>
             {item.icon && <Text>{item.icon}</Text>}
             <Text style={{ fontSize: 11, color: color, fontFamily: FONTS.mono, letterSpacing: 1 }}>{item.label?.toUpperCase() || item.name?.toUpperCase()}</Text>
          </View>
          <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{item.desc || item.example || item.instruction}</Text>
        </View>
      ))}
    </View>
  );
}

function AlignmentWheelExercise({ note }: { note: string }) {
    return (
        <View style={{ alignItems: 'center', padding: 20, borderRadius: 16, backgroundColor: "rgba(196,160,212,0.05)", borderColor: "rgba(122,79,165,0.2)", borderWidth: 1 }}>
            <Text style={{ fontSize: 12, color: "#888", textAlign: 'center', fontStyle: 'italic', marginBottom: 20 }}>{note}</Text>
            <View style={{ width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: "#7A4FA5", borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="compass-outline" size={40} color="#7A4FA5" />
            </View>
        </View>
    );
}

function FlowMapExercise({ axes }: { axes: any }) {
    return (
        <View style={{ padding: 16, borderRadius: 16, backgroundColor: "rgba(240,200,122,0.04)", borderColor: "rgba(184,134,11,0.15)", borderWidth: 1 }}>
            <View style={{ height: 120, width: '100%', borderLeftWidth: 1, borderBottomWidth: 1, borderColor: '#666', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ position: 'absolute', left: -40, top: '40%', fontSize: 9, color: '#666', transform: [{ rotate: '-90deg' }] }}>{axes.y.toUpperCase()}</Text>
                <Text style={{ position: 'absolute', bottom: -20, fontSize: 9, color: '#666' }}>{axes.x.toUpperCase()}</Text>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#B8860B33", alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 10, color: "#F0C87A", fontWeight: '700' }}>FLOW</Text>
                </View>
            </View>
        </View>
    );
}

function ExercisePanel({ day }: { day: any }) {
  const ex = day.exercise;
  const wc = WEEKS[day.week - 1];
  switch (ex.type) {
    case "arrival": return <ArrivalExercise steps={ex.steps} />;
    case "mapping": return <MappingExercise layers={ex.layers} />;
    case "breathing3": return <Breathing3Exercise techniques={ex.techniques} />;
    case "control_circle": return <ControlCircle zones={ex.zones} />;
    case "informal": return <InformalExercise rituals={ex.rituals} />;
    case "rain": return <RainExercise steps={ex.steps} />;
    case "ratio": return <RatioExercise info={ex.info} sliders={ex.sliders} />;
    case "values": return <ValuesExercise domains={ex.domains} />;
    case "ikigai": return <IkigaiExercise circles={ex.circles} />;
    case "week_bilan": return <WeekBilanExercise questions={ex.questions} />;
    case "woop": return <WoopExercise steps={ex.steps} />;
    case "connection": return <ConnectionExercise acts={ex.acts} />;
    case "final_bilan": return <FinalBilanExercise sections={ex.sections} />;
    case "perma": return <PermaExercise pillars={ex.pillars} />;
    case "three_p": return <ThreePExercise dimensions={ex.dimensions} />;
    case "gratitude": return <ListExercise items={ex.levels} color={wc.accent} />;
    case "savoring": return <ListExercise items={ex.techniques} color={wc.accent} />;
    case "resources": return <ListExercise items={ex.categories} color={wc.accent} />;
    case "forgiveness": return <ListExercise items={ex.steps} color={wc.accent} />;
    case "bio_pillars": return <ListExercise items={ex.pillars} color={wc.accent} />;
    case "resilience_map": return <ListExercise items={ex.domains} color={wc.accent} />;
    case "frankl": return <ListExercise items={ex.sources} color={wc.accent} />;
    case "action_plan": return <ListExercise items={ex.levels} color={wc.accent} />;
    case "alignment_wheel": return <AlignmentWheelExercise note={ex.note} />;
    case "flow_map": return <FlowMapExercise axes={ex.axes} />;
    case "kindness": return (
        <View style={{ gap: 8 }}>
            {ex.examples.map((e: string, i: number) => (
                <View key={i} style={{ padding: 12, borderRadius: 10, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1 }}>
                    <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>• {e}</Text>
                </View>
            ))}
        </View>
    );
    default: return (
      <View style={{ padding: 16, borderRadius: 12, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1 }}>
        <Text style={{ color: "#777", fontFamily: FONTS.mono, fontSize: 11 }}>{ex.title}</Text>
        <Text style={{ color: "#555", fontFamily: FONTS.serif, fontSize: 12, marginTop: 8 }}>Réalisez cet exercice selon les instructions de la psychoéducation ci-dessus.</Text>
      </View>
    );
  }
}

export default function PsychologyThirtyDayScreen() {
  const [view, setView] = useState<"overview" | "detail">("detail");
  const [activeDay, setActiveDay] = useState(0);
  const [completedDays, setCompletedDays] = useState<boolean[]>(new Array(30).fill(false));

  const isDayUnlocked = (index: number) => {
    if (index === 0) return true;
    return completedDays[index - 1];
  };

  const isLocked = !isDayUnlocked(activeDay);
  const isProgramFinished = completedDays.every(d => d);

  const resetProgress = async () => {
    Alert.alert(
      "Réinitialiser le parcours",
      "Voulez-vous vraiment recommencer ce programme à zéro ? Toutes vos validations seront effacées.",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Recommencer", 
          style: "destructive",
          onPress: async () => {
            const resetDays = new Array(DAYS.length).fill(false);
            setCompletedDays(resetDays);
            await AsyncStorage.setItem('@psychology_30day_completed', JSON.stringify(resetDays));
            setActiveDay(0);
            setView("detail");
          }
        }
      ]
    );
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      const saved = await AsyncStorage.getItem('@psychology_30day_completed');
      if (saved) setCompletedDays(JSON.parse(saved));
    } catch (e) {}
  };

  const validateDay = async () => {
    const newCompleted = [...completedDays];
    newCompleted[activeDay] = true;
    
    if (activeDay === DAYS.length - 1) {
      // Programme achevé
      const resetDays = new Array(DAYS.length).fill(false);
      setCompletedDays(resetDays);
      await AsyncStorage.setItem('@psychology_30day_completed', JSON.stringify(resetDays));
      await AsyncStorage.setItem('@psychology_30day_finished', 'true');
      Alert.alert("Félicitations !", "Vous avez terminé le programme de 30 jours. Votre progression a été réinitialisée.", [
        { text: "Super", onPress: () => navigation.goBack() }
      ]);
    } else {
      setCompletedDays(newCompleted);
      await AsyncStorage.setItem('@psychology_30day_completed', JSON.stringify(newCompleted));
    }
  };
  const day = DAYS[activeDay];
  const wc = WEEKS[day.week - 1];
  const navigation = useNavigation();

  return (
    <View style={{ flex: 1, backgroundColor: "#F7F5F2" }}>
      <LinearGradient
          colors={[`${wc.color}22`, '#F7F5F2']}
          start={{ x: 0.8, y: 0.2 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFillObject}
      />
      
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ paddingRight: 20 }}>
                <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
            </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={{ marginBottom: 32 }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: wc.color, marginRight: 10, shadowColor: wc.color, shadowRadius: 8, elevation: 4 }} />
              <Text style={{ fontSize: 10, fontFamily: FONTS.mono, color: wc.color, letterSpacing: 3, textTransform: "uppercase" }}>
                Vitalia · Module Déstresser
              </Text>
            </View>
            <Text style={{ fontSize: 28, color: "#1a1a1a", fontFamily: FONTS.serif, lineHeight: 34 }}>
              Programme <Text style={{ fontStyle: "italic", color: wc.color }}>30 jours</Text>
            </Text>
            <Text style={{ marginTop: 8, color: "#888", fontSize: 14, fontFamily: FONTS.mono }}>
              Résilience & bien-être durable — PERMA
            </Text>
          </View>

          {/* Toggle */}
          <View style={{ flexDirection: "row", marginBottom: 28, backgroundColor: "#EDE9E3", padding: 4, borderRadius: 14, alignSelf: "flex-start" }}>
            {["detail", "overview"].map(v => (
              <TouchableOpacity key={v} onPress={() => setView(v as any)} style={{
                paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10,
                backgroundColor: view === v ? "#FFFFFF" : "transparent",
                shadowColor: view === v ? '#000' : 'transparent',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: view === v ? 0.08 : 0,
                shadowRadius: 6,
                elevation: view === v ? 3 : 0,
              }}>
                <Text style={{ color: view === v ? "#1a1a1a" : "#888", fontSize: 12, fontFamily: FONTS.mono, letterSpacing: 1, fontWeight: view === v ? '700' : '400' }}>
                  {v === "detail" ? "DÉTAIL JOUR" : "VUE GLOBALE"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {view === "overview" ? (
            <View>
              {/* All Days */}
              {WEEKS.map((w) => (
                <View key={w.num} style={{ marginBottom: 28 }}>
                  {/* Week header */}
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
                    <Text style={{ fontSize: 18 }}>{w.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 9, color: w.accent, fontFamily: FONTS.mono, letterSpacing: 2 }}>SEMAINE {w.num} · {w.days}</Text>
                      <Text style={{ fontSize: 14, color: "#1a1a1a", fontWeight: "700", fontFamily: FONTS.serif }}>{w.label}</Text>
                    </View>
                  </View>

                  {/* Day cards */}
                  <View style={{ gap: 10 }}>
                    {DAYS.filter(d => d.week === w.num).map((d) => {
                      const isActive = activeDay === d.num - 1;
                      const isCompleted = completedDays[d.num - 1];
                      const isUnlocked = isDayUnlocked(d.num - 1);
                      return (
                        <TouchableOpacity
                          key={d.num}
                          onPress={() => { if (isUnlocked) { setActiveDay(d.num - 1); setView("detail"); } }}
                          style={{
                            flexDirection: "row", alignItems: "center",
                            padding: 14, borderRadius: 16,
                            backgroundColor: isActive ? `${w.color}22` : "#FFFFFF",
                            borderWidth: 1.5,
                            borderColor: isActive ? `${w.accent}55` : "#EDE9E3",
                            opacity: isUnlocked ? 1 : 0.5,
                          }}
                        >
                          <View style={{
                            width: 44, height: 44, borderRadius: 12,
                            backgroundColor: isActive ? `${w.color}35` : '#F5F2EE',
                            justifyContent: "center", alignItems: "center",
                            marginRight: 14
                          }}>
                            <Text style={{ fontSize: 22 }}>{!isUnlocked ? "🔒" : d.icon}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 9, color: isActive ? w.accent : "#888", fontFamily: FONTS.mono, letterSpacing: 1.5, marginBottom: 2 }}>J{d.num} · {d.duration}</Text>
                            <Text style={{ fontSize: 14, color: "#1a1a1a", fontFamily: FONTS.serif, fontWeight: "600" }} numberOfLines={1}>
                              {!isUnlocked ? "Contenu verrouillé" : d.theme}
                            </Text>
                            <Text style={{ fontSize: 11, color: "#888", fontFamily: FONTS.serif, fontStyle: 'italic' }} numberOfLines={1}>
                              {isUnlocked ? d.title : ""}
                            </Text>
                          </View>
                          {isCompleted ? (
                            <Ionicons name="checkmark-circle" size={20} color={w.accent} />
                          ) : !isUnlocked ? (
                            <Ionicons name="lock-closed" size={16} color="#CCC" />
                          ) : (
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: isActive ? w.accent : "#D5D0CA" }} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}

              {isProgramFinished && (
                <View style={{ marginBottom: 32, padding: 24, borderRadius: 20, backgroundColor: "#FFFFFF", borderColor: "#EDE9E3", borderWidth: 1 }}>
                  <Text style={{ color: "#777", fontFamily: FONTS.mono, fontSize: 10, letterSpacing: 2, marginBottom: 16, textAlign: 'center' }}>PROGRAMME COMPLÉTÉ</Text>
                  <TouchableOpacity 
                    onPress={resetProgress}
                    style={{ 
                      padding: 16, 
                      borderRadius: 12, 
                      backgroundColor: "rgba(48,90,128,0.08)", 
                      borderColor: "rgba(48,90,128,0.3)", 
                      borderWidth: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10
                    }}
                  >
                    <Ionicons name="refresh" size={20} color="white" />
                    <Text style={{ color: "#1a1a1a", fontFamily: FONTS.mono, fontSize: 13, fontWeight: "700" }}>RECOMMENCER À ZÉRO</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <View>
              {/* Day navigation with arrows */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 24, gap: 12 }}>
                <TouchableOpacity 
                   onPress={() => setActiveDay(Math.max(0, activeDay - 1))}
                   disabled={activeDay === 0}
                   style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: activeDay === 0 ? '#EDE9E3' : '#1a1a1a', justifyContent: 'center', alignItems: 'center', opacity: activeDay === 0 ? 0.4 : 1 }}
                >
                  <Ionicons name="chevron-back" size={26} color={activeDay === 0 ? '#888' : '#FFF'} />
                </TouchableOpacity>

                <View style={{ 
                  flex: 1, height: 52, borderRadius: 16, 
                  backgroundColor: `${wc.color}18`,
                  borderColor: `${wc.accent}33`, borderWidth: 1.5,
                  justifyContent: 'center', alignItems: 'center' 
                }}>
                  <Text style={{ color: wc.accent, fontSize: 15, fontFamily: FONTS.mono, fontWeight: '800', letterSpacing: 2 }}>JOUR {day.num} / {DAYS.length}</Text>
                </View>

                <TouchableOpacity 
                   onPress={() => {
                     if (completedDays[activeDay]) {
                        setActiveDay(Math.min(DAYS.length - 1, activeDay + 1));
                     }
                   }}
                   disabled={activeDay === DAYS.length - 1 || !completedDays[activeDay]}
                   style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: (!completedDays[activeDay] || activeDay === DAYS.length - 1) ? '#EDE9E3' : '#1a1a1a', justifyContent: 'center', alignItems: 'center', opacity: (activeDay === DAYS.length - 1 || !completedDays[activeDay]) ? 0.4 : 1 }}
                 >
                   <Ionicons name={!completedDays[activeDay] && activeDay !== DAYS.length - 1 ? "lock-closed" : "chevron-forward"} size={!completedDays[activeDay] && activeDay !== DAYS.length - 1 ? 20 : 26} color={(!completedDays[activeDay] || activeDay === DAYS.length - 1) ? '#888' : '#FFF'} />
                </TouchableOpacity>
              </View>

              {/* Day info */}
              <View style={{ padding: 22, borderRadius: 20, marginBottom: 20, backgroundColor: `${wc.color}10`, borderColor: `${wc.accent}33`, borderWidth: 1.5 }}>
                <View style={{ flexDirection: "row", gap: 16 }}>
                  <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: `${wc.color}20`, borderColor: `${wc.accent}44`, borderWidth: 1, justifyContent: "center", alignItems: "center" }}>
                    <Text style={{ fontSize: 24 }}>{day.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                      <Text style={{ fontSize: 10, color: wc.accent, fontFamily: FONTS.mono, letterSpacing: 2 }}>JOUR {day.num}</Text>
                      <View style={{ marginLeft: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: "rgba(0,0,0,0.05)" }}>
                        <Text style={{ fontSize: 9, color: "#666", fontFamily: FONTS.mono }}>{day.duration}</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 20, color: "#1a1a1a", fontFamily: FONTS.serif }}>{day.theme}</Text>
                    <Text style={{ fontSize: 14, color: "#888", fontStyle: "italic", fontFamily: FONTS.serif }}>{day.title}</Text>
                  </View>
                </View>
              </View>

              {/* Psycho */}
              <View style={{ padding: 20, borderRadius: 14, marginBottom: 20, backgroundColor: "#FFFFFF", borderColor: "#EDE9E3", borderWidth: 1, borderLeftColor: `${wc.accent}66`, borderLeftWidth: 4 }}>
                <Text style={{ fontSize: 10, color: "#777", fontFamily: FONTS.mono, letterSpacing: 2, marginBottom: 8 }}>PSYCHOÉDUCATION</Text>
                <Text style={{ fontSize: 15, color: "#3a3a3a", lineHeight: 24, fontStyle: "italic", fontFamily: FONTS.serif }}>"{day.psycho}"</Text>
              </View>

              {/* Exercise */}
              <View style={{ padding: 20, borderRadius: 16, marginBottom: 20, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1 }}>
                <Text style={{ fontSize: 10, color: wc.accent, fontFamily: FONTS.mono, letterSpacing: 2, marginBottom: 12 }}>EXERCICE PRINCIPAL</Text>
                <Text style={{ fontSize: 16, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif, marginBottom: 16 }}>{day.exercise.title}</Text>
                <ExercisePanel day={day} />
              </View>

              {/* Task */}
              <View style={{ padding: 16, borderRadius: 12, backgroundColor: `${wc.accent}0c`, borderColor: `${wc.accent}33`, borderWidth: 1, flexDirection: "row", gap: 12 }}>
                <Text style={{ fontSize: 18 }}>📌</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10, color: wc.accent, fontFamily: FONTS.mono, letterSpacing: 2, marginBottom: 4 }}>TÂCHE DU JOUR</Text>
                  <Text style={{ fontSize: 14, color: "#3a3a3a", lineHeight: 22, fontFamily: FONTS.serif }}>{day.task}</Text>
                </View>
              </View>

              {/* Mechanism pill */}
              <View style={{ alignItems: 'center', marginBottom: 28 }}>
                <View style={{ paddingHorizontal: 18, paddingVertical: 8, borderRadius: 100, backgroundColor: '#EEEBE6', borderWidth: 1, borderColor: '#D8D3CC' }}>
                  <Text style={{ fontSize: 12, color: '#555', fontFamily: FONTS.mono, letterSpacing: 0.5 }}>Mécanisme · {day.mechanism}</Text>
                </View>
              </View>

              {/* Validate button */}
              <TouchableOpacity
                onPress={isProgramFinished ? resetProgress : validateDay}
                disabled={completedDays[activeDay] && !isProgramFinished}
                style={{
                  height: 58, borderRadius: 16,
                  backgroundColor: isProgramFinished ? '#305A80' : completedDays[activeDay] ? '#D0ECD8' : '#2D7A55',
                  alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 24
                }}
              >
                <Ionicons name={isProgramFinished ? 'refresh' : completedDays[activeDay] ? 'checkmark-circle' : 'checkmark'} size={22}
                  color={completedDays[activeDay] && !isProgramFinished ? '#2D7A55' : '#FFFFFF'} />
                <Text style={{ color: completedDays[activeDay] && !isProgramFinished ? '#2D7A55' : '#FFFFFF', fontSize: 15, fontWeight: '800', fontFamily: FONTS.mono, letterSpacing: 1.5 }}>
                  {isProgramFinished ? 'RECOMMENCER LE PARCOURS' : completedDays[activeDay] ? 'EXERCICE COMPLÉTÉ' : 'VALIDER LA JOURNÉE'}
                </Text>
              </TouchableOpacity>

            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
