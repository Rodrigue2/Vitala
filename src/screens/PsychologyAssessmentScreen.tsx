import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet, Pressable,
    ActivityIndicator, SafeAreaView, StatusBar, Platform
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ═══════════════════════════════════════════════════════════════
// VITALIA PSY V9.5 — FULL ENGINE
// ═══════════════════════════════════════════════════════════════

const DIM_COLORS: any = { clinical:"#ef4444", trauma:"#a855f7", developmental:"#3b82f6", social:"#06b6d4", work:"#22c55e" };
const DIM_LABEL: any  = { clinical:"Clinique", trauma:"Trauma", developmental:"Developpement", social:"Social", work:"Travail" };
const DIMENSION_WEIGHTS: any = { clinical:1.4, trauma:1.5, developmental:1.0, social:1.1, work:1.2 };

// ── TYPES ────────────────────────────────────────────────────
// A  : { intensity:0|1|2, duration:0|1|2 }
// B  : 0|1|2
// C1 : 0|1
// C2 : { triggered:0|1 }

function computeWeightedAnswer(answer: any, type: string) {
  if (!answer && answer !== 0) return 0;
  if (type === "A") {
    const i = answer?.intensity ?? 0;
    const d = answer?.duration ?? 0;
    return i * (1 + d * 0.5);
  }
  if (type === "B") return typeof answer === "number" ? answer : (answer?.intensity ?? 0);
  if (type === "C1") return typeof answer === "number" ? answer : (answer?.triggered ?? 0);
  return 0;
}

const QUESTIONS: any[] = [
  // ── Humeur & Depression (Q1-Q8) ──
  {id:1, text:"Je me sens triste ou deprimee frequemment",                    dims:["clinical"], weight:1.2, type:"A"},
  {id:2, text:"J ai de l anxiete ou de l angoisse difficile a controler",       dims:["clinical"], weight:1.2, type:"A"},
  {id:3, text:"J ai des pensees negatives sur moi-meme ou mon avenir",          dims:["clinical"], weight:1.3, type:"A"},
  {id:4, text:"Je n ai plus envie de faire des choses qui me plaisaient avant", dims:["clinical"], weight:1.2, type:"A"},
  {id:5, text:"Je ressens un vide interieur ou un sentiment de ne rien ressentir",dims:["clinical"], weight:1.2, type:"A"},
  {id:6, text:"Mes emotions sont tres intenses et difficiles a gerer",           dims:["clinical"], weight:1.2, type:"A"},
  {id:7, text:"Je me sens irritable, impatiente ou en colere sans raison claire",dims:["clinical"], weight:1.2, type:"A"},
  {id:8, text:"Je perds parfois le controle de mes emotions",                   dims:["clinical"], weight:1.3, type:"A"},
  // ── Cognition & Fatigue (Q9-Q13) ──
  {id:9, text:"J ai du mal a dormir ou je dors trop",                           dims:["clinical"], weight:1.2, type:"A"},
  {id:10,text:"Je me sens mentalement epuisee meme apres du repos",           dims:["clinical"], weight:1.2, type:"A"},
  {id:11,text:"Je n arrive pas a me concentrer sur une tache simple",           dims:["clinical"], weight:1.2, type:"A"},
  {id:12,text:"Je dois faire de gros efforts pour prendre des decisions simples",dims:["clinical"], weight:1.2, type:"A"},
  {id:13,text:"Mon cerveau tourne au ralenti, je me sens dans le brouillard",   dims:["clinical"], weight:1.2, type:"A"},
  // ── Trauma (Q14-Q20) ──
  {id:14,text:"Avez-vous vecu un evenement tres traumatisant ou choquant ?",    dims:["clinical","trauma"], weight:1.5, type:"C2"},
  {id:15,text:"Des images ou souvenirs de cet evenement reviennent involontairement",dims:["clinical","trauma"],weight:1.5,type:"A",gatedBy:14},
  {id:16,text:"J evite les personnes, lieux ou situations qui me rappellent cet evenement",dims:["trauma"],weight:1.5,type:"A",gatedBy:14},
  {id:17,text:"J ai l impression de revivre cet evenement comme s il se passait maintenant",dims:["trauma"],weight:1.5,type:"A",gatedBy:14},
  {id:18,text:"Je suis constamment sur le qui-vive, comme si un danger etait imminent",dims:["trauma"],weight:1.5,type:"A",gatedBy:14},
  {id:19,text:"J ai du mal a faire confiance aux gens depuis cet evenement",dims:["trauma"],weight:1.4,type:"B",gatedBy:14},
  {id:20,text:"Des pensees liees a cet evenement envahissent mon quotidien",     dims:["clinical","trauma"],weight:1.5,type:"A",gatedBy:14},
  // ── Developpement (Q21-Q30) ──
  {id:21,text:"Mon enfance a ete marquee par l instabilite",dims:["developmental"],weight:1,type:"C1"},
  {id:22,text:"Je n ai pas eu de protection ou de securite suffisante dans mon enfance",dims:["developmental"],weight:1,type:"C1"},
  {id:23,text:"J ai vecu de la peur de maniere repetee dans mon enfance",       dims:["developmental"],weight:1,type:"C1"},
  {id:24,text:"J ai du assumer des responsabilites d adulte etant encore enfant",dims:["developmental"],weight:1,type:"C1"},
  {id:25,text:"J ai eu une enfance globalement stable et securisante",dims:["developmental"],weight:1,type:"B",protective:true},
  {id:26,text:"J ai eu au moins un adulte de confiance et bienveillant dans mon enfance",dims:["developmental"],weight:1,type:"B",protective:true},
  {id:27,text:"Je me sentais ecoutee et comprise dans mon enfance",          dims:["developmental"],weight:1,type:"B",protective:true},
  {id:28,text:"J ai du mal a exprimer ce que je ressens",dims:["developmental"],weight:1,type:"B"},
  {id:29,text:"Il m est difficile de faire confiance aux autres",dims:["developmental"],weight:1,type:"B"},
  {id:30,text:"Je reagis de facon excessive face a des situations de stress",    dims:["developmental"],weight:1,type:"B"},
  // ── Social (Q31-Q42) ──
  {id:31,text:"Mes relations avec les autres sont souvent instables ou conflictuelles",dims:["social"],weight:1.1,type:"A"},
  {id:32,text:"Je me retrouve souvent seul(e) ou isole(e) meme si je le voudrais autrement",dims:["social"],weight:1.1,type:"A"},
  {id:33,text:"J ai regulierement des conflits avec des proches ou des collegues",dims:["social"],weight:1.1,type:"A"},
  {id:34,text:"Il m est difficile de faire confiance a quelqu un",dims:["social"],weight:1.1,type:"B"},
  {id:35,text:"J ai du mal a dire ce dont j ai besoin aux autres",dims:["social"],weight:1.1,type:"B"},
  {id:36,text:"Je me sens souvent incomprise par mon entourage",               dims:["social"],weight:1.1,type:"A"},
  {id:37,text:"Je suis facilement affectee par le regard ou le jugement des autres",dims:["social"],weight:1.1,type:"B"},
  {id:38,text:"Je ressens une pression sociale forte dans mon quotidien",         dims:["social"],weight:1.1,type:"A"},
  {id:39,text:"Je sens un ecart entre ce que l on attend de moi et ce dont j ai besoin",dims:["social"],weight:1.1,type:"B"},
  {id:40,text:"Je me sens souvent a ma place dans les groupes",                   dims:["social"],weight:1.1,type:"A"},
  {id:41,text:"Je m oublie souvent pour satisfaire les besoins des autres",dims:["social"],weight:1.1,type:"B"},
  {id:42,text:"J evite les situations sociales pour ne pas ressentir de malaise",dims:["social"],weight:1.1,type:"A"},
  // ── Travail (Q43-Q50) ──
  {id:43,text:"J ai du mal a maintenir mon attention au travail ou en cours",    dims:["work"],weight:1.2,type:"A"},
  {id:44,text:"J oublie frequemment des taches, rendez-vous ou informations importantes",dims:["work"],weight:1.2,type:"A"},
  {id:45,text:"J ai souvent le sentiment d avoir l esprit dans le brouillard au travail",dims:["work"],weight:1.2,type:"A"},
  {id:46,text:"J ai du mal a m organiser ou planifier mes taches",               dims:["work"],weight:1.2,type:"A"},
  {id:47,text:"Je suis facilement distraite et j ai du mal a rester concentree",dims:["work"],weight:1.2,type:"A"},
  {id:48,text:"Je ressens un stress important lie a mon travail ou mes etudes",  dims:["work"],weight:1.2,type:"A"},
  {id:49,text:"Je n arrive pas a respecter mes delais ou mes engagements",       dims:["work"],weight:1.2,type:"A"},
  {id:50,text:"Je me sens surchargee mentalement par mes responsabilites",   dims:["work"],weight:1.2,type:"A"},
];

