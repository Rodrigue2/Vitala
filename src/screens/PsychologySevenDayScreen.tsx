import React, { useState, useEffect, useRef } from "react";
import { View, Text, ScrollView, TouchableOpacity, Animated, Easing, StyleSheet, Platform, Dimensions, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from "@react-native-async-storage/async-storage";

const FONTS = {
  serif: Platform.OS === 'ios' ? 'Lora' : 'serif',
  mono: Platform.OS === 'ios' ? 'DM Mono' : 'monospace',
};

const DAYS = [
  {
    num: 1,
    theme: "Observer",
    title: "Comprendre ce qui se passe en moi",
    color: "#A8C5A0",
    accent: "#6B9E60",
    icon: "👁",
    mechanism: "Conscience émotionnelle",
    duration: "10 min",
    psycho: "Le stress n'est pas une faiblesse. C'est une réponse biologique normale — ton cerveau croit qu'il y a un danger. Aujourd'hui, on ne cherche pas à le faire disparaître. On va juste l'observer.",
    exercise: {
      title: "Bilan émotionnel guidé",
      type: "sliders",
      items: [
        { label: "Niveau de stress", icon: "⚡" },
        { label: "Qualité du sommeil", icon: "🌙" },
        { label: "Sentiment de contrôle", icon: "🎯" },
      ]
    },
    task: "Écrire une phrase : \"Aujourd'hui j'ai ressenti ___ parce que ___.\""
  },
  {
    num: 2,
    theme: "Respirer",
    title: "Reprendre le contrôle de ta respiration",
    color: "#A0B8D4",
    accent: "#4A7FA5",
    icon: "🌊",
    mechanism: "Régulation SNA",
    duration: "15 min (3×5)",
    psycho: "Quand tu contrôles ta respiration, tu envoies un signal direct à ton cerveau : il n'y a pas de danger. En 5 minutes, ta fréquence cardiaque se régule. C'est mesurable.",
    exercise: {
      title: "Cohérence cardiaque 5-5-5",
      type: "breathing",
      description: "Inspire 5s · Expire 5s · 3 fois par jour"
    },
    task: "Logger les 3 sessions dans la journée : réveil, pause déjeuner, coucher."
  },
  {
    num: 3,
    theme: "Ancrer",
    title: "Ancrer ton corps dans l'instant",
    color: "#C4A882",
    accent: "#8B6340",
    icon: "🌱",
    mechanism: "Grounding somatique",
    duration: "12 min",
    psycho: "Les ruminations vivent dans le passé ou le futur. Ton corps, lui, est toujours dans le présent. L'ancrer, c'est revenir ici.",
    exercise: {
      title: "Scan corporel + Technique 5-4-3-2-1",
      type: "grounding",
      items: ["5 choses que tu vois", "4 choses que tu peux toucher", "3 choses que tu entends", "2 choses que tu sens", "1 chose que tu goûtes"]
    },
    task: "Utiliser le 5-4-3-2-1 une fois dans la journée et noter le contexte."
  },
  {
    num: 4,
    theme: "Identifier",
    title: "Identifier la pensée qui te pèse",
    color: "#C4A0B4",
    accent: "#8B4070",
    icon: "🔍",
    mechanism: "TCC — Identification",
    duration: "10 min",
    psycho: "Derrière chaque émotion forte, il y a une pensée automatique — rapide, souvent inconsciente, souvent exagérée. Aujourd'hui on va l'attraper.",
    exercise: {
      title: "Journal ABC",
      type: "abc",
      fields: [
        { key: "A", label: "Situation déclenchante", example: "Mon chef n'a pas répondu à mon message" },
        { key: "B", label: "Pensée automatique", example: "Il est déçu de moi, je vais perdre mon poste" },
        { key: "C", label: "Émotion ressentie", example: "Anxiété — 8/10" },
      ]
    },
    task: "Remplis ton propre ABC pour une situation de la semaine."
  },
  {
    num: 5,
    theme: "Challenger",
    title: "Challenger la pensée",
    color: "#B4C4A0",
    accent: "#5A8040",
    icon: "⚖️",
    mechanism: "TCC — Restructuration",
    duration: "15 min",
    psycho: "Une pensée n'est pas un fait. Elle peut être vraie, partiellement vraie, ou complètement fausse. Aujourd'hui on la met à l'épreuve.",
    exercise: {
      title: "Les 4 questions de Byron Katie",
      type: "questions",
      items: [
        "Est-ce que cette pensée est vraie ?",
        "Est-ce que je peux en être absolument certain(e) ?",
        "Comment je me sens quand je crois cette pensée ?",
        "Qui serais-je sans cette pensée ?"
      ]
    },
    task: "Refaire l'ABC avec la nouvelle pensée — noter si l'émotion a changé."
  },
  {
    num: 6,
    theme: "Ritualiser",
    title: "Construire un ancrage émotionnel quotidien",
    color: "#D4C4A0",
    accent: "#A08040",
    icon: "📔",
    mechanism: "Journaling structuré",
    duration: "10 min",
    psycho: "Un rituel quotidien de 10 minutes crée une habitude de régulation qui dure bien après la fin du programme. On commence aujourd'hui.",
    exercise: {
      title: "Journaling structuré — Matin & Soir",
      type: "journal",
      morning: ["1 intention pour la journée", "1 chose anticipée avec plaisir"],
      evening: ["3 faits de la journée", "1 émotion dominante", "1 besoin non satisfait"]
    },
    task: "Compléter les deux parties : matin + soir."
  },
  {
    num: 7,
    theme: "Consolider",
    title: "Bilan et transition",
    color: "#A0B4C4",
    accent: "#305A80",
    icon: "🌅",
    mechanism: "Consolidation",
    duration: "10 min",
    psycho: "Tu as traversé 7 jours d'entraînement émotionnel. Ce n'est pas anodin. Aujourd'hui, on mesure le chemin parcouru.",
    exercise: {
      title: "Bilan guidé + Orientation",
      type: "bilan",
      questions: [
        "Quel exercice a eu le plus d'impact pour moi cette semaine ?",
        "Dans quelle situation de ma vie je vais l'utiliser désormais ?",
        "Quel aspect de ma santé mentale je veux travailler ensuite ?"
      ]
    },
    task: "Résumé personnalisé généré + orientation vers le programme suivant."
  }
];

function BreathingOrb() {
  const [phase, setPhase] = useState("inhale");
  const [count, setCount] = useState(1);
  const [active, setActive] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) {
      Animated.timing(scale, { toValue: 1, duration: 500, useNativeDriver: true }).start();
      return;
    }
    const cycle = ["inhale", "exhale"];
    let i = 0;
    let c = 1;
    
    Animated.timing(scale, {
        toValue: 1.25,
        duration: 5000,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true
    }).start();

    const tick = setInterval(() => {
      c++;
      if (c > 5) { 
        c = 1; 
        i = (i + 1) % 2; 
        Animated.timing(scale, {
            toValue: i === 0 ? 1.25 : 1,
            duration: 5000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
        }).start();
      }
      setPhase(cycle[i]);
      setCount(c);
    }, 1000);
    return () => clearInterval(tick);
  }, [active]);

  return (
    <View style={{ alignItems: "center", marginVertical: 20 }}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => setActive(!active)}>
        <Animated.View
          style={{
            width: 120, height: 120, borderRadius: 60,
            backgroundColor: active ? (phase === "inhale" ? "#4A7FA5" : "#1a3a55") : "#2a4a6a",
            transform: [{ scale }],
            justifyContent: "center", alignItems: "center",
            borderWidth: 2, borderColor: "rgba(126,200,227,0.3)"
          }}
        >
          <Text style={{ color: "#1a1a1a", fontSize: 14, fontFamily: FONTS.mono, letterSpacing: 1 }}>
            {active ? `${count}s` : "TAP"}
          </Text>
        </Animated.View>
      </TouchableOpacity>
      <Text style={{ color: "#A0C4D4", fontSize: 12, fontFamily: FONTS.mono, letterSpacing: 2, marginTop: 24 }}>
        {active ? (phase === "inhale" ? "INSPIRE" : "EXPIRE") : "DÉMARRER"}
      </Text>
    </View>
  );
}

