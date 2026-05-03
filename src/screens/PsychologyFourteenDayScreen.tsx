import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";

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


const PHASES = [
  { num: 1, label: "Identification", days: "J1–J7", color: "#C4A0B4", accent: "#8B4070", desc: "Cartographier les schémas de pensée" },
  { num: 2, label: "Restructuration", days: "J8–J14", color: "#A0B8D4", accent: "#4A7FA5", desc: "Transformer activement les distorsions" }
];

const DISTORTIONS = [
  { id: "catastrophisme", label: "Catastrophisme", icon: "💣", desc: "Amplifier le pire scénario possible" },
  { id: "surgeneralisation", label: "Sur-généralisation", icon: "🌐", desc: "\"Toujours\", \"jamais\", \"tout le monde\"" },
  { id: "lecture", label: "Lecture de pensée", icon: "🔮", desc: "Croire savoir ce que les autres pensent" },
  { id: "filtre", label: "Filtre mental", icon: "🕶", desc: "Ne voir que les aspects négatifs" },
  { id: "personnalisation", label: "Personnalisation", icon: "🎯", desc: "Tout ramener à soi" },
  { id: "toutourien", label: "Tout ou rien", icon: "⚫⚪", desc: "Pensée en noir et blanc, sans nuance" },
];

const DAYS = [
  // PHASE 1
  {
    num: 1, phase: 1, theme: "Cartographier", title: "Dresser la carte de mon monde intérieur", color: "#C4A0B4", accent: "#8B4070", icon: "🗺", mechanism: "Conscience cognitive", duration: "12 min",
    psycho: "Avant de changer quoi que ce soit, il faut voir clairement. Aujourd'hui, pas d'action — juste observation. Tu vas dresser la carte de tes pensées les plus récurrentes.",
    exercise: { title: "Inventaire des pensées récurrentes", type: "inventory", prompt: "Quelles pensées reviennent le plus souvent dans ta semaine ?", categories: ["Au travail / études", "En famille / couple", "Seul(e) le soir", "Face à l'avenir"] },
    task: "Lister 3 situations de la semaine passée où tu t'es senti(e) mal. Sans analyser — juste noter."
  },
  {
    num: 2, phase: 1, theme: "Reconnaître", title: "Identifier mes distorsions cognitives", color: "#C4A0B4", accent: "#8B4070", icon: "🔎", mechanism: "Conscience cognitive", duration: "15 min",
    psycho: "Les distorsions cognitives sont des raccourcis mentaux que notre cerveau utilise. Ils sont universels — tout le monde en a. Les nommer, c'est déjà s'en libérer partiellement.",
    exercise: { title: "Galerie des distorsions", type: "distortions" },
    task: "Identifier ta distorsion dominante parmi les 6 présentées. En reconnaître une dans une situation de la journée."
  },
  {
    num: 3, phase: 1, theme: "Traquer", title: "Attraper la pensée automatique en temps réel", color: "#C4A0B4", accent: "#8B4070", icon: "⚡", mechanism: "ABC — Identification", duration: "10 min",
    psycho: "Une pensée automatique dure moins de 3 secondes. Elle est si rapide qu'on croit souvent que c'est la réalité elle-même. Aujourd'hui, on ralentit le film.",
    exercise: { title: "Journal ABC enrichi", type: "abc_full", fields: [ { key: "A", label: "Activating event", sub: "Situation objective — les faits bruts", example: "Je n'ai pas été invité à la réunion" }, { key: "B", label: "Belief", sub: "Pensée automatique + distorsion associée", example: "Ils me mettent à l'écart → Personnalisation" }, { key: "C", label: "Consequence", sub: "Émotion + intensité (0–10)", example: "Humiliation — 7/10" }, { key: "D", label: "Dispute", sub: "Première contre-argument (même partiel)", example: "La réunion concernait peut-être un autre sujet" } ] },
    task: "Compléter un ABC-D complet pour une situation de la journée."
  },
  {
    num: 4, phase: 1, theme: "Mesurer", title: "Quantifier l'impact émotionnel de mes pensées", color: "#C4A0B4", accent: "#8B4070", icon: "📊", mechanism: "Évaluation cognitive", duration: "12 min",
    psycho: "Les pensées négatives n'ont pas toutes le même poids. Certaines sont des murmures, d'autres sont des cris. Apprendre à les hiérarchiser, c'est mieux cibler son énergie.",
    exercise: { title: "Thermomètre des pensées", type: "thermometer", items: [ { label: "Pensée la plus fréquente", icon: "🔄" }, { label: "Pensée la plus intense", icon: "🔥" }, { label: "Pensée la plus ancienne", icon: "📅" }, { label: "Pensée la plus paralysante", icon: "🧊" } ] },
    task: "Classer tes 3 pensées du J1 par ordre d'intensité. Laquelle travailleras-tu en priorité ?"
  },
  {
    num: 5, phase: 1, theme: "Contextualiser", title: "Relier la pensée à son histoire", color: "#C4A0B4", accent: "#8B4070", icon: "🧩", mechanism: "Schémas précoces", duration: "15 min",
    psycho: "Nos pensées automatiques ne viennent pas de nulle part. Elles ont souvent des racines dans notre histoire — des messages reçus dans l'enfance, des expériences répétées. Comprendre d'où elles viennent réduit leur emprise.",
    exercise: { title: "Tracer l'origine", type: "origin", steps: [ "Prends la pensée dominante identifiée au J4", "À quel âge as-tu entendu ce message pour la première fois ?", "Qui te l'a transmis — un parent, un professeur, une expérience ?", "Ce message était-il vrai pour cette personne à ce moment-là ?" ] },
    task: "Écrire 3 lignes sur l'origine possible de ta pensée dominante. Pas de jugement — juste exploration."
  },
  {
    num: 6, phase: 1, theme: "Cartographier (2)", title: "Identifier les déclencheurs situationnels", color: "#C4A0B4", accent: "#8B4070", icon: "🎚", mechanism: "Analyse comportementale", duration: "12 min",
    psycho: "Certains contextes activent systématiquement les mêmes pensées négatives. Les repérer, c'est anticiper — et choisir sa réponse plutôt que la subir.",
    exercise: { title: "Carte des déclencheurs", type: "triggers", categories: [ { label: "Situations sociales", icon: "👥", example: "Prise de parole, désaccord, silence d'un proche" }, { label: "Performance", icon: "📈", example: "Délai serré, évaluation, comparaison" }, { label: "Corps & santé", icon: "💪", example: "Fatigue, douleur, regard sur son corps" }, { label: "Solitude", icon: "🌙", example: "Week-end seul, soir sans distraction" } ] },
    task: "Identifier 2 déclencheurs personnels et la pensée associée à chacun."
  },
  {
    num: 7, phase: 1, theme: "Bilan Phase 1", title: "Synthèse — Avant de transformer", color: "#C4A0B4", accent: "#8B4070", icon: "📋", mechanism: "Consolidation", duration: "10 min",
    psycho: "Tu viens de passer 7 jours à observer sans juger. C'est un travail rare et courageux. Avant de passer à l'action, on fait le point sur ce que tu as découvert.",
    exercise: { title: "Profil cognitif personnel", type: "profile", items: [ "Ma distorsion dominante est :", "Ma pensée automatique la plus fréquente est :", "Mon déclencheur principal est :", "L'origine probable de ce schéma :" ] },
    task: "Compléter ton profil cognitif. Il sera ta boussole pour la Phase 2."
  },

  // PHASE 2
  {
    num: 8, phase: 2, theme: "Questionner", title: "Mettre la pensée à l'épreuve des faits", color: "#A0B8D4", accent: "#4A7FA5", icon: "⚖️", mechanism: "Questionnement socratique", duration: "15 min",
    psycho: "Une pensée n'est pas un fait. C'est une interprétation. Le questionnement socratique consiste à examiner cette interprétation comme un juge examinerait une preuve.",
    exercise: { title: "Le tribunal de la pensée", type: "tribunal", roles: [ { role: "Procureur", icon: "⚔️", task: "Liste 3 preuves QUI SOUTIENNENT la pensée négative" }, { role: "Avocat de la défense", icon: "🛡", task: "Liste 3 preuves QUI CONTREDISENT cette pensée" }, { role: "Juge", icon: "👨‍⚖️", task: "Rends un verdict équilibré : quelle est la version la plus réaliste ?" } ] },
    task: "Appliquer le tribunal à la pensée dominante de ton profil cognitif (J7)."
  },
  {
    num: 9, phase: 2, theme: "Recadrer", title: "Construire la pensée alternative", color: "#A0B8D4", accent: "#4A7FA5", icon: "🔄", mechanism: "Restructuration cognitive", duration: "15 min",
    psycho: "L'objectif n'est pas de remplacer une pensée négative par une pensée naïvement positive. C'est de trouver une interprétation plus nuancée, plus réaliste — et moins douloureuse.",
    exercise: { title: "Continuum de la pensée", type: "continuum", steps: [ { num: 1, label: "Pensée originale (négative)", example: "Je suis incompétent" }, { num: 2, label: "Pensée opposée (positive naïve)", example: "Je suis brillant en tout" }, { num: 3, label: "Pensée alternative (réaliste)", example: "J'ai des zones de force et des axes de progrès" } ] },
    task: "Construire une pensée alternative réaliste pour ta pensée dominante. La noter et la relire 3× dans la journée."
  },
  {
    num: 10, phase: 2, theme: "Expérimenter", title: "Tester la pensée dans la réalité", color: "#A0B8D4", accent: "#4A7FA5", icon: "🧪", mechanism: "Expérience comportementale", duration: "20 min",
    psycho: "La meilleure façon de vérifier une croyance, c'est de la tester. Si tu crois que 'tout le monde me juge quand je parle', tu peux concevoir une petite expérience pour vérifier — et t'appuyer sur les faits.",
    exercise: { title: "Protocole d'expérience comportementale", type: "experiment", steps: [ { label: "Croyance à tester", example: "Si je donne mon avis, les gens vont m'ignorer" }, { label: "Expérience concrète", example: "Donner mon avis 1× lors de la réunion de demain" }, { label: "Prédiction (0–100%)", example: "80% de chance qu'on m'ignore" }, { label: "Résultat observé", example: "À compléter après l'expérience" }, { label: "Conclusion révisée", example: "Ce qui s'est réellement passé vs. ma prédiction" } ] },
    task: "Concevoir et planifier une expérience comportementale pour cette semaine."
  },
  {
    num: 11, phase: 2, theme: "Désactiver", title: "Techniques de défusion cognitive", color: "#A0B8D4", accent: "#4A7FA5", icon: "🎈", mechanism: "ACT — Défusion", duration: "12 min",
    psycho: "La défusion cognitive (ACT) consiste à prendre de la distance avec ses pensées — les voir comme des événements mentaux, pas comme des vérités absolues. On ne les combat pas. On les observe passer.",
    exercise: { title: "3 techniques de défusion", type: "defusion", techniques: [ { name: "La feuille sur la rivière", icon: "🍂", desc: "Visualise chaque pensée négative posée sur une feuille qui descend le courant. Tu l'observes — sans la retenir, sans la repousser." }, { name: "Merci, mon cerveau", icon: "🧠", desc: "Quand la pensée arrive : \"Merci, mon cerveau, pour cette pensée de type catastrophisme.\" L'humour désarme la pensée." }, { name: "La voix de dessin animé", icon: "🎭", desc: "Répète la pensée dans une voix ridicule ou lente. L'absurde brise la prise de la pensée sur l'émotion." } ] },
    task: "Choisir 1 des 3 techniques et l'utiliser 2× dans la journée sur une pensée automatique réelle."
  },
  {
    num: 12, phase: 2, theme: "Renforcer", title: "Construire la bibliothèque de pensées ressources", color: "#A0B8D4", accent: "#4A7FA5", icon: "📚", mechanism: "Activation positive", duration: "12 min",
    psycho: "Les pensées alternatives ne fonctionnent que si elles sont accessibles au bon moment — c'est-à-dire quand on est submergé. Aujourd'hui, on construit ta bibliothèque personnelle de réponses.",
    exercise: { title: "Bibliothèque de réponses", type: "library", categories: [ { label: "Pensée pour les moments de doute", icon: "💭" }, { label: "Pensée pour les conflits", icon: "🤝" }, { label: "Pensée pour les échecs", icon: "🌱" }, { label: "Pensée pour la solitude", icon: "🌙" } ] },
    task: "Écrire 1 pensée alternative crédible pour chaque catégorie. Sauvegarder dans les favoris."
  },
  {
    num: 13, phase: 2, theme: "Ancrer", title: "Installer les nouvelles pensées dans le quotidien", color: "#A0B8D4", accent: "#4A7FA5", icon: "⚓", mechanism: "Consolidation comportementale", duration: "10 min",
    psycho: "Une pensée alternative qu'on lit une fois reste abstraite. C'est la répétition dans des contextes réels qui la rend automatique. Aujourd'hui, on crée des ancres — des déclencheurs intentionnels.",
    exercise: { title: "Système d'ancres cognitives", type: "anchors", examples: [ { trigger: "Le matin, avant d'ouvrir mon téléphone", thought: "Aujourd'hui je choisis mon interprétation" }, { trigger: "Avant une réunion stressante", thought: "[Ta pensée ressource pour la performance]" }, { trigger: "Quand je sens l'anxiété monter", thought: "[Ta pensée de défusion favorite]" } ] },
    task: "Créer 3 ancres personnalisées basées sur tes déclencheurs identifiés au J6."
  },
  {
    num: 14, phase: 2, theme: "Intégrer", title: "Bilan final — Portrait de ma nouvelle cognition", color: "#A0B8D4", accent: "#4A7FA5", icon: "🌅", mechanism: "Consolidation globale", duration: "15 min",
    psycho: "14 jours de travail cognitif réel. Tu n'as pas juste lu sur la TCC — tu l'as pratiquée. Aujourd'hui, on mesure le chemin parcouru et on prépare la suite.",
    exercise: { title: "Bilan avant / après", type: "bilan14", items: [ { label: "Pensée dominante au J1", after: "Version restructurée au J14" }, { label: "Distorsion principale", after: "Technique de défusion associée" }, { label: "Déclencheur principal", after: "Ancre cognitive installée" } ] },
    task: "Mesurer la fréquence et l'intensité de ta pensée dominante — comparer avec le J1. Orientation vers le programme 30j."
  }
];

