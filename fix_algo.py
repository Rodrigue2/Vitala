import sys

with open('src/components/HealthScoreModal.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_content = """        const p: ProfileV2 = {
            age: ageVal,
            poids: wt,
            taille: ht,
            sexe: (answers?.biometry?.gender === 'female') ? 'femme' : 'homme',
            maladie_perso,
            antecedents,
            activite_jours,
            activite_type,
            temps_assis,
            fruits,
            sucre,
            sel,
            tabac,
            alcool,
            sommeil_duree,
            sommeil_qualite,
            stress,
            symptomes,
            consultation,
            examens,
            essoufflement,
            morphologie,
            recuperation
        };
        const R = computeScore(p);

        const score_final = R.score;
        const score_brut = R.score_brut;
        const malus = R.malus;
        const malus_detail = R.malus_detail;
        const nColor = R.statut_color;
        const nLabel = R.statut;

        const age_coeur = R.age_coeur;
        const delta = R.age_delta;

        // ══ Scores piliers pour missions ══
        const pillarScores: Record<string,number> = {
            cardio:         Math.round(R.blocs.B.score * 100),
            metabolique:    Math.round(R.blocs.C.score * 100),
            stress_sommeil: Math.round(R.blocs.D.score * 100),
            activite:       Math.round(R.blocs.A.detail.act * 100),
            alimentation:   Math.round(R.blocs.A.detail.ali * 100),
        };
        const signaux: Record<string, string[]> = {
            cardio:         [...(tabac!=='jamais'?['tabac']:[]),...(R.imc>=25?['IMC_eleve']:[]),...(antecedents.includes('hypertension')?['HTA_familiale']:[]),...(antecedents.includes('cardiaque')?['cardio_familial']:[])],
            metabolique:    [...(R.imc>=25?['IMC_eleve']:[]),...(fruits==='rarement'||fruits==='1-2x'?['fruits_insuffisants']:[]),...(maladie_perso.includes('diabete')?['diabete_actif']:[]),...(antecedents.includes('diabete')?['diabete_familial']:[])],
            stress_sommeil: [...(sommeil_duree==='<5h'||sommeil_duree==='5-6h'?['sommeil_court']:[]),...(sommeil_qualite==='mauvaise'?['mauvais_sommeil']:[]),...(symptomes.includes('fatigue')?['fatigue_chronique']:[]),...(symptomes.includes('anxiete')?['anxiete']:[]),...(stress==='eleve'||stress==='tres_eleve'?['stress_eleve']:[])],
            activite:       [...(activite_jours<=2?['activite_insuffisante']:[]),...(temps_assis==='>8h'||temps_assis==='6-8h'?['sedentarite']:[])],
            alimentation:   [...(fruits==='rarement'||fruits==='1-2x'?['fruits_insuffisants']:[]),...(sel==='eleve'?['sel_eleve']:[]),...(sucre==='souvent'?['sucre_eleve']:[])],
        };

        const BANK: Record<string, Array<{ id: string; label: string; xp: number; diff: number; tags: string[]; emoji: string }>> = {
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

        const META: Record<string, { label:string; emoji:string; color:string; bg:string; poids:string }> = {
            stress_sommeil: { label:'Stress & Sommeil', emoji:'🫁', color:'#7c3aed', bg:'#ede9fe', poids:'15% (S3)' },
            metabolique:    { label:'Métabolisme',      emoji:'🧬', color:'#d97706', bg:'#fef3c7', poids:'dérivé S1' },
            activite:       { label:'Activité',         emoji:'🚶', color:'#1d4ed8', bg:'#eff6ff', poids:'S1 40%' },
            alimentation:   { label:'Alimentation',     emoji:'🥗', color:'#16a34a', bg:'#dcfce7', poids:'S1 30%' },
            cardio:         { label:'Cardio',           emoji:'❤️', color:'#dc2626', bg:'#fee2e2', poids:'30% (S2)' },
        };

        const sorted_pillars = Object.entries(pillarScores).sort((a,b)=>a[1]-b[1]).map(([k])=>k);
        const PATTERNS = [[0,1,2],[1,2,3],[2,3,4],[3,4,0],[4,0,1],[0,2,4],[1,3,0]];
        const JOURS = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
        const JOURS_FULL = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
        const mult = score_final > 75 ? 1.0 : score_final >= 55 ? 1.5 : 2.0;
        const cap  = score_final >= 75 ? 3 : score_final >= 55 ? 2 : 1;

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
            return { slot1:{pilier:p1,mission:m1,score:pillarScores[p1]}, slot2:{pilier:p2,mission:m2,score:pillarScores[p2]}, slot3:{pilier:p3,mission:m3,score:pillarScores[p3]} };
        });
        const today = week[recDay];
        const SLOTS = [
            { key:'slot1' as const, label:'Urgence du jour',   color:'#dc2626' },
            { key:'slot2' as const, label:'Risque secondaire', color:'#d97706' },
            { key:'slot3' as const, label:'Équilibre',         color:'#1d4ed8' },
        ];

        return (
            <View style={{ flex:1, backgroundColor:'#F4F7F9' }}>
                <View style={{ flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:1, borderBottomColor:'#E5E7EB', paddingHorizontal:16 }}>
                    {(['risques','missions','dimensions'] as const).map(t => (
                        <TouchableOpacity key={t} onPress={() => setRecTab(t)} style={{ flex:1, paddingVertical:10, alignItems:'center', borderBottomWidth:2.5, borderBottomColor: recTab===t?'#039790':'transparent' }}>
                            <Text style={{ fontSize:11, fontWeight: recTab===t?'800':'500', color: recTab===t?'#039790':'#9CA3AF' }}>
                                {t==='risques'?'⚠️ Risques':t==='missions'?'📅 Missions':'📊 Piliers'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding:14, paddingBottom:88 }}>
                    <View style={{ backgroundColor:'#fff', borderRadius:16, padding:14, marginBottom:12, flexDirection:'row', alignItems:'center', borderWidth:1, borderColor:'#E5E7EB' }}>
                        <View style={{ width:60, height:60, borderRadius:30, borderWidth:5, borderColor:nColor, alignItems:'center', justifyContent:'center', marginRight:14 }}>
                            <Text style={{ fontSize:18, fontWeight:'900', color:nColor }}>{score_final}</Text>
                        </View>
                        <View style={{ flex:1 }}>
                            <Text style={{ fontSize:15, fontWeight:'800', color:'#111827' }}>Score Vitalia v2.0 · <Text style={{ color:nColor }}>{nLabel}</Text></Text>
                            <Text style={{ fontSize:11, color:'#6B7280', marginTop:2 }}>Brut {score_brut} − Malus {malus} = {score_final} · ×{mult} XP</Text>
                        </View>
                    </View>

                    {recTab === 'risques' && (
                        <View style={{ gap:10 }}>
                            <View style={{ backgroundColor:'#fff', borderRadius:16, padding:16, borderWidth:1, borderColor:'#E5E7EB' }}>
                                <Text style={{ fontSize:15, fontWeight:'800', color:'#111827', marginBottom:14 }}>Facteurs de risque identifiés (Modules)</Text>
                                {R.modules.length === 0 ? (
                                    <View style={{ alignItems:'center', paddingVertical:20 }}>
                                        <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                                        <Text style={{ fontSize:14, fontWeight:'700', color:'#10B981', marginTop:10 }}>Aucun module de risque actif</Text>
                                    </View>
                                ) : R.modules.map((m: any, i: number) => (
                                    <View key={i} style={{ flexDirection:'row', alignItems:'flex-start', paddingVertical:12, borderTopWidth:i===0?0:1, borderTopColor:'#F1F5F9' }}>
                                        <View style={{ marginRight:12, flexShrink:0 }}><Text style={{fontSize: 22}}>{m.icon}</Text></View>
                                        <View style={{ flex:1 }}>
                                            <Text style={{ fontSize:14, fontWeight:'600', color:'#111827', lineHeight:20 }}>{m.label}</Text>
                                            <Text style={{ fontSize:12, color:'#9CA3AF', marginTop:1 }}>{m.ref}</Text>
                                        </View>
                                        <View style={{ backgroundColor:m.priorite===1?'#fee2e2':m.priorite===2?'#fef3c7':'#f3f4f6', borderRadius:20, paddingHorizontal:10, paddingVertical:4, marginLeft:10 }}>
                                            <Text style={{ fontSize:11, fontWeight:'800', color:m.priorite===1?'#dc2626':m.priorite===2?'#d97706':'#6b7280' }}>P{m.priorite}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>

                            {malus_detail.length > 0 && (
                                <View style={{ backgroundColor:'#fff', borderRadius:16, padding:14, borderWidth:1.5, borderColor:'#fca5a5' }}>
                                    <Text style={{ fontSize:12, fontWeight:'700', color:'#dc2626', marginBottom:8 }}>⚠️ Malus appliqués (−{malus} pts au score)</Text>
                                    {malus_detail.map((m: any, i: number) => (
                                        <View key={i} style={{ flexDirection:'row', justifyContent:'space-between', paddingVertical:5, borderTopWidth:i===0?0:1, borderTopColor:'#F3F4F6' }}>
                                            <Text style={{ fontSize:11, color:'#374151' }}>{m.label}</Text>
                                            <Text style={{ fontSize:11, fontWeight:'700', color:'#dc2626' }}>{m.pts} pts</Text>
                                        </View>
                                    ))}
                                </View>
                            )}

                            <View style={{ backgroundColor:'#fff', borderRadius:16, padding:14, borderWidth:1, borderColor:'#E5E7EB', flexDirection:'row', alignItems:'center' }}>
                                <View style={{ width:44, height:44, borderRadius:12, backgroundColor:'#fee2e2', alignItems:'center', justifyContent:'center', marginRight:12, flexShrink:0 }}>
                                    <Text style={{ fontSize:22 }}>❤️</Text>
                                </View>
                                <View style={{ flex:1 }}>
                                    <Text style={{ fontSize:11, color:'#9CA3AF', marginBottom:2 }}>Âge cardiaque estimé</Text>
                                    <Text style={{ fontSize:20, fontWeight:'900', color:'#dc2626' }}>{age_coeur} ans</Text>
                                    <Text style={{ fontSize:11, color:'#6B7280' }}>Âge réel : {ageVal} ans · Delta : <Text style={{ color:'#dc2626', fontWeight:'700' }}>+{delta} ans</Text></Text>
                                </View>
                                <View style={{ backgroundColor:delta>=10?'#fee2e2':delta>=5?'#fef3c7':'#dcfce7', borderRadius:10, paddingHorizontal:10, paddingVertical:4 }}>
                                    <Text style={{ fontSize:11, fontWeight:'700', color:delta>=10?'#dc2626':delta>=5?'#d97706':'#16a34a' }}>
                                        {delta>=10?'Critique':delta>=5?'Élevé':'Normal'}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {recTab === 'missions' && (
                        <>
                            <View style={{ flexDirection:'row', gap:4, marginBottom:12 }}>
                                {JOURS.map((j,i) => (
                                    <TouchableOpacity key={i} onPress={() => setRecDay(i)} style={{ flex:1, paddingVertical:8, borderRadius:10, alignItems:'center', borderWidth:1.5, borderColor:recDay===i?'#039790':'#E5E7EB', backgroundColor:recDay===i?'#E6F7F5':'#fff' }}>
                                        <Text style={{ fontSize:10, fontWeight:recDay===i?'800':'400', color:recDay===i?'#039790':'#9CA3AF' }}>{j}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <View style={{ backgroundColor:'#fff', borderRadius:14, padding:12, marginBottom:10, flexDirection:'row', justifyContent:'space-between', alignItems:'center', borderWidth:1, borderColor:'#E5E7EB' }}>
                                <View>
                                    <Text style={{ fontSize:15, fontWeight:'800', color:'#111827' }}>{JOURS_FULL[recDay]}</Text>
                                    <Text style={{ fontSize:11, color:'#9CA3AF' }}>3 missions · ×{mult} XP · diff. max {cap}/3</Text>
                                </View>
                            </View>
                            {SLOTS.map(({ key, label, color }, si) => {
                                const slot = today[key];
                                if (!slot?.mission) return null;
                                const meta = META[slot.pilier];
                                const xpReal = Math.round(slot.mission.xp * mult);
                                return (
                                    <View key={key} style={{ backgroundColor:'#fff', borderRadius:18, marginBottom:12, borderWidth:1.5, borderColor:meta.color+'33', overflow:'hidden' }}>
                                        <View style={{ paddingHorizontal:14, paddingVertical:7, backgroundColor:color+'10', borderBottomWidth:1, borderBottomColor:color+'20', flexDirection:'row', alignItems:'center' }}>
                                            <View style={{ width:22, height:22, borderRadius:8, backgroundColor:color, alignItems:'center', justifyContent:'center', marginRight:8 }}>
                                                <Text style={{ color:'#fff', fontSize:11, fontWeight:'800' }}>{si+1}</Text>
                                            </View>
                                            <Text style={{ fontSize:10, fontWeight:'700', color, flex:1, textTransform:'uppercase', letterSpacing:0.5 }}>{label}</Text>
                                            <Text style={{ fontSize:10, color:'#9CA3AF' }}>via {meta.label}</Text>
                                        </View>
                                        <View style={{ padding:12 }}>
                                            <View style={{ flexDirection:'row', alignItems:'center', marginBottom:10 }}>
                                                <View style={{ width:40, height:40, borderRadius:12, backgroundColor:meta.bg, alignItems:'center', justifyContent:'center', marginRight:12, flexShrink:0 }}>
                                                    <Text style={{ fontSize:22 }}>{meta.emoji}</Text>
                                                </View>
                                                <View style={{ flex:1 }}>
                                                    <Text style={{ fontSize:11, fontWeight:'700', color:meta.color }}>{meta.label} · {slot.score}/100</Text>
                                                    <View style={{ height:4, backgroundColor:'#F3F4F6', borderRadius:2, marginTop:4, overflow:'hidden' }}>
                                                        <View style={{ height:'100%', width:`${slot.score}%` as any, backgroundColor:meta.color, borderRadius:2 }} />
                                                    </View>
                                                </View>
                                            </View>
                                            <View style={{ backgroundColor:meta.bg+'AA', borderRadius:12, padding:10, marginBottom:10 }}>
                                                <Text style={{ fontSize:10, color:'#9CA3AF', marginBottom:3, fontWeight:'600' }}>{slot.mission.id}</Text>
                                                <Text style={{ fontSize:14, fontWeight:'700', color:'#111827', lineHeight:20 }}>{slot.mission.label}</Text>
                                            </View>
                                            <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center' }}>
                                                <View style={{ flexDirection:'row', flexWrap:'wrap', gap:4, flex:1 }}>
                                                    {slot.mission.tags.length > 0
                                                        ? slot.mission.tags.map((t:string) => (
                                                            <View key={t} style={{ backgroundColor:meta.bg, borderRadius:20, paddingHorizontal:8, paddingVertical:2, borderWidth:1, borderColor:meta.color+'33' }}>
                                                                <Text style={{ fontSize:9.5, color:meta.color }}>{t}</Text>
                                                            </View>
                                                          ))
                                                        : <Text style={{ fontSize:10, color:'#9CA3AF' }}>Mission générale</Text>
                                                    }
                                                </View>
                                                <View style={{ flexDirection:'row', gap:6, marginLeft:8 }}>
                                                    <View style={{ backgroundColor:'#F3F4F6', borderRadius:8, paddingHorizontal:7, paddingVertical:3 }}>
                                                        <Text style={{ fontSize:10, color:'#6B7280' }}>diff.{slot.mission.diff}</Text>
                                                    </View>
                                                    <View style={{ backgroundColor:meta.bg, borderRadius:8, paddingHorizontal:7, paddingVertical:3 }}>
                                                        <Text style={{ fontSize:10, fontWeight:'800', color:meta.color }}>+{xpReal}pts</Text>
                                                    </View>
                                                </View>
                                            </View>
                                            {(signaux[slot.pilier]?.length ?? 0) > 0 && (
                                                <View style={{ marginTop:8, padding:6, backgroundColor:'#F9FAFB', borderRadius:8 }}>
                                                    <Text style={{ fontSize:10, color:'#6B7280' }}>🎯 Signaux : {signaux[slot.pilier].join(' · ')}</Text>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                );
                            })}
                        </>
                    )}

                    {recTab === 'dimensions' && (
                        <View style={{ gap:10 }}>
                            {Object.entries(R.blocs).map(([key, bloc]: [string, any]) => {
                                const pct = Math.round(bloc.score * 100);
                                const col = bloc.score >= 0.75 ? "#16a34a" : bloc.score >= 0.50 ? "#d97706" : "#dc2626";
                                return (
                                    <View key={key} style={{ backgroundColor:'#fff', borderRadius:16, padding:14, borderWidth:1, borderColor:'#E5E7EB' }}>
                                        <View style={{ flexDirection:'row', alignItems:'center', marginBottom:12 }}>
                                            <View style={{ width:42, height:42, borderRadius:13, backgroundColor:col+'18', alignItems:'center', justifyContent:'center', marginRight:12, flexShrink:0 }}>
                                                <Text style={{ fontSize:22 }}>{bloc.icon}</Text>
                                            </View>
                                            <View style={{ flex:1 }}>
                                                <Text style={{ fontSize:13, fontWeight:'700', color:'#111827' }}>Bloc {key}: {bloc.label}</Text>
                                                <Text style={{ fontSize:10, color:'#9CA3AF' }}>Poids : {bloc.poids} · Réf : {bloc.ref}</Text>
                                            </View>
                                            <View style={{ width:48, height:48, borderRadius:24, borderWidth:5, borderColor:col, alignItems:'center', justifyContent:'center' }}>
                                                <Text style={{ fontSize:13, fontWeight:'900', color:col }}>{pct}</Text>
                                            </View>
                                        </View>
                                        <View style={{ height:6, backgroundColor:'#F3F4F6', borderRadius:3, overflow:'hidden' }}>
                                            <View style={{ height:'100%', width:`${pct}%` as any, backgroundColor:col, borderRadius:3 }} />
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </ScrollView>
                <TouchableOpacity style={[styles.closeMenuBtn, { position:'absolute', bottom:12, left:14, right:14 }]} onPress={() => setView('menu')}>
                    <Text style={styles.closeMenuBtnText}>Retour au menu</Text>
                </TouchableOpacity>
            </View>
        );\n"""

start_idx = -1
end_idx = -1
for i, line in enumerate(lines):
    if "const imc_val = wt / ((ht / 100) ** 2);" in line:
        if start_idx == -1:
            start_idx = i
    if "const renderAbout = () => (" in line:
        if end_idx == -1:
            end_idx = i - 2

import_line = "import { computeScore, ProfileV2 } from '../utils/HealthScoreV2';\n"
if not any("HealthScoreV2" in l for l in lines[:100]):
    lines.insert(25, import_line)
    start_idx += 1
    end_idx += 1

new_lines = lines[:start_idx] + [new_content] + lines[end_idx:]

with open('src/components/HealthScoreModal.tsx', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