function SliderItem({ label, icon }: any) {
  const [val, setVal] = useState(0);
  const [barW, setBarW] = useState(0);
  const GREEN = '#2D7A55';
  const pct = val / 10;
  const thumbLeft = barW > 0 ? pct * barW - 11 : 0;

  const handleTouch = (e: any) => {
    if (barW > 0) {
      const x = Math.max(0, Math.min(barW, e.nativeEvent.locationX));
      setVal(Math.round((x / barW) * 10));
    }
  };

  return (
    <View style={{ marginBottom: 22 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: 'center', marginBottom: 12 }}>
        <Text style={{ fontSize: 15, color: "#1a1a1a", fontFamily: FONTS.serif }}>
          {icon}  {label}
        </Text>
        <Text style={{ fontSize: 16, fontWeight: "800", color: GREEN, fontFamily: FONTS.mono }}>
          {val}/10
        </Text>
      </View>
      <View
        onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
        style={{ height: 30, justifyContent: 'center' }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouch}
        onResponderMove={handleTouch}
      >
        {/* Track */}
        <View style={{ height: 6, borderRadius: 3, backgroundColor: '#DDD9D3' }}>
          <View style={{ width: barW > 0 ? `${pct * 100}%` : '0%', height: '100%', backgroundColor: GREEN, borderRadius: 3 }} />
        </View>
        {/* Thumb */}
        {barW > 0 && (
          <View style={{
            position: 'absolute',
            left: thumbLeft,
            top: 4,
            width: 22, height: 22, borderRadius: 11,
            backgroundColor: '#FFFFFF',
            borderWidth: 2.5,
            borderColor: GREEN,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.18,
            shadowRadius: 4,
            elevation: 4
          }} />
        )}
      </View>
    </View>
  );
}