function InventoryExercise({ day }: { day: any }) {
  return (
    <View style={{ gap: 8 }}>
      {day.exercise.categories.map((cat: string, i: number) => (
        <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: "#FAF8F6", borderColor: "#E8DCE4", borderWidth: 1 }}>
          <Text style={{ color: "#8B4070", fontFamily: FONTS.mono, fontSize: 10, letterSpacing: 1, marginBottom: 8, textTransform: "uppercase" }}>{cat}</Text>
          <View style={{ height: 1, backgroundColor: "rgba(0,0,0,0.05)", marginBottom: 8 }} />
          <Text style={{ color: "#555", fontSize: 12, fontStyle: "italic", fontFamily: FONTS.serif }}>Tes pensées ici…</Text>
        </View>
      ))}
    </View>
  );
}

function DistortionsExercise() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <View style={{ gap: 8 }}>
      {DISTORTIONS.map((d) => (
        <TouchableOpacity key={d.id} onPress={() => setSelected(selected === d.id ? null : d.id)} style={{
            padding: 16, borderRadius: 12,
            backgroundColor: selected === d.id ? "rgba(139,64,112,0.15)" : "rgba(196,160,180,0.05)",
            borderColor: selected === d.id ? "rgba(139,64,112,0.5)" : "rgba(196,160,180,0.1)",
            borderWidth: 1.5,
            flexDirection: "row", alignItems: "center", gap: 12
        }}>
          <Text style={{ fontSize: 24 }}>{d.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, color: selected === d.id ? "white" : "#bbb", fontWeight: "600", fontFamily: FONTS.serif }}>{d.label}</Text>
            <Text style={{ fontSize: 11, color: "#666", fontFamily: FONTS.mono, marginTop: 4 }}>{d.desc}</Text>
          </View>
          {selected === d.id && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#8B4070" }} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

function ABCFullExercise({ fields }: { fields: any }) {
  return (
    <View style={{ gap: 10 }}>
      {fields.map((f: any, i: number) => (
        <View key={i} style={{
          padding: 16, borderRadius: 12,
          backgroundColor: i === 3 ? "rgba(139,64,112,0.08)" : "rgba(196,160,180,0.05)",
          borderColor: i === 3 ? "rgba(139,64,112,0.2)" : "rgba(196,160,180,0.1)", borderWidth: 1
        }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: "700", color: i === 3 ? "#8B4070" : "#C4A0B4", fontFamily: FONTS.mono, width: 24 }}>{f.key}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif }}>{f.label}</Text>
              <Text style={{ fontSize: 11, color: "#777", fontFamily: FONTS.mono, marginTop: 2 }}>{f.sub}</Text>
            </View>
          </View>
          <Text style={{ marginLeft: 36, fontSize: 12, color: "#555", fontStyle: "italic", fontFamily: FONTS.serif }}>ex. {f.example}</Text>
        </View>
      ))}
    </View>
  );
}

