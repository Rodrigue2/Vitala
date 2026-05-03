export const BANK: Record<string, Array<{ id: string; label: string; xp: number; diff: number; tags: string[]; emoji: string }>> = {
    stress_sommeil: [
        { id:'STR-01', label:"3 min de respiration guidée dans l'app",      xp:3, diff:1, tags:["stress_eleve","fatigue_chronique"], emoji:'🫁' },
        { id:'STR-02', label:"Couche-toi avant 22h30 ce soir",              xp:4, diff:2, tags:["sommeil_court","mauvais_sommeil"],   emoji:'🌙' },
        { id:'STR-03', label:"Pose ton téléphone 30 min avant de dormir",   xp:3, diff:2, tags:["mauvais_sommeil"],                   emoji:'📵' },
        { id:'STR-04', label:"5 min de pause silencieuse dans la journée",  xp:2, diff:1, tags:["stress_eleve","anxiete"],            emoji:'🤫' },
        { id:'STR-05', label:"Écris 3 choses positives de ta journée",      xp:2, diff:1, tags:["anxiete","fatigue_chronique"],       emoji:'📝' },
        { id:'STR-06', label:"Évite la caféine après 15h aujourd'hui",      xp:3, diff:2, tags:["sommeil_court","stress_eleve"],      emoji:'☕' },
        { id:'STR-07', label:"5 min de méditation guidée avec Dr. Esdras",  xp:3, diff:1, tags:["stress_eleve","fatigue_chronique"],  emoji:'🧠' },
    ],
    metabolique: [
        { id:'ALI-01', label:"Remplace le riz blanc par de l'attiéké",      xp:3, diff:1, tags:["IMC_eleve","diabete_actif"],         emoji:'🍚' },
        { id:'ALI-02', label:"Évite les boissons sucrées aujourd'hui",       xp:2, diff:1, tags:["IMC_eleve","diabete_actif"],         emoji:'🥤' },
        { id:'ALI-03', label:"Mange un avocat au déjeuner ou au dîner",     xp:3, diff:1, tags:["IMC_eleve","diabete_familial"],      emoji:'🥑' },
        { id:'ALI-07', label:"Commence ton repas par les légumes d'abord",  xp:3, diff:1, tags:["fruits_insuffisants","diabete_actif"],emoji:'🥦' },
        { id:'ALI-08', label:"Bois 2 verres d'eau avant chaque repas",      xp:2, diff:1, tags:["IMC_eleve"],                         emoji:'💧' },
        { id:'SUR-02', label:"Note ta glycémie après le repas principal",    xp:3, diff:1, tags:["diabete_actif","diabete_familial"],  emoji:'📊' },
        { id:'SUR-03', label:"Pèse-toi le matin à jeun et enregistre",      xp:2, diff:1, tags:["IMC_eleve"],                         emoji:'⚖️' },
    ],
    activite: [
        { id:'ACT-01', label:"10 min de marche rapide après le déjeuner",   xp:4, diff:1, tags:["activite_insuffisante","sedentarite"],emoji:'🚶' },
        { id:'ACT-02', label:"Monte les escaliers au lieu de l'ascenseur",  xp:2, diff:1, tags:["sedentarite"],                        emoji:'🪜' },
        { id:'ACT-03', label:"15 min de marche ou vélo en soirée",          xp:4, diff:1, tags:["activite_insuffisante"],              emoji:'🚴' },
        { id:'ACT-04', label:"30 min d'activité modérée (marche, vélo)",    xp:6, diff:2, tags:["activite_insuffisante"],              emoji:'🏊' },
        { id:'ACT-05', label:"3 séries de 10 squats ou pompes à la maison", xp:5, diff:2, tags:["activite_insuffisante"],              emoji:'💪' },
        { id:'ACT-06', label:"Étire-toi 10 min matin ou soir",              xp:3, diff:1, tags:["sedentarite"],                        emoji:'🧘' },
        { id:'ACT-07', label:"Évite de rester assis plus de 2h d'affilée", xp:3, diff:1, tags:["sedentarite"],                        emoji:'⏱️' },
        { id:'ACT-08', label:"Atteins 5000 pas minimum aujourd'hui",         xp:5, diff:2, tags:["activite_insuffisante"],              emoji:'👟' },
    ],
    alimentation: [
        { id:'ALI-04', label:"Limite le sel dans ton repas ce soir",         xp:4, diff:2, tags:["sel_eleve","HTA_familiale"],          emoji:'🧂' },
        { id:'ALI-05', label:"Mange du poisson grillé au lieu de viande",    xp:4, diff:2, tags:["IMC_eleve"],                          emoji:'🐟' },
        { id:'ALI-06', label:"Prépare ton repas à la maison ce soir",        xp:3, diff:2, tags:["IMC_eleve","fruits_insuffisants"],     emoji:'🍳' },
        { id:'ALI-09', label:"Évite les fritures aujourd'hui",                xp:4, diff:2, tags:["IMC_eleve","sel_eleve"],               emoji:'🍌' },
        { id:'ALI-10', label:"Foutou avec soupe légère, sans excès d'huile", xp:3, diff:2, tags:["HTA_familiale"],                       emoji:'🍲' },
        { id:'ALI-2b', label:"3 portions de fruits ou légumes dans la journée",xp:3, diff:1, tags:["fruits_insuffisants"],              emoji:'🥗' },
        { id:'ALI-3b', label:"Bois 1.5L d'eau minimum aujourd'hui",           xp:2, diff:1, tags:[],                                    emoji:'💧' },
    ],
    cardio: [
        { id:'SUR-01', label:"Prends et enregistre ta tension artérielle",   xp:3, diff:1, tags:["HTA_familiale","cardio_familial"],    emoji:'📋' },
        { id:'ACT-3b', label:"20 min de marche à rythme soutenu",            xp:5, diff:2, tags:["IMC_eleve","cardio_familial"],        emoji:'🏃' },
        { id:'STR-1b', label:"Séance de cohérence cardiaque (5 min)",        xp:3, diff:1, tags:["tabac","stress_eleve"],               emoji:'❤️' },
        { id:'ALI-4b', label:"Évite sel et graisses saturées ce soir",       xp:4, diff:2, tags:["HTA_familiale","IMC_eleve"],          emoji:'🥗' },
        { id:'SUR-05', label:"Note ton niveau d'énergie de 1 à 10",          xp:1, diff:1, tags:[],                                    emoji:'⚡' },
        { id:'ACT-6b', label:"10 min d'étirements cardio-doux le matin",    xp:3, diff:1, tags:["tabac","sommeil_court"],              emoji:'🤸' },
        { id:'SUR-04', label:"Mesure ton tour de taille et enregistre",      xp:2, diff:1, tags:["IMC_eleve"],                          emoji:'📏' },
    ],
};