function DayCard({ day, isActive, onClick, isCompleted, isLocked }: any) {
  return (
    <TouchableOpacity
      onPress={isLocked ? undefined : onClick}
      activeOpacity={isLocked ? 1 : 0.7}
      style={{
        padding: 16,
        borderRadius: 16,
        backgroundColor: "#FFFFFF",
        borderWidth: 1.5,
        borderColor: isActive ? day.accent + '66' : '#EDE9E3',
        overflow: 'hidden',
        opacity: isLocked ? 0.5 : 1,
        shadowColor: isActive ? day.accent : '#000',
        shadowOffset: { width: 0, height: isActive ? 4 : 1 },
        shadowOpacity: isActive ? 0.12 : 0.04,
        shadowRadius: isActive ? 12 : 4,
        elevation: isActive ? 4 : 1
      }}
    >
      {isActive && (
          <LinearGradient 
              colors={[`${day.color}18`, `${day.accent}0A`]} 
              style={StyleSheet.absoluteFillObject} 
          />
      )}
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{
          width: 48, height: 48, borderRadius: 14,
          backgroundColor: isActive ? `${day.color}30` : '#F5F2EE',
          justifyContent: "center", alignItems: "center",
          marginRight: 14
        }}>
          <Text style={{ fontSize: 24 }}>{isLocked ? "🔒" : day.icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <Text style={{
              fontSize: 10, fontFamily: FONTS.mono,
              color: isActive ? day.accent : "#666",
              letterSpacing: 2, textTransform: "uppercase",
              marginRight: 8
            }}>
              JOUR {day.num}
            </Text>
            {!isLocked && (
              <View style={{ backgroundColor: "rgba(0,0,0,0.05)", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                <Text style={{ fontSize: 9, fontFamily: FONTS.mono, color: isActive ? day.color : "#666" }}>
                  {day.duration}
                </Text>
              </View>
            )}
          </View>
          <Text style={{
            fontSize: 14, fontWeight: "600", color: isActive ? "#1a1a1a" : "#888",
            fontFamily: FONTS.serif
          }} numberOfLines={1}>
            {isLocked ? "Contenu verrouillé" : `${day.theme} — ${day.title}`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {isCompleted ? (
            <Ionicons name="checkmark-circle" size={20} color={day.accent} />
          ) : isLocked ? (
            <Ionicons name="lock-closed" size={16} color="#444" />
          ) : (
            <View style={{
              width: 8, height: 8, borderRadius: 4,
              backgroundColor: isActive ? day.accent : "rgba(255,255,255,0.1)",
            }} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

function ExercisePanel({ day }: any) {
  const ex = day.exercise;

  if (ex.type === "sliders") {
    return <View>{ex.items.map((item: any, i: number) => <SliderItem key={i} {...item} />)}</View>;
  }

  if (ex.type === "breathing") {
    return (
      <View style={{ alignItems: "center", paddingVertical: 20 }}>
        <BreathingOrb />
        <Text style={{ textAlign: "center", color: "#A0B8D4", fontSize: 13, fontFamily: FONTS.mono, letterSpacing: 1, marginVertical: 16 }}>
          {ex.description}
        </Text>
        <View style={{ flexDirection: "row", gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          {["Réveil", "Déjeuner", "Coucher"].map((s, i) => (
            <View key={i} style={{
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
              backgroundColor: "rgba(74,127,165,0.15)",
              borderColor: "rgba(74,127,165,0.3)", borderWidth: 1
            }}>
                <Text style={{fontSize: 12, color: "#A0B8D4", fontFamily: FONTS.mono}}>{s}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (ex.type === "grounding") {
    return (
      <View style={{ gap: 8 }}>
        {ex.items.map((item: any, i: number) => (
          <View key={i} style={{
            flexDirection: "row", alignItems: "center",
            paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10,
            backgroundColor: "rgba(196,168,130,0.08)",
            borderColor: "rgba(196,168,130,0.15)", borderWidth: 1,
            marginBottom: 8
          }}>
            <View style={{
              width: 28, height: 28, borderRadius: 14,
              backgroundColor: `rgba(196,168,130,0.2)`,
              justifyContent: "center", alignItems: "center",
              marginRight: 12
            }}>
                <Text style={{fontSize: 13, fontWeight: "bold", color: "#C4A882", fontFamily: FONTS.mono}}>{5 - i}</Text>
            </View>
            <Text style={{ fontSize: 14, color: "#3a3a3a", fontFamily: FONTS.serif, flex: 1, lineHeight: 20 }}>{item}</Text>
          </View>
        ))}
      </View>
    );
  }

  if (ex.type === "abc") {
    return (
      <View style={{ gap: 12 }}>
        {ex.fields.map((f: any, i: number) => (
          <View key={i} style={{
            padding: 16, borderRadius: 12,
            backgroundColor: "rgba(196,160,180,0.06)",
            borderColor: "rgba(196,160,180,0.15)", borderWidth: 1,
            marginBottom: 12
          }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: "bold", color: "#C4A0B4", fontFamily: FONTS.mono, marginRight: 10 }}>{f.key}</Text>
              <Text style={{ fontSize: 12, color: "#888", fontFamily: FONTS.mono, textTransform: "uppercase", letterSpacing: 1, flex: 1 }}>{f.label}</Text>
            </View>
            <Text style={{ fontSize: 13, color: "#3a3a3a", fontFamily: FONTS.serif, fontStyle: "italic", lineHeight: 20 }}>ex. {f.example}</Text>
          </View>
        ))}
      </View>
    );
  }

  if (ex.type === "questions") {
    return (
      <View style={{ gap: 10 }}>
        {ex.items.map((q: string, i: number) => (
          <View key={i} style={{
            padding: 16, borderRadius: 12,
            backgroundColor: "rgba(180,196,160,0.06)",
            borderColor: "rgba(180,196,160,0.15)", borderWidth: 1,
            flexDirection: "row", alignItems: "flex-start",
            marginBottom: 10
          }}>
            <Text style={{ fontSize: 12, color: "#5A8040", fontFamily: FONTS.mono, fontWeight: "bold", marginTop: 2, marginRight: 12 }}>Q{i + 1}</Text>
            <Text style={{ fontSize: 14, color: "#3a3a3a", fontFamily: FONTS.serif, lineHeight: 22, flex: 1 }}>{q}</Text>
          </View>
        ))}
      </View>
    );
  }

  if (ex.type === "journal") {
    return (
      <View style={{ gap: 20 }}>
        <View>
          <Text style={{ marginBottom: 10, fontSize: 12, color: "#D4C4A0", fontFamily: FONTS.mono, letterSpacing: 2, textTransform: "uppercase" }}>☀️ Matin</Text>
          {ex.morning.map((item: string, i: number) => (
            <View key={i} style={{
              padding: 14, marginBottom: 8, borderRadius: 10,
              backgroundColor: "rgba(212,196,160,0.06)",
              borderColor: "rgba(212,196,160,0.12)", borderWidth: 1
            }}>
                <Text style={{ fontSize: 14, color: "#3a3a3a", fontFamily: FONTS.serif }}>{item}</Text>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 10 }}>
          <Text style={{ marginBottom: 10, fontSize: 12, color: "#A0B4C4", fontFamily: FONTS.mono, letterSpacing: 2, textTransform: "uppercase" }}>🌙 Soir</Text>
          {ex.evening.map((item: string, i: number) => (
            <View key={i} style={{
              padding: 14, marginBottom: 8, borderRadius: 10,
              backgroundColor: "rgba(160,180,196,0.06)",
              borderColor: "rgba(160,180,196,0.12)", borderWidth: 1
            }}>
                <Text style={{ fontSize: 14, color: "#3a3a3a", fontFamily: FONTS.serif }}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (ex.type === "bilan") {
    return (
      <View style={{ gap: 10 }}>
        {ex.questions.map((q: string, i: number) => (
          <View key={i} style={{ padding: 16, borderRadius: 12, backgroundColor: "rgba(160,180,196,0.06)", borderColor: "rgba(160,180,196,0.15)", borderWidth: 1, marginBottom: 10 }}>
            <Text style={{ fontSize: 14, color: "#3a3a3a", fontFamily: FONTS.serif, lineHeight: 22 }}>{q}</Text>
          </View>
        ))}
        <View style={{ marginTop: 12, padding: 20, borderRadius: 12, backgroundColor: "rgba(48,90,128,0.2)", borderColor: "rgba(160,180,196,0.25)", borderWidth: 1, alignItems: "center" }}>
          <Text style={{ marginBottom: 6, fontSize: 12, color: "#A0B4C4", fontFamily: FONTS.mono, letterSpacing: 1 }}>PROGRAMME SUIVANT</Text>
          <Text style={{ fontSize: 16, color: "#1a1a1a", fontFamily: FONTS.serif }}>Restructuration cognitive — 14 jours →</Text>
        </View>
      </View>
    );
  }

  return null;
}

export default function PsychologySevenDayScreen() {
  const [activeDay, setActiveDay] = useState(0);
  const [view, setView] = useState<"overview" | "detail">("detail");
  const [completedDays, setCompletedDays] = useState<boolean[]>(new Array(7).fill(false));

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
            await AsyncStorage.setItem('@psychology_7day_completed', JSON.stringify(resetDays));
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
      const saved = await AsyncStorage.getItem('@psychology_7day_completed');
      if (saved) setCompletedDays(JSON.parse(saved));
    } catch (e) {}
  };

  const validateDay = async () => {
    const newCompleted = [...completedDays];
    newCompleted[activeDay] = true;
    
    if (activeDay === DAYS.length - 1) {
      // Programme achevé : on réinitialise tout
      const resetDays = new Array(DAYS.length).fill(false);
      setCompletedDays(resetDays);
      await AsyncStorage.setItem('@psychology_7day_completed', JSON.stringify(resetDays));
      await AsyncStorage.setItem('@psychology_7day_finished', 'true');
      Alert.alert("Félicitations !", "Vous avez terminé le programme de 7 jours. Votre progression a été réinitialisée.", [
        { text: "Super", onPress: () => navigation.goBack() }
      ]);
    } else {
      setCompletedDays(newCompleted);
      await AsyncStorage.setItem('@psychology_7day_completed', JSON.stringify(newCompleted));
    }
  };
  const day = DAYS[activeDay];
  const navigation = useNavigation();

  return (
    <View style={{ flex: 1, backgroundColor: "#F7F5F2" }}>
      <LinearGradient
          colors={[`${day.color}22`, '#F7F5F2']}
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
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#A8C5A0", marginRight: 10 }} />
              <Text style={{ fontSize: 10, fontFamily: FONTS.mono, color: "#A8C5A0", letterSpacing: 3, textTransform: "uppercase" }}>
                Vitalia · Module Déstresser
              </Text>
            </View>
            <Text style={{ fontSize: 28, color: "#1a1a1a", fontFamily: FONTS.serif, lineHeight: 34 }}>
              Programme <Text style={{ fontStyle: "italic", color: "#A8C5A0" }}>7 jours</Text>
            </Text>
            <Text style={{ marginTop: 8, color: "#888", fontSize: 14, fontFamily: FONTS.mono }}>
              Régulation émotionnelle d'urgence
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
              {/* Timeline overview */}
              <View>
                <View style={{ position: "absolute", left: 35, top: 0, bottom: 0, width: 1, backgroundColor: "rgba(0,0,0,0.06)" }} />
                
                {DAYS.map((d, i) => (
                  <View key={i} style={{ flexDirection: "row", marginBottom: 16 }}>
                    <View style={{ width: 70, alignItems: "center", paddingTop: 24 }}>
                      <View style={{
                        width: 12, height: 12, borderRadius: 6,
                        backgroundColor: activeDay === i ? d.accent : "rgba(255,255,255,0.1)",
                        borderColor: activeDay === i ? d.color : "transparent", borderWidth: 2,
                        zIndex: 1
                      }} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <DayCard 
                        day={d} 
                        isActive={activeDay === i} 
                        onClick={() => { setActiveDay(i); setView("detail"); }} 
                        isCompleted={completedDays[i]}
                        isLocked={!isDayUnlocked(i)}
                      />
                    </View>
                  </View>
                ))}
              </View>

              {/* Summary stats */}
              <View style={{ marginTop: 32, padding: 24, borderRadius: 16, backgroundColor: "#1a1a1a", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3, borderColor: "rgba(255,255,255,0.06)", borderWidth: 1 }}>
                <Text style={{ marginBottom: 20, fontSize: 10, color: "#777", fontFamily: FONTS.mono, letterSpacing: 2 }}>RÉSUMÉ DU PROGRAMME</Text>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  {[
                    { val: "7", label: "Jours" },
                    { val: "~75", label: "Min total" },
                    { val: "3", label: "Mécanismes" },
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
                      backgroundColor: "rgba(48,90,128,0.1)", 
                      borderColor: "rgba(48,90,128,0.3)", 
                      borderWidth: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8
                    }}
                  >
                    <Ionicons name="refresh" size={18} color="#A0B4C4" />
                    <Text style={{ color: "#A0B4C4", fontFamily: FONTS.mono, fontSize: 12, fontWeight: "700" }}>RÉINITIALISER MA PROGRESSION</Text>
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

              {/* Day header */}
              <View style={{ padding: 24, borderRadius: 20, backgroundColor: `${day.color}15`, borderColor: `${day.accent}33`, borderWidth: 1.5, marginBottom: 20, overflow: 'hidden' }}>
                 <LinearGradient 
                    colors={[`${day.color}15`, `${day.accent}15`]} 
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
              <View style={{ paddingHorizontal: 20, paddingVertical: 16, borderRadius: 14, marginBottom: 20, backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderLeftColor: `${day.accent}66`, borderLeftWidth: 4 }}>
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
                  <Text style={{ fontSize: 15, color: '#3a3a3a', lineHeight: 24, fontFamily: FONTS.serif }}>{day.task}</Text>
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
                  height: 58,
                  borderRadius: 16,
                  backgroundColor: isProgramFinished
                    ? '#305A80'
                    : completedDays[activeDay]
                    ? '#D0ECD8'
                    : '#2D7A55',
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 10,
                  marginBottom: 24
                }}
              >
                <Ionicons
                  name={isProgramFinished ? 'refresh' : completedDays[activeDay] ? 'checkmark-circle' : 'checkmark'}
                  size={22}
                  color={completedDays[activeDay] && !isProgramFinished ? '#2D7A55' : '#FFFFFF'}
                />
                <Text style={{
                  color: completedDays[activeDay] && !isProgramFinished ? '#2D7A55' : '#FFFFFF',
                  fontSize: 15,
                  fontWeight: '800',
                  fontFamily: FONTS.mono,
                  letterSpacing: 1.5
                }}>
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