function ThermometerExercise({ items }: { items: any }) {
  const [vals, setVals] = useState([5, 7, 4, 8]);
  return (
    <View style={{ gap: 20 }}>
      {items.map((item: any, i: number) => (
        <View key={i}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
            <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{item.icon} {item.label}</Text>
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#1a1a1a", fontFamily: FONTS.mono }}>{vals[i]}/10</Text>
          </View>
          <ThermSlider val={vals[i]} onChange={(v) => setVals(vals.map((v2, j) => j === i ? v : v2))} accent={GREEN_COLOR} />
        </View>
      ))}
    </View>
  );
}

function OriginExercise({ steps }: { steps: any }) {
  return (
    <View style={{ gap: 10 }}>
      {steps.map((s: string, i: number) => (
        <View key={i} style={{ flexDirection: "row", gap: 12, padding: 16, borderRadius: 12, backgroundColor: "#FAF8F6", borderColor: "#E8DCE4", borderWidth: 1, alignItems: "center" }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(139,64,112,0.2)", borderColor: "rgba(139,64,112,0.3)", borderWidth: 1, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 11, color: "#C4A0B4", fontFamily: FONTS.mono, fontWeight: "700" }}>{i + 1}</Text>
          </View>
          <Text style={{ flex: 1, fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif, lineHeight: 20 }}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

function TriggerExercise({ categories }: { categories: any }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {categories.map((cat: any, i: number) => (
        <View key={i} style={{ width: '48%', padding: 16, borderRadius: 12, backgroundColor: "#FAF8F6", borderColor: "#E8DCE4", borderWidth: 1 }}>
          <Text style={{ fontSize: 24, marginBottom: 8 }}>{cat.icon}</Text>
          <Text style={{ fontSize: 13, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif, marginBottom: 4 }}>{cat.label}</Text>
          <Text style={{ fontSize: 10, color: "#777", fontFamily: FONTS.mono }}>{cat.example}</Text>
        </View>
      ))}
    </View>
  );
}

function ProfileExercise({ items }: { items: any }) {
  return (
    <View style={{ gap: 10 }}>
      {items.map((item: string, i: number) => (
        <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: "#F9F0F6", borderColor: "rgba(139,64,112,0.15)", borderWidth: 1 }}>
          <Text style={{ marginBottom: 6, fontSize: 11, color: "#8B4070", fontFamily: FONTS.mono, letterSpacing: 1 }}>{String.fromCharCode(65 + i)}</Text>
          <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{item}</Text>
          <View style={{ marginTop: 8, height: 1, backgroundColor: "rgba(0,0,0,0.05)" }} />
          <Text style={{ marginTop: 8, fontSize: 11, color: "#666", fontStyle: "italic", fontFamily: FONTS.serif }}>À compléter…</Text>
        </View>
      ))}
    </View>
  );
}

function TribunalExercise({ roles }: { roles: any }) {
  return (
    <View style={{ gap: 10 }}>
      {roles.map((r: any, i: number) => (
        <View key={i} style={{ padding: 16, borderRadius: 14, backgroundColor: i === 2 ? "rgba(74,127,165,0.1)" : "rgba(160,184,212,0.05)", borderColor: i === 2 ? "rgba(74,127,165,0.3)" : "rgba(160,184,212,0.1)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center", marginBottom: 8 }}>
            <Text style={{ fontSize: 20 }}>{r.icon}</Text>
            <Text style={{ fontSize: 14, color: i === 2 ? "#A0C4E0" : "#A0B8D4", fontWeight: "600", fontFamily: FONTS.serif }}>{r.role}</Text>
          </View>
          <Text style={{ fontSize: 12, color: "#3a3a3a", fontFamily: FONTS.mono, lineHeight: 18 }}>{r.task}</Text>
        </View>
      ))}
    </View>
  );
}

function ContinuumExercise({ steps }: { steps: any }) {
  return (
    <View style={{ paddingVertical: 10 }}>
      <View style={{ position: "absolute", left: 24, top: 20, bottom: 20, width: 2, backgroundColor: "rgba(74,127,165,0.2)" }} />
      <View style={{ gap: 12 }}>
        {steps.map((s: any, i: number) => (
          <View key={i} style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: i === 2 ? "rgba(74,127,165,0.3)" : "rgba(160,184,212,0.1)", borderColor: i === 2 ? "rgba(74,127,165,0.6)" : "rgba(160,184,212,0.2)", borderWidth: 2, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 14, fontFamily: FONTS.mono, color: i === 2 ? "#A0C4E0" : "#888", fontWeight: "700" }}>{s.num}</Text>
            </View>
            <View style={{ flex: 1, padding: 16, borderRadius: 12, backgroundColor: i === 2 ? "rgba(74,127,165,0.08)" : "rgba(160,184,212,0.04)", borderColor: i === 2 ? "rgba(74,127,165,0.2)" : "rgba(160,184,212,0.08)", borderWidth: 1 }}>
              <Text style={{ marginBottom: 6, fontSize: 11, color: i === 2 ? "#4A7FA5" : "#666", fontFamily: FONTS.mono, letterSpacing: 1 }}>{s.label.toUpperCase()}</Text>
              <Text style={{ fontSize: 13, color: i === 2 ? "#ccc" : "#888", fontFamily: FONTS.serif, fontStyle: "italic" }}>"{s.example}"</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function ExperimentExercise({ steps }: { steps: any }) {
  return (
    <View style={{ gap: 8 }}>
      {steps.map((s: any, i: number) => (
        <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: i === 3 ? "rgba(74,127,165,0.04)" : "rgba(160,184,212,0.04)", borderColor: `rgba(74,127,165,${0.05 + i * 0.05})`, borderWidth: 1 }}>
          <Text style={{ marginBottom: 6, fontSize: 10, color: "#4A7FA5", fontFamily: FONTS.mono, letterSpacing: 1 }}>ÉTAPE {i + 1} · {s.label.toUpperCase()}</Text>
          <Text style={{ fontSize: 13, color: "#888", fontFamily: FONTS.serif, fontStyle: "italic" }}>{s.example}</Text>
        </View>
      ))}
    </View>
  );
}

function DefusionExercise({ techniques }: { techniques: any }) {
  const [active, setActive] = useState(0);
  return (
    <View style={{ gap: 0 }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
        {techniques.map((t: any, i: number) => (
          <TouchableOpacity key={i} onPress={() => setActive(i)} style={{ flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: active === i ? "rgba(74,127,165,0.2)" : "rgba(255,255,255,0.04)", borderColor: active === i ? "rgba(74,127,165,0.4)" : "transparent", borderWidth: 1.5, alignItems: "center" }}>
            <Text style={{ fontSize: 24 }}>{t.icon}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ padding: 20, borderRadius: 14, backgroundColor: "#EEF4FA", borderColor: "rgba(74,127,165,0.15)", borderWidth: 1 }}>
        <Text style={{ marginBottom: 12, fontSize: 15, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif }}>{techniques[active].icon} {techniques[active].name}</Text>
        <Text style={{ fontSize: 14, color: "#3a3a3a", lineHeight: 22, fontFamily: FONTS.serif }}>{techniques[active].desc}</Text>
      </View>
    </View>
  );
}

function LibraryExercise({ categories }: { categories: any }) {
  return (
    <View style={{ gap: 8 }}>
      {categories.map((cat: any, i: number) => (
        <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: "#EEF4FA", borderColor: "rgba(74,127,165,0.12)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text style={{ fontSize: 20 }}>{cat.icon}</Text>
            <Text style={{ fontSize: 12, color: "#A0B8D4", fontFamily: FONTS.mono }}>{cat.label}</Text>
          </View>
          <View style={{ marginTop: 12, height: 24, borderRadius: 6, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1, borderStyle: "dashed" }} />
        </View>
      ))}
    </View>
  );
}

function AnchorsExercise({ examples }: { examples: any }) {
  return (
    <View style={{ gap: 10 }}>
      {examples.map((ex: any, i: number) => (
        <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: "#EEF4FA", borderColor: "rgba(74,127,165,0.15)", borderWidth: 1 }}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <Text style={{ fontSize: 16 }}>⚡</Text>
            <Text style={{ fontSize: 11, color: "#4A7FA5", fontFamily: FONTS.mono, letterSpacing: 1 }}>DÉCLENCHEUR</Text>
          </View>
          <Text style={{ marginBottom: 12, fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif }}>{ex.trigger}</Text>
          <View style={{ height: 1, backgroundColor: "rgba(74,127,165,0.2)", marginBottom: 12 }} />
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <Text style={{ fontSize: 16 }}>💬</Text>
            <Text style={{ fontSize: 11, color: "#4A7FA5", fontFamily: FONTS.mono, letterSpacing: 1 }}>PENSÉE RESSOURCE</Text>
          </View>
          <Text style={{ fontSize: 13, color: "#888", fontFamily: FONTS.serif, fontStyle: "italic" }}>{ex.thought}</Text>
        </View>
      ))}
    </View>
  );
}

function Bilan14Exercise({ items }: { items: any }) {
  return (
    <View style={{ gap: 10 }}>
      {items.map((item: any, i: number) => (
        <View key={i} style={{ borderRadius: 14, overflow: "hidden", borderColor: "rgba(74,127,165,0.2)", borderWidth: 1 }}>
          <View style={{ paddingVertical: 12, paddingHorizontal: 16, backgroundColor: "#EEF4FA" }}>
            <Text style={{ fontSize: 11, color: "#888", fontFamily: FONTS.mono, letterSpacing: 1 }}>AVANT · {item.label.toUpperCase()}</Text>
          </View>
          <View style={{ paddingVertical: 12, paddingHorizontal: 16, backgroundColor: "#EEF4FA", borderTopColor: "rgba(74,127,165,0.1)", borderTopWidth: 1 }}>
            <Text style={{ fontSize: 11, color: "#4A7FA5", fontFamily: FONTS.mono, letterSpacing: 1 }}>APRÈS · {item.after.toUpperCase()}</Text>
          </View>
        </View>
      ))}
      <View style={{ marginTop: 12, padding: 20, borderRadius: 14, alignItems: "center", backgroundColor: "rgba(74,127,165,0.15)", borderColor: "rgba(74,127,165,0.3)", borderWidth: 1 }}>
        <Text style={{ marginBottom: 6, fontSize: 11, color: "#4A7FA5", fontFamily: FONTS.mono, letterSpacing: 1 }}>PROGRAMME SUIVANT</Text>
        <Text style={{ fontSize: 15, color: "#1a1a1a", fontFamily: FONTS.serif }}>Résilience & bien-être durable — 30 jours →</Text>
      </View>
    </View>
  );
}

function ExercisePanel({ day }: { day: any }) {
  const ex = day.exercise;
  if (ex.type === "inventory") return <InventoryExercise day={day} />;
  if (ex.type === "distortions") return <DistortionsExercise />;
  if (ex.type === "abc_full") return <ABCFullExercise fields={ex.fields} />;
  if (ex.type === "thermometer") return <ThermometerExercise items={ex.items} />;
  if (ex.type === "origin") return <OriginExercise steps={ex.steps} />;
  if (ex.type === "triggers") return <TriggerExercise categories={ex.categories} />;
  if (ex.type === "profile") return <ProfileExercise items={ex.items} />;
  if (ex.type === "tribunal") return <TribunalExercise roles={ex.roles} />;
  if (ex.type === "continuum") return <ContinuumExercise steps={ex.steps} />;
  if (ex.type === "experiment") return <ExperimentExercise steps={ex.steps} />;
  if (ex.type === "defusion") return <DefusionExercise techniques={ex.techniques} />;
  if (ex.type === "library") return <LibraryExercise categories={ex.categories} />;
  if (ex.type === "anchors") return <AnchorsExercise examples={ex.examples} />;
  if (ex.type === "bilan14") return <Bilan14Exercise items={ex.items} />;
  return null;
}

export default function PsychologyFourteenDayScreen() {
  const [view, setView] = useState<"overview" | "detail">("detail");
  const [activeDay, setActiveDay] = useState(0);
  const [completedDays, setCompletedDays] = useState<boolean[]>(new Array(14).fill(false));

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
            await AsyncStorage.setItem('@psychology_14day_completed', JSON.stringify(resetDays));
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
      const saved = await AsyncStorage.getItem('@psychology_14day_completed');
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
      await AsyncStorage.setItem('@psychology_14day_completed', JSON.stringify(resetDays));
      await AsyncStorage.setItem('@psychology_14day_finished', 'true');
      Alert.alert("Félicitations !", "Vous avez terminé le programme de 14 jours. Votre progression a été réinitialisée.", [
        { text: "Super", onPress: () => navigation.goBack() }
      ]);
    } else {
      setCompletedDays(newCompleted);
      await AsyncStorage.setItem('@psychology_14day_completed', JSON.stringify(newCompleted));
    }
  };
  const day = DAYS[activeDay];
  const navigation = useNavigation();

  const phase1Days = DAYS.filter(d => d.phase === 1);
  const phase2Days = DAYS.filter(d => d.phase === 2);

  return (
    <View style={{ flex: 1, backgroundColor: "#F7F5F2" }}>
      <LinearGradient
          colors={[`${day.color}20`, '#F7F5F2']}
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
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#C4A0B4", marginRight: 10 }} />
              <Text style={{ fontSize: 10, fontFamily: FONTS.mono, color: "#C4A0B4", letterSpacing: 3, textTransform: "uppercase" }}>
                Vitalia · Module Déstresser
              </Text>
            </View>
            <Text style={{ fontSize: 28, color: "#1a1a1a", fontFamily: FONTS.serif, lineHeight: 34 }}>
              Programme <Text style={{ fontStyle: "italic", color: "#C4A0B4" }}>14 jours</Text>
            </Text>
            <Text style={{ marginTop: 8, color: "#888", fontSize: 14, fontFamily: FONTS.mono }}>
              Restructuration cognitive — TCC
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
              {/* Phase indicators */}
              <View style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
                {PHASES.map((p, i) => (
                  <View key={i} style={{ flex: 1, padding: 16, borderRadius: 16, backgroundColor: `${p.color}0a`, borderColor: `${p.accent}33`, borderWidth: 1 }}>
                    <Text style={{ fontSize: 10, color: p.accent, fontFamily: FONTS.mono, letterSpacing: 2, marginBottom: 8 }}>PHASE {p.num} · {p.days}</Text>
                    <Text style={{ fontSize: 15, color: "#1a1a1a", fontWeight: "600", fontFamily: FONTS.serif, marginBottom: 6 }}>{p.label}</Text>
                    <Text style={{ fontSize: 11, color: "#777", fontFamily: FONTS.mono, lineHeight: 16 }}>{p.desc}</Text>
                  </View>
                ))}
              </View>

              {/* Phase 1 List */}
              <View style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
                    <View style={{ height: 1, flex: 1, backgroundColor: "rgba(196,160,180,0.15)" }} />
                    <Text style={{ fontSize: 9, color: "#8B4070", fontFamily: FONTS.mono, letterSpacing: 3 }}>PHASE 1 · IDENTIFIER</Text>
                    <View style={{ height: 1, flex: 1, backgroundColor: "rgba(196,160,180,0.15)" }} />
                </View>
                <View>
                  <View style={{ position: "absolute", left: 35, top: 0, bottom: 0, width: 1, backgroundColor: "#FAF8F6" }} />
                  {phase1Days.map((d, i) => (
                    <View key={i} style={{ flexDirection: "row", marginBottom: 12 }}>
                      <View style={{ width: 70, alignItems: "center", paddingTop: 20 }}>
                        <View style={{ width: 10, height: 10, borderRadius: 5, zIndex: 1, backgroundColor: activeDay === i ? d.accent : "rgba(255,255,255,0.08)" }} />
                      </View>
                      <TouchableOpacity 
                        onPress={() => {
                          if (isDayUnlocked(i)) {
                            setActiveDay(i); setView("detail");
                          }
                        }} 
                        style={{ 
                          flex: 1, padding: 16, borderRadius: 14, 
                          backgroundColor: activeDay === i ? `${d.color}18` : "#FFFFFF", 
                          borderColor: activeDay === i ? `${d.accent}44` : "rgba(255,255,255,0.06)", 
                          borderWidth: 1,
                          opacity: isDayUnlocked(i) ? 1 : 0.5
                        }}
                      >
                         <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                            <View style={{ flexDirection: "row", gap: 12, alignItems: "center", flex: 1 }}>
                               <Text style={{ fontSize: 20 }}>{!isDayUnlocked(i) ? "🔒" : d.icon}</Text>
                               <View style={{ flex: 1 }}>
                                  <Text style={{ fontSize: 9, color: activeDay === i ? d.accent : "#777", fontFamily: FONTS.mono, letterSpacing: 2, marginBottom: 2 }}>JOUR {d.num}</Text>
                                  <Text style={{ fontSize: 13, color: activeDay === i ? "#1a1a1a" : "#888", fontFamily: FONTS.serif, fontWeight: "600" }} numberOfLines={1}>{!isDayUnlocked(i) ? "Contenu verrouillé" : `${d.theme} — ${d.title}`}</Text>
                               </View>
                            </View>
                            {completedDays[i] ? (
                              <Ionicons name="checkmark-circle" size={16} color={d.accent} />
                            ) : !isDayUnlocked(i) ? (
                              <Ionicons name="lock-closed" size={14} color="#444" />
                            ) : (
                              <Text style={{ fontSize: 10, color: "#666", fontFamily: FONTS.mono }}>{d.duration}</Text>
                            )}
                         </View>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>

              {/* Transition */}
              <View style={{ marginBottom: 24, padding: 16, borderRadius: 12, backgroundColor: "#FFFFFF", borderColor: "#EDE9E3", borderWidth: 1, borderStyle: "dashed", alignItems: "center" }}>
                  <Text style={{ fontSize: 11, color: "#666", fontFamily: FONTS.mono, letterSpacing: 1 }}>↓ TRANSITION — Profil cognitif établi ↓</Text>
              </View>

              {/* Phase 2 List */}
              <View style={{ marginBottom: 32 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
                    <View style={{ height: 1, flex: 1, backgroundColor: "rgba(160,184,212,0.15)" }} />
                    <Text style={{ fontSize: 9, color: "#4A7FA5", fontFamily: FONTS.mono, letterSpacing: 3 }}>PHASE 2 · RESTRUCTURER</Text>
                    <View style={{ height: 1, flex: 1, backgroundColor: "rgba(160,184,212,0.15)" }} />
                </View>
                <View>
                  <View style={{ position: "absolute", left: 35, top: 0, bottom: 0, width: 1, backgroundColor: "rgba(160,184,212,0.08)" }} />
                  {phase2Days.map((d, i) => {
                    const globalIdx = i + 7;
                    return (
                    <View key={i} style={{ flexDirection: "row", marginBottom: 12 }}>
                      <View style={{ width: 70, alignItems: "center", paddingTop: 20 }}>
                        <View style={{ width: 10, height: 10, borderRadius: 5, zIndex: 1, backgroundColor: activeDay === globalIdx ? d.accent : "rgba(255,255,255,0.08)" }} />
                      </View>
                      <TouchableOpacity 
                        onPress={() => {
                          if (isDayUnlocked(globalIdx)) {
                            setActiveDay(globalIdx); setView("detail");
                          }
                        }} 
                        style={{ 
                          flex: 1, padding: 16, borderRadius: 14, 
                          backgroundColor: activeDay === globalIdx ? `${d.color}18` : "#FFFFFF", 
                          borderColor: activeDay === globalIdx ? `${d.accent}44` : "rgba(255,255,255,0.06)", 
                          borderWidth: 1,
                          opacity: isDayUnlocked(globalIdx) ? 1 : 0.5
                        }}
                      >
                         <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                            <View style={{ flexDirection: "row", gap: 12, alignItems: "center", flex: 1 }}>
                               <Text style={{ fontSize: 20 }}>{!isDayUnlocked(globalIdx) ? "🔒" : d.icon}</Text>
                               <View style={{ flex: 1 }}>
                                  <Text style={{ fontSize: 9, color: activeDay === globalIdx ? d.accent : "#777", fontFamily: FONTS.mono, letterSpacing: 2, marginBottom: 2 }}>JOUR {d.num}</Text>
                                  <Text style={{ fontSize: 13, color: activeDay === globalIdx ? "#1a1a1a" : "#888", fontFamily: FONTS.serif, fontWeight: "600" }} numberOfLines={1}>{!isDayUnlocked(globalIdx) ? "Contenu verrouillé" : `${d.theme} — ${d.title}`}</Text>
                               </View>
                            </View>
                            {completedDays[globalIdx] ? (
                              <Ionicons name="checkmark-circle" size={16} color={d.accent} />
                            ) : !isDayUnlocked(globalIdx) ? (
                              <Ionicons name="lock-closed" size={14} color="#444" />
                            ) : (
                              <Text style={{ fontSize: 10, color: "#666", fontFamily: FONTS.mono }}>{d.duration}</Text>
                            )}
                         </View>
                      </TouchableOpacity>
                    </View>
                  )})}
                </View>
              </View>

              {/* Stats */}
              <View style={{ padding: 24, borderRadius: 16, backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "#EDE9E3", borderWidth: 1 }}>
                <Text style={{ marginBottom: 20, fontSize: 10, color: "#777", fontFamily: FONTS.mono, letterSpacing: 2 }}>RÉSUMÉ DU PROGRAMME</Text>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  {[
                    { val: "14", label: "Jours" },
                    { val: "2", label: "Phases" },
                    { val: "~3h", label: "Total" },
                    { val: "6", label: "Distorsions" },
                  ].map((s, i) => (
                    <View key={i} style={{ alignItems: "center", flex: 1 }}>
                      <Text style={{ fontSize: 26, color: "#1a1a1a" }}>{s.val}</Text>
                      <Text style={{ fontSize: 10, color: "#777", fontFamily: FONTS.mono, letterSpacing: 1, marginTop: 6, textAlign: 'center' }}>{s.label}</Text>
                    </View>
                  ))}
                </View>

                {isProgramFinished && (
                  <TouchableOpacity 
                    onPress={resetProgress}
                    style={{ 
                      marginTop: 24, 
                      padding: 14, 
                      borderRadius: 12, 
                      backgroundColor: "rgba(74,127,165,0.15)", 
                      borderColor: "rgba(74,127,165,0.3)", 
                      borderWidth: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8
                    }}
                  >
                    <Ionicons name="refresh" size={18} color="#A0B8D4" />
                    <Text style={{ color: "#A0B8D4", fontFamily: FONTS.mono, fontSize: 12, fontWeight: "700" }}>RÉINITIALISER MA PROGRESSION</Text>
                  </TouchableOpacity>
                )}
              </View>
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
                  backgroundColor: `${day.color}18`,
                  borderColor: `${day.accent}33`, borderWidth: 1.5,
                  justifyContent: 'center', alignItems: 'center' 
                }}>
                  <Text style={{ color: day.accent, fontSize: 15, fontFamily: FONTS.mono, fontWeight: '800', letterSpacing: 2 }}>JOUR {day.num} / {DAYS.length}</Text>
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

              {/* Phase badge */}
              <View style={{ marginBottom: 20, alignSelf: "flex-start" }}>
                <View style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: day.phase === 1 ? "rgba(139,64,112,0.15)" : "rgba(74,127,165,0.15)", borderColor: day.phase === 1 ? "rgba(139,64,112,0.3)" : "rgba(74,127,165,0.3)", borderWidth: 1 }}>
                    <Text style={{ fontSize: 9, color: day.phase === 1 ? "#C4A0B4" : "#A0B8D4", fontFamily: FONTS.mono, letterSpacing: 2 }}>PHASE {day.phase} · {day.phase === 1 ? "IDENTIFICATION" : "RESTRUCTURATION"}</Text>
                </View>
              </View>

              {/* Day header */}
              <View style={{ padding: 24, borderRadius: 20, backgroundColor: `${day.color}15`, borderColor: `${day.accent}33`, borderWidth: 1.5, marginBottom: 20, overflow: 'hidden' }}>
                 <LinearGradient 
                    colors={[`${day.color}12`, `${day.accent}12`]} 
                    style={StyleSheet.absoluteFillObject} 
                 />
                <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                  <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: `${day.color}22`, borderColor: `${day.accent}44`, borderWidth: 1, justifyContent: "center", alignItems: "center", marginRight: 16 }}>
                    <Text style={{ fontSize: 24 }}>{day.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                      <Text style={{ fontSize: 10, color: day.accent, fontFamily: FONTS.mono, letterSpacing: 2, marginRight: 12 }}>JOUR {day.num}</Text>
                      <View style={{ backgroundColor: "rgba(0,0,0,0.05)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                        <Text style={{ fontSize: 9, color: "#888", fontFamily: FONTS.mono }}>{day.duration}</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 20, color: "#1a1a1a", fontFamily: FONTS.serif, marginBottom: 4 }}>{day.theme}</Text>
                    <Text style={{ fontSize: 14, color: "#888", fontStyle: "italic", fontFamily: FONTS.serif }}>{day.title}</Text>
                  </View>
                </View>
              </View>

              {/* Psycho */}
              <View style={{ padding: 20, borderRadius: 14, marginBottom: 20, backgroundColor: "#FFFFFF", borderColor: "#EDE9E3", borderWidth: 1, borderLeftColor: `${day.accent}66`, borderLeftWidth: 4 }}>
                <Text style={{ marginBottom: 8, fontSize: 10, color: "#777", fontFamily: FONTS.mono, letterSpacing: 2 }}>PSYCHOÉDUCATION</Text>
                <Text style={{ fontSize: 15, color: "#3a3a3a", lineHeight: 24, fontStyle: "italic", fontFamily: FONTS.serif }}>"{day.psycho}"</Text>
              </View>

              {/* Exercise */}
              <View style={{ padding: 24, borderRadius: 20, marginBottom: 16, backgroundColor: '#FFFFFF' }}>
                <Text style={{ marginBottom: 6, fontSize: 10, color: '#2D7A55', fontFamily: FONTS.mono, letterSpacing: 2, fontWeight: '700' }}>EXERCICE PRINCIPAL</Text>
                <Text style={{ marginBottom: 20, fontSize: 18, color: '#1a1a1a', fontWeight: '700', fontFamily: FONTS.serif }}>{day.exercise.title}</Text>
                <ExercisePanel day={day} />
              </View>

              {/* Task */}
              <View style={{ paddingHorizontal: 18, paddingVertical: 16, borderRadius: 16, backgroundColor: `${day.color}28`, marginBottom: 16, flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <Text style={{ fontSize: 20, marginTop: 1 }}>📌</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ marginBottom: 5, fontSize: 10, color: day.accent, fontFamily: FONTS.mono, letterSpacing: 2, fontWeight: '700' }}>TÂCHE DU JOUR</Text>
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