function computeScores(answers: any) {
  const scores: any = {clinical:0,trauma:0,developmental:0,social:0,work:0};
  const max: any    = {clinical:0,trauma:0,developmental:0,social:0,work:0};
  const traumaTriggered = (answers[14]?.triggered ?? answers[14] ?? 0) === 1;
  for (const q of QUESTIONS) {
    if (q.gatedBy === 14 && !traumaTriggered) continue;
    let raw = 0, maxRaw = 0;
    if (q.type === "A") {
      raw = computeWeightedAnswer(answers[q.id], "A"); maxRaw = 4;
    } else if (q.type === "B") {
      const val = typeof answers[q.id]==="number" ? answers[q.id] : 0;
      raw = q.protective ? (2-val) : val; maxRaw = 2;
    } else if (q.type === "C1") {
      raw = answers[q.id] ?? 0; maxRaw = 1;
    } else if (q.type === "C2") {
      raw = traumaTriggered ? 1 : 0; maxRaw = 1;
    }
    for (const d of q.dims) { scores[d] += raw * q.weight; max[d] += maxRaw * q.weight; }
  }
  for (const k in scores) scores[k] = max[k] ? scores[k]/max[k] : 0;
  return scores;
}

function computeRisk(answers: any) {
  const traumaTriggered = (answers[14]?.triggered ?? 0) === 1;
  const ids = [1,2,8,...(traumaTriggered?[15,20]:[])];
  let score = 0, max = 0;
  for (const id of ids) { score += computeWeightedAnswer(answers[id], "A"); max += 4; }
  return max ? score/max : 0;
}

function computeGlobal(scores: any) {
  let sum=0,total=0;
  for (const d in DIMENSION_WEIGHTS) { sum += scores[d]*DIMENSION_WEIGHTS[d]; total += DIMENSION_WEIGHTS[d]; }
  return Math.round((sum/total)*100);
}

function getLabel(g: number) {
  if (g>=70) return "Severe";   // Sévère
  if (g>=45) return "Modere";   // Modéré
  if (g>=20) return "Leger";    // Léger
  return "OK";
}

function computeRouting(scores: any, risk: number) {
  const r: string[] = [];
  if (risk>0.6 || scores.clinical>0.7)   r.push("Psychologue clinicien");
  if (scores.trauma>0.6)                  r.push("Specialiste trauma");
  if (scores.work>0.6)                    r.push("Psychologue travail");
  if (scores.social>0.6)                  r.push("Psychologue social");
  if (scores.developmental>0.6)           r.push("Psychologue developpement");
  if (!r.length)                          r.push("Coach bien-etre");
  return r;
}

function runV95(answers: any) {
  const scores = computeScores(answers);
  const risk   = computeRisk(answers);
  const global = computeGlobal(scores);
  return { scores, risk, global, label:getLabel(global), routing:computeRouting(scores,risk) };
}