export const META: Record<string, { label:string; emoji:string; color:string; bg:string; poids:string }> = {
    stress_sommeil: { label:'Stress & Sommeil', emoji:'🫁', color:'#7c3aed', bg:'#ede9fe', poids:'15% (S3)' },
    metabolique:    { label:'Métabolisme',      emoji:'🧬', color:'#d97706', bg:'#fef3c7', poids:'dérivé S1' },
    activite:       { label:'Activité',         emoji:'🚶', color:'#1d4ed8', bg:'#eff6ff', poids:'S1 40%' },
    alimentation:   { label:'Alimentation',     emoji:'🥗', color:'#16a34a', bg:'#dcfce7', poids:'S1 30%' },
    cardio:         { label:'Cardio',           emoji:'❤️', color:'#dc2626', bg:'#fee2e2', poids:'30% (S2)' },
};

export function generateMissionMatrix(R: any, p: ProfileV2) {
    const pillarScores: Record<string,number> = {
        cardio:         Math.round(R.blocs.B.score * 100),
        metabolique:    Math.round(R.blocs.C.score * 100),
        stress_sommeil: Math.round(R.blocs.D.score * 100),
        activite:       Math.round(R.blocs.A.detail.act * 100),
        alimentation:   Math.round(R.blocs.A.detail.ali * 100),
    };
    
    const signaux: Record<string, string[]> = {
        cardio:         [...(p.tabac!=='jamais'?['tabac']:[]),...(R.imc>=25?['IMC_eleve']:[]),...(p.antecedents.includes('hypertension')?['HTA_familiale']:[]),...(p.antecedents.includes('cardiaque')?['cardio_familial']:[])],
        metabolique:    [...(R.imc>=25?['IMC_eleve']:[]),...(p.fruits==='rarement'||p.fruits==='1-2x'?['fruits_insuffisants']:[]),...(p.maladie_perso.includes('diabete')?['diabete_actif']:[]),...(p.antecedents.includes('diabete')?['diabete_familial']:[])],
        stress_sommeil: [...(p.sommeil_duree==='<5h'||p.sommeil_duree==='5-6h'?['sommeil_court']:[]),...(p.sommeil_qualite==='mauvaise'?['mauvais_sommeil']:[]),...(p.symptomes.includes('fatigue')?['fatigue_chronique']:[]),...(p.symptomes.includes('anxiete')?['anxiete']:[]),...(p.stress==='eleve'||p.stress==='tres_eleve'?['stress_eleve']:[])],
        activite:       [...(p.activite_jours<=2?['activite_insuffisante']:[]),...(p.temps_assis==='>8h'||p.temps_assis==='6-8h'?['sedentarite']:[])],
        alimentation:   [...(p.fruits==='rarement'||p.fruits==='1-2x'?['fruits_insuffisants']:[]),...(p.sel==='eleve'?['sel_eleve']:[]),...(p.sucre==='souvent'?['sucre_eleve']:[])],
    };

    const sorted_pillars = Object.entries(pillarScores).sort((a,b)=>a[1]-b[1]).map(([k])=>k);
    const PATTERNS = [[0,1,2],[1,2,3],[2,3,4],[3,4,0],[4,0,1],[0,2,4],[1,3,0]];
    const cap  = R.score >= 75 ? 3 : R.score >= 55 ? 2 : 1;

    const recentByPilier: Record<string, Set<string>> = {};
    Object.keys(BANK).forEach(k => { recentByPilier[k] = new Set(); });
    
    const pickM = (pilier: string): any => {
        const pool = BANK[pilier] || [];
        const sigs = signaux[pilier] || [];
        let cands = pool.filter(m => m.diff <= cap && !recentByPilier[pilier]?.has(m.id) && (m.tags.length === 0 || m.tags.some(t => sigs.includes(t))));
        if (!cands.length) cands = pool.filter(m => m.diff <= cap && !recentByPilier[pilier]?.has(m.id));
        if (!cands.length) cands = pool.filter(m => m.diff <= cap);
        if (!cands.length) cands = pool;
        return cands[recentByPilier[pilier]?.size % cands.length] || cands[0];
    };

    const week = PATTERNS.map(([i1,i2,i3]) => {
        const p1=sorted_pillars[i1]||sorted_pillars[0], p2=sorted_pillars[i2]||sorted_pillars[1], p3=sorted_pillars[i3]||sorted_pillars[2];
        const m1=pickM(p1), m2=pickM(p2), m3=pickM(p3);
        if (m1) recentByPilier[p1]=new Set([...recentByPilier[p1],m1.id].slice(-2));
        if (m2) recentByPilier[p2]=new Set([...recentByPilier[p2],m2.id].slice(-2));
        if (m3) recentByPilier[p3]=new Set([...recentByPilier[p3],m3.id].slice(-2));
        return { 
            slot1:{pilier:p1,mission:m1,score:pillarScores[p1]}, 
            slot2:{pilier:p2,mission:m2,score:pillarScores[p2]}, 
            slot3:{pilier:p3,mission:m3,score:pillarScores[p3]} 
        };
    });

    return { week, pillarScores, signaux };
}