function computeProfile(global: number, scores: any) {
  const dominant = Object.entries(scores).sort(([,a]:any,[,b]:any)=>b-a)[0][0];
  const labMap: any = {clinical:'Clinique',trauma:'Trauma',developmental:'Developpement',social:'Social',work:'Travail'};
  if (global>=70) return {classe:'D',label:'Detresse severe',   zoneLabel:'Suivi clinique',     zoneColor:'#ef4444',dominant:labMap[dominant]};
  if (global>=45) return {classe:'C',label:'Detresse moderee',  zoneLabel:'Suivi clinique',     zoneColor:'#f97316',dominant:labMap[dominant]};
  if (global>=20) return {classe:'B',label:'Detresse legere',   zoneLabel:'Auto-gestion guidee',zoneColor:'#eab308',dominant:labMap[dominant]};
  return              {classe:'A',label:'Bien-etre satisfaisant',zoneLabel:'Surveillance',       zoneColor:'#22c55e',dominant:labMap[dominant]};
}
// ── MOTEUR D'ORIENTATION V9.5 ─────────────────────────────────────
function orientToProgram({ global, risk, scores }: any) {
  const dim = scores ?? {};

  // URGENCE — pas de programme en autonomie
  if (risk > 0.6 || (dim.clinical ?? 0) > 0.7) {
    return {
      programId: null,
      urgency: true,
      title: null,
      days: null,
      accroche: "Ton niveau de detresse necessite un accompagnement professionnel immediat.",
      reason: "Les programmes en autonomie ne sont pas adaptes a ta situation actuelle.",
      color: "#f87171",
      icon: "alert-circle",
    };
  }

  // DIMENSION DOMINANTE → accroche personnalisee
  const domLabel: any = {
    clinical:     "Ta charge emotionnelle est elevee en ce moment.",
    trauma:       "Ton passe pese encore sur ton present.",
    developmental:"Des schemas anciens influencent ta facon de reagir.",
    social:       "Tes relations sont une source de tension importante.",
    work:     "Ton environnement professionnel impacte ton equilibre.",
  };
  const dominant = Object.entries(dim).sort((a: any, b: any) => (b[1] as number) - (a[1] as number))[0]?.[0] ?? "clinical";
  const accroche = domLabel[dominant] ?? "";

  // 7 JOURS — stabilisation
  if (global >= 45 || risk > 0.35 || (dim.clinical ?? 0) > 0.45) {
    return {
      programId: "7j",
      route: "PsychologySevenDay",
      urgency: false,
      title: "Regulation emotionnelle",
      days: 7,
      subtitle: "Stabiliser · Ancrer · Respirer",
      accroche,
      reason: "Ton score indique une detresse active. Avant tout travail cognitif, ton système nerveux a besoin d'etre stabilise.",
      method: "TCC · Coherence cardiaque · Grounding somatique",
      unlocks: "14j",
      color: "#A8C5A0",
      accent: "#3D8A64",
      icon: "leaf-outline",
      intensity: "Modere",
      consultation: true,
    };
  }

  // 14 JOURS — restructuration
  if (global >= 20 || (dim.clinical ?? 0) > 0.25 || (dim.social ?? 0) > 0.45 || (dim.work ?? 0) > 0.45) {
    return {
      programId: "14j",
      route: "PsychologyFourteenDay",
      urgency: false,
      title: "Restructuration cognitive",
      days: 14,
      subtitle: "Identifier · Challenger · Transformer",
      accroche,
      reason: "Des schemas de pensee negatifs freinent ton bien-être. Ce programme les travaille a la racine.",
      method: "TCC · ACT · Byron Katie",
      unlocks: "30j",
      color: "#C4A0B4",
      accent: "#8B4070",
      icon: "refresh-outline",
      intensity: "Leger",
      consultation: false,
    };
  }

  // 30 JOURS — resilience
  return {
    programId: "30j",
    route: "PsychologyThirtyDay",
    urgency: false,
    title: "Resilience & bien-etre durable",
    days: 30,
    subtitle: "Conscience · Emotions · Sens · Resilience",
    accroche,
    reason: "Tu es dans un bon equilibre. Ce programme construit une sante mentale solide sur le long terme.",
    method: "MBSR · PERMA · Seligman · Frankl",
    unlocks: null,
    color: "#9EC4B0",
    accent: "#2D7A55",
    icon: "sunny-outline",
    intensity: "Prevention",
    consultation: false,
  };
}

function RecommendedProgramCard({ orientation, navigation }: any) {
  if (orientation.urgency) {
    return (
      <View style={{
        marginTop: 10,
        padding: 20,
        borderRadius: 18,
        backgroundColor: "rgba(239,68,68,0.06)",
        borderWidth: 1.5,
        borderColor: "rgba(239,68,68,0.25)"
      }}>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 14 }}>
          <Ionicons name="alert-circle" size={28} color="#f87171" />
          <View style={{flex: 1}}>
            <Text style={{ fontSize: 16, fontWeight: '700', color:"#1a1a1a", marginBottom: 4 }}>
              Consultation recommandee
            </Text>
            <Text style={{ fontSize: 13, color: "#666666", lineHeight: 20 }}>
              {orientation.accroche}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 12, color: "#64748B", lineHeight: 18, fontStyle: "italic", marginBottom: 16 }}>
          {orientation.reason}
        </Text>
        <Pressable onPress={() => navigation.navigate('ConsultationCategorie', { category: 'psychologie' })} 
          style={{ width: "100%", padding: 14, borderRadius: 12, backgroundColor: "rgba(239,68,68,0.15)", borderWidth: 1, borderColor: "rgba(239,68,68,0.3)", alignItems: 'center' }}>
          <Text style={{ color: "#f87171", fontSize: 14, fontWeight: '600' }}>Trouver un professionnel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{
      marginTop: 10,
      borderRadius: 18,
      overflow: "hidden",
      borderWidth: 1.5,
      borderColor: orientation.accent + '44',
      backgroundColor: orientation.color + '10',
    }}>
      <View style={{
        padding: 18,
        borderBottomWidth: 1,
        borderBottomColor: orientation.accent + '20',
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center", flex: 1 }}>
          <View style={{
            width: 44, height: 44, borderRadius: 12,
            backgroundColor: orientation.color + '20',
            borderWidth: 1, borderColor: orientation.accent + '33',
            alignItems: "center", justifyContent: "center"
          }}>
            <Ionicons name={orientation.icon} size={22} color={orientation.accent} />
          </View>
          <View style={{flex: 1}}>
            <Text style={{
              fontSize: 9, color: orientation.accent,
              fontWeight: '700', letterSpacing: 1.5,
              marginBottom: 2
            }}>
              PROGRAMME · {orientation.intensity.toUpperCase()}
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color:"#1a1a1a" }}>
              {orientation.title}
            </Text>
          </View>
        </View>
        <View style={{
          width: 52, height: 52, borderRadius: 14,
          backgroundColor: orientation.accent + '22',
          borderWidth: 1, borderColor: orientation.accent + '44',
          alignItems: "center", justifyContent: "center"
        }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color:"#1a1a1a" }}>
            {orientation.days}
          </Text>
          <Text style={{ fontSize: 9, color: "#666666", fontWeight: '700' }}>
            jours
          </Text>
        </View>
      </View>

      <View style={{ padding: 18, paddingBottom: 0, flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        {orientation.subtitle.split(" · ").map((s: string, i: number) => (
          <View key={i} style={{
            paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20,
            backgroundColor: orientation.color + '18',
            borderWidth: 1, borderColor: orientation.accent + '28'
          }}>
            <Text style={{ fontSize: 10, color: orientation.color, fontWeight: '600' }}>{s}</Text>
          </View>
        ))}
      </View>

      <View style={{
        margin: 18, marginTop: 12, marginBottom: 0,
        padding: 12, borderRadius: 10,
        backgroundColor: "rgba(0,0,0,0.2)",
        borderLeftWidth: 3, borderLeftColor: orientation.accent + '66'
      }}>
        <Text style={{ fontSize: 13, color: "#64748B", lineHeight: 20, fontStyle: "italic" }}>
          "{orientation.accroche}"
        </Text>
      </View>

      <Text style={{ margin: 18, marginTop: 10, marginBottom: 0, fontSize: 12, color: "#666666", lineHeight: 18 }}>
        {orientation.reason}
      </Text>

      <View style={{ padding: 18, paddingBottom: 0 }}>
        <Text style={{ fontSize: 9, color: "#475569", fontWeight: '700', letterSpacing: 1.5 }}>METHODES CLINIQUES</Text>
        <Text style={{ marginVertical: 4, fontSize: 11, color: orientation.accent, fontWeight: '600' }}>
          {orientation.method}
        </Text>
      </View>

      {orientation.consultation && (
        <View style={{
          margin: 18, marginTop: 12, marginBottom: 0,
          padding: 12, borderRadius: 10,
          backgroundColor: "rgba(251,146,60,0.08)",
          borderWidth: 1, borderColor: "rgba(251,146,60,0.2)",
          flexDirection: "row", gap: 8, alignItems: "center"
        }}>
          <Ionicons name="warning-outline" size={16} color="#fb923c" />
          <Text style={{ flex: 1, fontSize: 11, color: "#fb923c", lineHeight: 16 }}>
            Un suivi professionnel est recommande en parallèle de ce programme.
          </Text>
        </View>
      )}

      {orientation.unlocks && (
        <View style={{
          margin: 18, marginTop: 12, marginBottom: 0,
          flexDirection: "row", alignItems: "center", gap: 8
        }}>
          <Text style={{ fontSize: 10, color: "#475569", fontWeight: '700' }}>DEBLOQUE ENSUITE</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: "rgba(0,0,0,0.06)" }} />
          <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 20, backgroundColor: "white",  borderWidth: 1, borderColor: "rgba(0,0,0,0.08)" }}>
            <Text style={{ fontSize: 10, color: "#666666" }}>Programme {orientation.unlocks} →</Text>
          </View>
        </View>
      )}

      <View style={{ padding: 18 }}>
        <Pressable onPress={() => navigation.navigate(orientation.route)}
          style={{ width: "100%", padding: 16, borderRadius: 14, backgroundColor: orientation.accent, alignItems: 'center' }}>
          <Text style={{ color:"#1a1a1a", fontSize: 16, fontWeight: '800' }}>Demarrer le programme {orientation.days}j</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('ConsultationCategorie', { category: 'psychologie' })}
          style={{ width: "100%", padding: 12, borderRadius: 12, marginTop: 8, alignItems: 'center' }}>
          <Text style={{ color: "#64748B", fontSize: 13 }}>Voir un specialiste a la place</Text>
        </Pressable>
      </View>
    </View>
  );
}

const ROUTING_MAP: any = {
  "Psychologue clinicien":     {specialty:"Psychologue clinicien",    role:"Soins prioritaires",    priority:"Elevee",color:"#ef4444",cat:"psychologie"},
  "Specialiste trauma":        {specialty:"Specialiste trauma",        role:"Traitement trauma",      priority:"Elevee",color:"#a855f7",cat:"psychologie"},
  "Psychologue travail":       {specialty:"Psychologue travail",       role:"Burn-out / Performance", priority:"Moyenne",color:"#22c55e",cat:"psychologie"},
  "Psychologue social":        {specialty:"Psychologue social",        role:"Relations / Integration",priority:"Moyenne",color:"#06b6d4",cat:"psychologie"},
  "Psychologue developpement": {specialty:"Psychologue developpement", role:"Histoire personnelle",   priority:"Moyenne",color:"#3b82f6",cat:"psychologie"},
  "Coach bien-etre":           {specialty:"Coach bien-etre",           role:"Prevention et maintien", priority:"Faible", color:"#22c55e",cat:null},
};

const PROGRAMS: any[] = [
  {title:"CLARITY",   subtitle:"Anxiete cognitive - TCC",              icon:"*",color:"#2dd4bf",days:7, desc:"Restructuration des pensees automatiques, interruption de la rumination.",route:"PsychologySevenDay"},
  {title:"RESILIENCE",subtitle:"Trauma - Exposition progressive",       icon:"~",color:"#a78bfa",days:14,desc:"Traitement du trauma par exposition progressive et reconsolidation.",route:null},
  {title:"ANCHOR",    subtitle:"Detresse aigue - Gestion de crise",     icon:"#",color:"#f87171",days:5, desc:"Stabilisation rapide, gestion des crises et ancrage corps-esprit.",route:null},
  {title:"EQUANIMITY",subtitle:"Regulation emotionnelle - Mindfulness", icon:"o",color:"#60a5fa",days:10,desc:"Pratiques de pleine conscience et flexibilite emotionnelle.",route:null},
];

function selectProgram(scores: any, global: number) {
  if (scores.trauma>0.5) return PROGRAMS[1];
  if (global>=60)         return PROGRAMS[2];
  if (scores.clinical>(Object.values(scores) as number[]).reduce((a:number,b:number)=>Math.max(a,b),0)*0.8) return PROGRAMS[0];
  return PROGRAMS[3];
}

const UI_SECTIONS = [
  {ids:['clinical'],     label:'Humeur & Depression',icon:'happy-outline',    qIds:[1,2,3,4,5,6,7,8,9,10,11,12,13],count:13},
  {ids:['trauma'],       label:'Anxiete & Traumas',  icon:'flash-outline',    qIds:[14,15,16,17,18,19,20],count:7},
  {ids:['developmental'],label:'Developpement',       icon:'school-outline',   qIds:[21,22,23,24,25,26,27,28,29,30],count:10},
  {ids:['social'],       label:'Relations',           icon:'people-outline',   qIds:[31,32,33,34,35,36,37,38,39,40,41,42],count:12},
  {ids:['work'],         label:'Travail',             icon:'briefcase-outline',qIds:[43,44,45,46,47,48,49,50],count:8},
];

function ProgramCard({prog, mode, navigation}: any) {
  return (
    <View style={{backgroundColor: "#FFFFFF", borderColor:`${prog.color}44`,borderWidth:1,borderLeftWidth:3,borderLeftColor:prog.color,borderRadius:14,padding:18}}>
      <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
        <View style={{flex:1,paddingRight:10}}>
          <Text style={{fontSize:11,color:prog.color,letterSpacing:2,fontWeight:'700',marginBottom:2}}>{prog.icon} {prog.title}</Text>
          <Text style={{fontSize:12,color: "#3a3a3a"}}>{prog.subtitle}</Text>
        </View>
        <View style={{backgroundColor:`${prog.color}22`,borderColor:`${prog.color}44`,borderWidth:1,borderRadius:10,paddingVertical:6,paddingHorizontal:12,alignItems:"center",minWidth:48}}>
          <Text style={{fontSize:20,fontWeight:'800',color:prog.color,lineHeight:24}}>{prog.days}</Text>
          <Text style={{fontSize:10,color: "#3a3a3a"}}>jours</Text>
        </View>
      </View>
      <Text style={{fontSize:12,color: "#3a3a3a",lineHeight:18,marginBottom:12}}>{prog.desc}</Text>
      {mode !== 'clinical' && (
        <Pressable onPress={() => prog.route ? navigation.navigate(prog.route) : null} style={{padding:11,backgroundColor:prog.color,borderRadius:9,alignItems:"center"}}>
          <Text style={{color:"#F7F5F2",fontSize:13,fontWeight:'700'}}>Demarrer le programme</Text>
        </Pressable>
      )}
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════

export default function PsychologyAssessmentScreen() {
  const navigation = useNavigation<any>();
  const [step, setStep] = useState(0);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [responses, setResponses] = useState<any>({});
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const scrollRef = useRef<ScrollView>(null);
  const sectionTabsRef = useRef<ScrollView>(null);

  // We removed the useEffect that reset currentQIdx to 0 on step change
  // to allow navigating backwards to the end of a section.

  const handleAnswer = (qId: number, val: any) => setResponses((p: any) => ({...p, [qId]: val}));

  const isAnswered = (q: any) => {
    if (q.type === 'A') {
      const a = responses[q.id];
      if (a?.intensity === 0) return true;
      return a?.intensity !== undefined && a?.duration !== undefined;
    }
    if (q.type === 'C2') return responses[q.id]?.triggered !== undefined;
    return responses[q.id] !== undefined;
  };

  const isSectionComplete = (sec: any) => {
    const traumaTriggered = (responses[14]?.triggered ?? 0) === 1;
    return sec.qIds.every((id: number) => {
      const q = QUESTIONS.find(x => x.id === id);
      if (!q) return true;
      if (q.gatedBy === 14 && !traumaTriggered) return true;
      return isAnswered(q);
    });
  };

  const nextSection = () => {
    if (step < UI_SECTIONS.length) {
      setStep(step + 1);
      setCurrentQIdx(0);
      setTimeout(() => scrollRef.current?.scrollTo({y:0, animated:false}), 50);
    } else {
      setStep(UI_SECTIONS.length + 1);
      setTimeout(() => {
        const result = runV95(responses);
        const profile = computeProfile(result.global, result.scores);
        const routingObjects = result.routing.map((name: string) => ROUTING_MAP[name] || {specialty:name,role:"Consultation recommandee",priority:"Moyenne",color:"#8B5CF6",cat:"psychologie"});
        const orientation = orientToProgram(result);
        const finalAnalysis = {...result, riskPct: Math.round(result.risk*100), profile, routingObjects, orientation};
        
        // Save results to persistent storage
        AsyncStorage.setItem('vitalia_psychology_test_done', 'true');
        AsyncStorage.setItem('vitalia_psychology_test_results', JSON.stringify(finalAnalysis));
        
        setAnalysisResult(finalAnalysis);
        setStep(UI_SECTIONS.length + 2);
      }, 2500);
    }
  };

  // ── INTRO ─────────────────────────────────────────────────

  const renderIntro = () => (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.introCardBox}>
        {/* Header inside the card */}
        <View style={[styles.introHeader, {marginBottom:20}]}>
          <View style={styles.headerIconBox}>
            <LinearGradient colors={['#A78BFA','#34D399']} style={styles.gradientIcon}>
              <Ionicons name="heart" size={24} color="#fff" />
            </LinearGradient>
          </View>
          <View style={{flex:1}}>
            <Text style={styles.subtextDark}>VITALIA PSY V9.5</Text>
            <Text style={styles.titleDark}>Evaluation du bien-etre emotionnel</Text>
            <Text style={{color:'#666666',fontSize:12,marginTop:4}}>Algorithme psychologique multidimensionnel</Text>
          </View>
        </View>

        {/* Info Text */}
        <Text style={styles.introDesc}>
          Ce questionnaire evalue votre bien-etre emotionnel sur les{" "}
          <Text style={{fontWeight:'700',color:"#1a1a1a"}}>2 dernieres semaines</Text>. Il prend environ{" "}
          <Text style={{fontWeight:'700',color:"#1a1a1a"}}>5 a 8 minutes</Text>.{"\n\n"}
          A la fin, une analyse personnalisee vous oriente vers le bon professionnel.
        </Text>

        {/* Secure notice info */}
        <View style={styles.secureBox}>
          <Ionicons name="lock-closed" size={20} color="#FBBF24" />
          <Text style={styles.secureText}>Vos reponses sont confidentielles et ne sont utilisees que pour generer votre analyse.</Text>
        </View>

        {/* Start button inside the card */}
        <View style={[styles.startBtnWrap, {marginTop:20}]}>
          <Pressable onPress={() => setStep(1)}>
            <LinearGradient colors={['#8B5CF6','#7C3AED']} style={styles.startBtn}>
              <Text style={styles.startBtnText}>Demarrer l evaluation</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      {/* 3 Program Preview Cards (Outside the main frame) */}
      <View style={[styles.promoRow, {marginTop:20}]}>
        {[7, 14, 30].map(days => (
          <View key={days} style={styles.promoCard}>
            <Ionicons name="calendar-outline" size={20} color="#8B5CF6" style={{marginBottom:6}}/>
            <Text style={styles.promoDays}>{days}</Text>
            <Text style={styles.promoLbl}>jours</Text>
            <View style={styles.promoTag}><Text style={styles.promoTagText}>Pro</Text></View>
          </View>
        ))}
      </View>


    </ScrollView>
  );

  const renderQuestionnaire = () => {
    const sec = UI_SECTIONS[step - 1];
    const traumaTriggered = (responses[14]?.triggered ?? 0) === 1;

    // Build the list of visible questions (skip gated ones if trauma not triggered)
    const allQs = QUESTIONS.filter(q => sec.qIds.includes(q.id));
    const visibleQs = allQs.filter(q => !(q.gatedBy === 14 && !traumaTriggered));
    const safeIdx = Math.min(currentQIdx, visibleQs.length - 1);
    const q = visibleQs[safeIdx];
    const isLast = safeIdx === visibleQs.length - 1;
    const ans = responses[q?.id];
    const qAnswered = q ? isAnswered(q) : false;

    // Global progress across ALL questions
    const totalAnswered = Object.keys(responses).length;
    const progress = Math.min(1, totalAnswered / 50);
    // Position in overall 50: sum of all previously answered qs + current idx in section
    const globalQNum = totalAnswered + 1;


    const INTENSITY_LABELS = ['Jamais', 'Parfois', 'Souvent'];
    const DURATION_LABELS  = ['< 1 semaine', '1 a 4 semaines', 'Plus d 1 mois'];
    const B_LABELS         = ['Pas du tout', 'Un peu', 'Beaucoup'];

    const goNext = () => {
      if (!isLast) {
        setCurrentQIdx(safeIdx + 1);
        setTimeout(() => scrollRef.current?.scrollTo({y:0, animated:true}), 50);
      } else {
        nextSection();
      }
    };

    if (!q) return null;

    const handleBack = () => {
      if (safeIdx > 0) {
        setCurrentQIdx(safeIdx - 1);
        setTimeout(() => scrollRef.current?.scrollTo({y:0, animated:true}), 50);
      } else if (step > 1) {
        const prevSec = UI_SECTIONS[step - 2];
        const prevAllQs = QUESTIONS.filter(q => prevSec.qIds.includes(q.id));
        const prevVisibleQs = prevAllQs.filter(q => !(q.gatedBy === 14 && !traumaTriggered));
        
        setStep(step - 1);
        setCurrentQIdx(prevVisibleQs.length - 1);
        setTimeout(() => scrollRef.current?.scrollTo({y:0, animated:false}), 50);
      } else {
        setStep(0);
      }
    };

    return (
      <View style={{flex:1}}>
        {/* Header */}
        <View style={styles.qHeader}>
          <View style={styles.qHeaderTop}>
            <Pressable onPress={handleBack} style={{padding:5, marginRight:10}}>
              <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
            </Pressable>
            <Text style={styles.qHeaderProgress}>Question {globalQNum} / 50</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, {width:`${progress * 100}%`}]} />
          </View>
          {/* Section title + section counter below the bar */}
          <View style={{flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginTop:12}}>
            <View style={{flexDirection:'row', alignItems:'center'}}>
              <Ionicons name={sec.icon as any} size={16} color="#8B5CF6" style={{marginRight:8}}/>
              <Text style={{color:'#8B5CF6', fontSize:14, fontWeight:'700', letterSpacing:0.5}}>{sec.label}</Text>
            </View>
            <Text style={{color:'#64748B', fontSize:13, fontWeight:'600'}}>{safeIdx + 1} / {visibleQs.length}</Text>
          </View>
        </View>


        {/* Single question */}
        <ScrollView ref={scrollRef} contentContainerStyle={{padding:24, paddingBottom:140}}>
          {/* Question number badge */}
          <View style={{flexDirection:'row', alignItems:'center', marginBottom:20}}>
            <View style={{backgroundColor:'#6366F122', borderColor:'#6366F155', borderWidth:1, borderRadius:20, paddingVertical:4, paddingHorizontal:12}}>
              <Text style={{color:'#A5B4FC', fontSize:12, fontWeight:'700'}}>Q{safeIdx + 1}</Text>
            </View>
            <View style={{flex:1, height:1, backgroundColor:'#EDE9E3', marginLeft:12}}/>
          </View>

          <Text style={[styles.questionLabel, {fontSize:18, lineHeight:28, marginBottom:28}]}>{q.text}</Text>

          {/* Type C2 — Oui/Non */}
          {q.type === 'C2' && (
            <View style={{gap:12}}>
              {[{label:'Non', v:0}, {label:'Oui', v:1}].map(o => (
                <Pressable key={o.v} onPress={() => handleAnswer(q.id, {triggered:o.v})}
                  style={[styles.optionCardFull, ans?.triggered===o.v && styles.optionCardFullSelected]}>
                  <Text style={[styles.optValFull, ans?.triggered===o.v && {color:"#1a1a1a"}]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Type C1 — Oui/Non */}
          {q.type === 'C1' && (
            <View style={{gap:12}}>
              {[{label:'Non', v:0}, {label:'Oui', v:1}].map(o => (
                <Pressable key={o.v} onPress={() => handleAnswer(q.id, o.v)}
                  style={[styles.optionCardFull, ans===o.v && styles.optionCardFullSelected]}>
                  <Text style={[styles.optValFull, ans===o.v && {color:"#1a1a1a"}]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Type B — 0/1/2 */}
          {q.type === 'B' && (
            <View style={{gap:12}}>
              {[0,1,2].map(v => (
                <Pressable key={v} onPress={() => handleAnswer(q.id, v)}
                  style={[styles.optionCardFull, ans===v && styles.optionCardFullSelected]}>
                  <Text style={[styles.optValFull, ans===v && {color:"#1a1a1a"}]}>{B_LABELS[v]}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Type A — frequence + duree */}
          {q.type === 'A' && (
            <View>
              <Text style={styles.subRowLabel}>A QUELLE FREQUENCE ?</Text>
              <View style={{gap:10, marginBottom:24}}>
                {[{label:'Jamais', v:0}, {label:'Parfois', v:1}, {label:'Souvent', v:2}].map(o => (
                  <Pressable key={o.v} onPress={() => handleAnswer(q.id, {...(ans||{duration:undefined}), intensity:o.v})}
                    style={[styles.optionCardFull, ans?.intensity===o.v && styles.optionCardFullSelected]}>
                    <Text style={[styles.optValFull, ans?.intensity===o.v && {color:"#1a1a1a"}]}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Show duration row only if intensity is selected and NOT "Jamais" (0) */}
              {ans?.intensity !== undefined && ans.intensity !== 0 && (
                <>
                  <Text style={styles.subRowLabel}>DEPUIS COMBIEN DE TEMPS ?</Text>
                  <View style={{gap:10}}>
                    {DURATION_LABELS.map((label, v) => (
                      <Pressable key={v} onPress={() => handleAnswer(q.id, {...(ans||{intensity:0}), duration:v})}
                        style={[styles.optionCardFull, ans?.duration===v && styles.optionCardFullDur]}>
                        <Text style={[styles.optValFull, ans?.duration===v && {color:"#1a1a1a"}]}>{label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}
            </View>
          )}

          {/* Suivant button — appears after answering */}
          {qAnswered && (
            <Pressable onPress={goNext} style={{marginTop:32}}>
              <LinearGradient colors={['#8B5CF6','#7C3AED']} style={{padding:18, borderRadius:100, alignItems:'center'}}>
                <Text style={{color:"#1a1a1a", fontSize:16, fontWeight:'700'}}>
                  {isLast ? (step === UI_SECTIONS.length ? 'Analyser mes reponses' : 'Section suivante') : 'Suivant'}
                </Text>
              </LinearGradient>
            </Pressable>
          )}
        </ScrollView>


      </View>
    );
  };

  // ── ANALYSIS ──────────────────────────────────────────────

  const renderAnalysis = () => (
    <View style={{flex:1,alignItems:'center',justifyContent:'center'}}>
      <ActivityIndicator size="large" color="#6366F1" />
      <Text style={{color:'#64748B',marginTop:20,fontSize:15}}>Analyse en cours...</Text>
    </View>
  );

  // ── RESULT ────────────────────────────────────────────────

  const renderResult = () => {
    const R = analysisResult;
    if (!R) return null;
    const gaugeColor = R.global>=60 ? '#ef4444' : R.global>=40 ? '#f97316' : '#22c55e';

    return (
      <ScrollView contentContainerStyle={{padding:20,paddingBottom:60}}>
        {/* Score principal */}
        <View style={{backgroundColor: "#FFFFFF", borderColor:"#2a2f4a",borderWidth:1,borderRadius:20,padding:20,marginBottom:14}}>
          <View style={{flexDirection:'row',alignItems:'flex-start'}}>
            <View style={{alignItems:'center',width:90,marginRight:20}}>
              <View style={[styles.gaugeArc,{borderColor:gaugeColor}]}>
                <View style={styles.gaugeInner}>
                  <Text style={[styles.gaugeScore,{color:gaugeColor}]}>{R.global}</Text>
                  <Text style={styles.gaugeMax}>/100</Text>
                </View>
              </View>
              <Text style={styles.gaugeLbl}>Distresse</Text>
            </View>
            <View style={{flex:1}}>
              <View style={[styles.badge,{borderColor:gaugeColor}]}>
                <Ionicons name="warning-outline" size={14} color={gaugeColor} />
                <Text style={[styles.badgeTxt,{color:gaugeColor}]}>{R.profile.label}</Text>
              </View>
              <View style={styles.classRow}>
                <Text style={styles.classTitle}>Classe</Text>
                <View style={styles.classLtrBox}><Text style={styles.classLtrTxt}>{R.profile.classe}</Text></View>
                <View style={styles.classDash}/>
                <Text style={styles.classLblTxt}>{R.profile.label}</Text>
              </View>
            </View>
          </View>
          <View style={{flexDirection:'row',justifyContent:'space-around',marginTop:20,paddingTop:16,borderTopWidth:1,borderTopColor:'#2a2f4a'}}>
            <View style={{alignItems:'center'}}>
              <Text style={{fontSize:11,color: "#3a3a3a",marginBottom:2}}>Classe</Text>
              <Text style={{fontSize:18,fontWeight:'700',color:'#1a1a1a'}}>{R.profile.classe}</Text>
            </View>
            <View style={{width:1,backgroundColor:"#2a2f4a"}}/>
            <View style={{alignItems:'center'}}>
              <Text style={{fontSize:11,color: "#3a3a3a",marginBottom:2}}>Dominante</Text>
              <Text style={{fontSize:14,fontWeight:'600',color:'#1a1a1a'}}>{R.profile.dominant}</Text>
            </View>
            <View style={{width:1,backgroundColor:"#2a2f4a"}}/>
            <View style={{alignItems:'center'}}>
              <Text style={{fontSize:11,color: "#3a3a3a",marginBottom:2}}>Zone</Text>
              <Text style={{fontSize:13,fontWeight:'600',color:R.profile.zoneColor}}>{R.profile.zoneLabel}</Text>
            </View>
          </View>
        </View>



        {/* Risque clinique */}
        <View style={{backgroundColor: "#FFFFFF", borderColor:R.riskPct>60?"#ef444455":"#2a2f4a",borderWidth:1,borderLeftWidth:3,borderLeftColor:R.riskPct>60?"#ef4444":"#3d4260",borderRadius:16,padding:18,marginBottom:14}}>
          <Text style={{fontSize:10,color:R.riskPct>60?"#ef4444":"#7a7f9a",letterSpacing:2,marginBottom:6}}>RISQUE CLINIQUE</Text>
          <View style={{flexDirection:"row",alignItems:"baseline",gap:4}}>
            <Text style={{fontSize:34,fontWeight:'800',color:'#1a1a1a'}}>{R.riskPct}</Text>
            <Text style={{fontSize:13,color: "#3a3a3a"}}>/100</Text>
          </View>
          <Text style={{fontSize:11,color: "#3a3a3a",marginTop:4}}>Q1, Q2, Q8 (humeur) - Q15, Q20 (trauma)</Text>
        </View>

        {/* Orientation */}
        <View style={{backgroundColor: "#FFFFFF", borderColor:"#2a2f4a",borderWidth:1,borderRadius:16,padding:18,marginBottom:14}}>
          <Text style={{fontSize:10,color: "#3a3a3a",letterSpacing:2,marginBottom:12}}>ORIENTATION RECOMMANDEE</Text>
          {R.routingObjects.map((r: any, i: number) => (
            <View key={i} style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",backgroundColor: "#F7F5F2",borderColor:`${r.color}33`,borderWidth:1,borderRadius:10,padding:14,marginBottom:8}}>
              <View style={{flex:1,paddingRight:10}}>
                <Text style={{fontSize:13,fontWeight:'600',marginBottom:2,color:'#1a1a1a'}}>{r.specialty}</Text>
                <Text style={{fontSize:11,color: "#3a3a3a"}}>{r.role}</Text>
              </View>
              <View style={{backgroundColor:`${r.color}22`,paddingVertical:4,paddingHorizontal:10,borderRadius:20}}>
                <Text style={{fontSize:11,fontWeight:'600',color:r.color}}>{r.priority}</Text>
              </View>
            </View>
          ))}
          {R.routingObjects[0]?.cat && R.routingObjects[0].priority!=='Faible' && (
            <Pressable onPress={() => navigation.navigate('ConsultationCategorie',{category:R.routingObjects[0].cat})} style={{marginTop:10,backgroundColor:'#388bfd',padding:12,borderRadius:10,alignItems:'center'}}>
              <Text style={{color:"#1a1a1a",fontSize:14,fontWeight:'600'}}>Prendre rendez-vous</Text>
            </Pressable>
          )}
        </View>

        {/* Programme */}
        <View style={{marginBottom:14}}>
          <Text style={{fontSize:10,color: "#3a3a3a",letterSpacing:2,marginBottom:10}}>
            PROGRAMME RECOMMANDE
          </Text>
          <RecommendedProgramCard orientation={R.orientation} navigation={navigation} />
        </View>

        <Pressable style={{padding:15,alignItems:'center',marginTop:10}} onPress={()=>{setStep(0);setResponses({});}}>
          <Text style={{color:'#64748B',fontSize:16}}>Recommencer le test</Text>
        </Pressable>
        <Text style={{marginTop:16,fontSize:11,color:"#3d4260",textAlign:"center",lineHeight:18}}>
          Score hybride V9.5 - Risque = Q1,Q2,Q8,Q15,Q20 - Formule temporelle
        </Text>
      </ScrollView>
    );
  };

  // ── RENDER ────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.topBarTitle}>Vitalia Psy V9.5</Text>
        <View style={{width:24}}/>
      </View>
      {step===0 && renderIntro()}
      {step>=1 && step<=UI_SECTIONS.length && renderQuestionnaire()}
      {step===UI_SECTIONS.length+1 && renderAnalysis()}
      {step===UI_SECTIONS.length+2 && renderResult()}
    </SafeAreaView>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES — V7 INTERFACE
// ═══════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  safeArea:{flex:1,backgroundColor:'#F7F5F2',paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0},
  container:{flex:1,backgroundColor:'#F7F5F2'},
  topBar:{flexDirection:'row',alignItems:'center',padding:16,backgroundColor:'#F7F5F2'},
  closeBtn:{padding:4},
  topBarTitle:{flex:1,textAlign:'center',color:"#1a1a1a",fontSize:16,fontWeight:'600'},
  scrollContent:{padding:20},
  introHeader:{flexDirection:'row',alignItems:'center',marginBottom:25},
  headerIconBox:{width:44,height:44,borderRadius:12,overflow:'hidden',marginRight:15},
  gradientIcon:{flex:1,justifyContent:'center',alignItems:'center'},
  subtextDark:{color:'#64748B',fontSize:12,fontWeight:'700',letterSpacing:1,marginBottom:4},
  titleDark:{color:"#1a1a1a",fontSize:22,fontWeight:'700',lineHeight:28},
  introCardBox:{backgroundColor:'#EDE9E3',padding:20,borderRadius:20,marginBottom:25},
  introDesc:{color:'#666666',fontSize:15,lineHeight:24,marginBottom:20},
  secureBox:{flexDirection:'row',backgroundColor:'#EDE9E3',padding:15,borderRadius:12,alignItems:'flex-start'},
  secureText:{flex:1,color:'#666666',fontSize:13,lineHeight:20,marginLeft:10},
  sectionsList:{gap:10,marginBottom:25},
  sectionItemBox:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#FFFFFF',padding:18,borderRadius:16},
  sectionItemLeft:{flexDirection:'row',alignItems:'center'},
  sectionItemTitle:{color:'#EDE9E3',fontSize:15,fontWeight:'600'},
  sectionItemCount:{color:'#64748B',fontSize:13},
  startBtnWrap:{marginVertical:10},
  startBtn:{padding:18,borderRadius:100,alignItems:'center'},
  startBtnText:{color:"#1a1a1a",fontSize:16,fontWeight:'700'},
  qHeader:{backgroundColor:'#F7F5F2',paddingHorizontal:20,paddingTop:10,paddingBottom:15,borderBottomWidth:1,borderBottomColor:'#EDE9E3'},
  qHeaderTop:{flexDirection:'row',justifyContent:'space-between',marginBottom:12},
  qHeaderTitle:{color:'#666666',fontSize:14,fontWeight:'600'},
  qHeaderProgress:{color:'#666666',fontSize:14,fontWeight:'600'},
  progressBarBg:{height:4,backgroundColor:'#EDE9E3',borderRadius:2,overflow:'hidden'},
  progressBarFill:{height:'100%',backgroundColor:'#6366F1'},
  sectionScroller:{flexDirection:'row'},
  scrollSecItem:{flexDirection:'row',alignItems:'center',paddingVertical:8,paddingHorizontal:16,borderRadius:20,backgroundColor:'#EDE9E3',marginRight:10,borderWidth:1,borderColor:'transparent'},
  scrollSecItemActive:{backgroundColor:'rgba(139,92,246,0.1)',borderColor:'#8B5CF6'},
  scrollSecText:{color:'#64748B',fontSize:13,fontWeight:'500'},
  sectionBanner:{flexDirection:'row',alignItems:'center',backgroundColor:'#EDE9E3',padding:20,borderRadius:16,marginBottom:25},
  sectionBannerTitle:{color:"#1a1a1a",fontSize:18,fontWeight:'700'},
  questionsContainer:{gap:30},
  questionBlock:{marginBottom:20},
  questionLabel:{color:'#1a1a1a',fontSize:16,fontWeight:'600',lineHeight:24,marginBottom:12},
  subRowLabel:{color:'#475569',fontSize:10,fontWeight:'800',letterSpacing:1.5,marginBottom:8},
  optionsGrid:{flexDirection:'row',gap:8},
  optionCard:{flex:1,backgroundColor:'#FFFFFF',borderColor:'#EDE9E3',borderWidth:2,borderRadius:16,paddingVertical:15,paddingHorizontal:5,alignItems:'center'},
  optionCardSelected:{backgroundColor:'rgba(139,92,246,0.1)',borderColor:'#8B5CF6'},
  optionCardSelectedDur:{backgroundColor:'rgba(99,102,241,0.1)',borderColor:'#6366F1'},
  optionCardFull:{backgroundColor:'#FFFFFF',borderColor:'#EDE9E3',borderWidth:2,borderRadius:16,paddingVertical:18,paddingHorizontal:20},
  optionCardFullSelected:{backgroundColor:'rgba(139,92,246,0.15)',borderColor:'#8B5CF6'},
  optionCardFullDur:{backgroundColor:'rgba(99,102,241,0.15)',borderColor:'#6366F1'},
  optValFull:{color:'#666666',fontSize:16,fontWeight:'600'},
  optVal:{color:'#64748B',fontSize:20,fontWeight:'800',marginBottom:6},
  optLabel:{color:'#666666',fontSize:10,textAlign:'center',lineHeight:14},
  footerControls:{flexDirection:'row',padding:20,backgroundColor:'#F7F5F2',borderTopWidth:1,borderTopColor:'#EDE9E3',gap:15},
  footerBtnBack:{flex:1,backgroundColor:'#FFFFFF',padding:18,borderRadius:100,alignItems:'center'},
  footerBtnBackText:{color:'#64748B',fontSize:16,fontWeight:'600'},
  footerBtnNext:{flex:2,backgroundColor:'#EDE9E3',padding:18,borderRadius:100,alignItems:'center'},
  footerBtnNextText:{color:'#64748B',fontSize:16,fontWeight:'700'},
  gaugeArc:{width:90,height:45,borderTopLeftRadius:45,borderTopRightRadius:45,borderWidth:8,borderBottomWidth:0,alignItems:'center',justifyContent:'center'},
  gaugeInner:{position:'absolute',top:8,alignItems:'center'},
  gaugeScore:{fontSize:20,fontWeight:'800'},
  gaugeMax:{fontSize:10,color:'#64748B'},
  gaugeLbl:{fontSize:10,color:'#64748B',marginTop:6},
  promoRow:{flexDirection:'row', gap:10, marginBottom:25},
  promoCard:{flex:1, backgroundColor:'#EDE9E3', borderColor:'#EDE9E3', borderWidth:1, borderRadius:16, padding:12, alignItems:'center'},
  promoDays:{color:"#1a1a1a", fontSize:18, fontWeight:'800'},
  promoLbl:{color:'#64748B', fontSize:10, fontWeight:'600'},
  promoTag:{marginTop:6, backgroundColor:'#8B5CF622', paddingHorizontal:6, paddingVertical:2, borderRadius:4},
  promoTagText:{color:'#8B5CF6', fontSize:8, fontWeight:'700', textTransform:'uppercase'},
  badge:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',paddingVertical:6,paddingHorizontal:12,borderRadius:100,borderWidth:1,marginBottom:15,backgroundColor:'#F7F5F2'},
  badgeTxt:{fontSize:13,fontWeight:'700',marginLeft:6},
  classRow:{flexDirection:'row',alignItems:'center'},
  classTitle:{color:'#64748B',fontSize:11,marginRight:10},
  classLtrBox:{width:32,height:32,borderRadius:8,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',marginRight:10},
  classLtrTxt:{color:'#8B5CF6',fontSize:16,fontWeight:'800'},
  classDash:{width:10,height:2,backgroundColor:'#64748B',marginBottom:4,marginRight:8},
  classLblTxt:{color:'#666666',fontSize:12},
});