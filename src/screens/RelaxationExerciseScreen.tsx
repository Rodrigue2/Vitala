import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Animated,
    Easing,
    Platform,
    StatusBar,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

const RelaxationExerciseScreen = ({ route, navigation }: any) => {
    const { type, title } = route.params;

    // --- Configuration des exercices ---
    const getExerciseConfig = () => {
        switch (type) {
            case 'calm_now':
                return {
                    duration: 250, // 4 min 10
                    phases: [
                        { time: 250, title: 'Respiration — 1 min 25', guide: "On va commencer doucement… Inspire lentement par le nez… Expire doucement… Encore une fois… Inspire… Expire… Laisse tes épaules se détendre… Ton rythme ralentit… Continue à respirer calmement… Inspire… Expire lentement… Tout va bien… tu es en train de te calmer." },
                        { time: 165, title: 'Relâchement — 45 sec', guide: "Maintenant… relâche ton corps… Laisse tomber tes épaules… Desserre ta mâchoire… Relâche ton visage… Si tu sens une tension… laisse-la partir… Ton corps devient plus léger… Plus détendu…" },
                        { time: 120, title: 'Calmer l\'esprit — 1 min 45', guide: "Maintenant… concentre-toi simplement sur ta respiration… L'air entre… L'air sort… Si une pensée arrive… laisse-la passer… sans t'y accrocher… Reviens doucement à ta respiration… Tu n'as rien à faire… Rien à résoudre maintenant… Juste être là… Respirer… Ton esprit ralentit… Ton corps se calme… Chaque expiration t'apaise un peu plus… Tu reprends le contrôle… À ton rythme…" },
                        { time: 15, title: 'Message final', guide: "C'est bien… Tu es plus calme maintenant… Garde cette sensation avec toi… Tu peux revenir ici à tout moment." },
                    ],
                    theme: ['#1E0A3C', '#2D1458', '#4C1D95']
                };
            case 'mental_reset':
                return {
                    duration: 277, // 4:37 min
                    phases: [
                        { time: 277, title: 'Minute 1 — Arrêt du mental', guide: "Arrête tout ce que tu fais… Juste un instant… Ferme doucement les yeux… Et prends conscience de ta respiration… Inspire lentement… Et expire doucement… Encore une fois… inspire… Et expire… relâche un peu plus… Laisse les pensées venir… sans les suivre… Comme des nuages qui passent dans le ciel… Tu n'as rien à résoudre maintenant… Juste respirer…" },
                        { time: 187, title: 'Minute 2 — Calme du corps', guide: "Sens ton corps se relâcher… Ton front se détend… Tes mâchoires se desserrent… Tes épaules s'allègent… Tout ralentit… doucement… Imagine ton esprit comme un espace calme… Clair… silencieux… Chaque expiration enlève un peu de tension… Chaque souffle te calme davantage…" },
                        { time: 97, title: 'Minute 3 — Recentrage', guide: "Maintenant… ramène doucement ton attention ici… Dans le moment présent… Inspire profondément… Et expire complètement… Tu es plus clair… plus calme… plus stable… Garde ce calme avec toi… même en reprenant ta journée… Encore une respiration… Inspire… Et expire… C'est bon… tu peux rouvrir les yeux… doucement…" },
                    ],
                    theme: ['#0F172A', '#1E1B4B', '#312E81']
                };
            case 'breathing':
                return {
                    duration: 120, // 2 min
                    phases: [], // Géré par le cycle 5s/5s
                    theme: ['#0F172A', '#1E3A8A', '#1E40AF']
                };
            case 'body_scan':
                return {
                    duration: 375,
                    phases: [
                        { time: 375, title: 'Phase 1 — Cou & épaules', guide: "On commence doucement… Relâche tes épaules… laisse-les tomber naturellement… Tourne lentement ta tête vers la droite… doucement… sans forcer… Reste quelques secondes… Puis reviens au centre… Et maintenant vers la gauche… lentement… Très bien… reviens au centre… Maintenant, fais rouler tes épaules vers l'arrière… lentement… Encore… doucement… Et laisse-les redescendre… Sens déjà la tension qui diminue…" },
                        { time: 285, title: 'Phase 2 — Bras & ouverture du corps', guide: "Étire doucement un bras devant toi… Respire calmement… Change de bras… Étire lentement… sans effort… Maintenant, joins tes mains… Et pousse doucement vers le haut… Comme si tu voulais t'allonger vers le ciel… Respire… Sens ta poitrine s'ouvrir… Relâche… doucement…" },
                        { time: 215, title: 'Phase 3 — Dos', guide: "Penche-toi lentement vers l'avant… Laisse ton corps se relâcher… Pas de tension… Les bras tombent naturellement… Respire doucement… Reste ici un instant… Ton dos se détend… Toute la pression descend…" },
                        { time: 155, title: 'Phase 4 — Jambes', guide: "Redresse-toi doucement… Étire une jambe… doucement… sans forcer… Respire… Change de jambe… Laisse le mouvement être simple… naturel… Sens ton corps devenir plus léger… Plus stable… plus détendu…" },
                        { time: 85, title: 'Phase 5 — Respiration & relâchement global', guide: "Maintenant, arrête tout mouvement… Debout ou assis… sois simplement là… Inspire lentement… profondément… Et expire doucement… relâche tout… Encore une fois… inspire… Et expire… laisse partir toute tension… Ton corps est calme… ton esprit aussi… Reste dans cette sensation… quelques secondes… Très bien… c'est terminé…" },
                    ],
                    theme: ['#064E3B', '#065F46', '#0F766E']
                };
            case 'meditation':
                return {
                    duration: 600,
                    phases: [
                        { time: 600, title: 'Minute 0–2 — Installation & respiration', guide: "Installe-toi confortablement… assis ou allongé… Ferme doucement les yeux… Prends une première respiration lente… Inspire profondément… Et expire doucement… Encore une fois… Inspire… Et expire… relâche tout… Laisse maintenant ta respiration devenir naturelle… Calme… régulière… Tu n'as rien à faire… juste être ici…" },
                        { time: 480, title: 'Minute 2–4 — Détente du corps', guide: "Amène ton attention sur ton corps… Relâche ton front… Tes yeux… Ta mâchoire… Relâche tes épaules… laisse-les s'alourdir… Tes bras deviennent détendus… Tes mains reposent tranquillement… Relâche ton ventre… Tes jambes… Tout ton corps devient plus lourd… plus calme… Comme s'il s'enfonçait doucement dans le support…" },
                        { time: 360, title: 'Minute 4–6 — Respiration consciente', guide: "Porte maintenant ton attention sur ta respiration… Sens l'air entrer… Et sortir… Sans forcer… sans contrôler… Juste observer… Chaque inspiration apporte du calme… Chaque expiration relâche les tensions… Si ton esprit s'échappe… Ramène-le doucement à la respiration… Sans jugement…" },
                        { time: 240, title: 'Minute 6–8 — Visualisation apaisante', guide: "Imagine maintenant un endroit paisible… Un lieu où tu te sens parfaitement bien… Peut-être une plage calme… Ou un espace naturel silencieux… Observe les détails… Les couleurs… Les sons doux… L'air est agréable… Tout est lent… tranquille… Tu es en sécurité ici… Laisse cette sensation de calme s'installer profondément…" },
                        { time: 120, title: 'Minute 8–9 — Ancrage du calme', guide: "Sens maintenant ce calme dans tout ton corps… Dans ta poitrine… Dans ton ventre… Dans ta tête… Comme une vague douce qui t'enveloppe… Ce calme est en toi… Et tu peux y revenir à tout moment…" },
                        { time: 60, title: 'Minute 9–10 — Retour progressif', guide: "Reviens doucement à ta respiration… Inspire un peu plus profondément… Bouge légèrement les doigts… Puis les épaules… Et quand tu es prêt… Rouvre doucement les yeux… En gardant cette sensation de calme avec toi…" },
                    ],
                    theme: ['#1E293B', '#334155', '#475569']
                };
            case 'visualization':
                return {
                    duration: 300,
                    phases: [
                        { time: 300, title: 'Partie 1 — Introduction & respiration', guide: "Ferme doucement les yeux… Et prends un instant juste pour toi… Inspire lentement par le nez… et expire doucement par la bouche… Encore une fois… Inspire… tranquillement… Et expire… relâche tout… Très bien… Laisse ton souffle devenir naturel… calme… régulier…" },
                        { time: 200, title: 'Partie 2 — Le lieu paisible', guide: "Imagine maintenant que tu es dans un endroit totalement paisible… Une plage douce… au coucher du soleil… L'eau est calme… elle avance et recule lentement… Comme une respiration… douce et régulière… Tu es en sécurité ici… rien ne presse… rien ne te demande d'agir… Juste ce moment de calme… pour toi… À chaque respiration… ton corps se relâche un peu plus… Tes épaules deviennent lourdes… agréablement lourdes… Ton visage se détend… ton esprit ralentit…" },
                        { time: 100, title: 'Partie 3 — Calme profond & retour', guide: "Tout devient plus léger… plus silencieux… Comme si le monde autour de toi ralentissait… Reste ici un instant… dans ce calme profond… Et quand tu le souhaites… Prends une dernière respiration… Inspire… doucement… Et expire… complètement… Puis rouvre les yeux… lentement… En gardant ce calme avec toi…" },
                    ],
                    theme: ['#78350F', '#92400E', '#B45309']
                };
            default:
                return { duration: 300, phases: [], theme: ['#0F172A', '#1E1B4B', '#312E81'] };
        }
    };

    const config = getExerciseConfig();
    
    // --- State ---
    const [secondsLeft, setSecondsLeft] = useState(config.duration);
    const [isRunning, setIsRunning] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [currentPhase, setCurrentPhase] = useState(config.phases[0]?.title || '');
    const [breathPhase, setBreathPhase] = useState<'Inspiration' | 'Expiration' | 'Prêt' | 'Rétention' | 'Pause'>('Prêt');
    
    const breathAnim = useRef(new Animated.Value(1)).current;
    const bgSoundRef = useRef<Audio.Sound | null>(null);
    const speechSequenceRef = useRef<boolean>(false);
    const voiceIdRef = useRef<string | undefined>(undefined);
    const sequenceIdRef = useRef(0);
    const lastSpokenTimeRef = useRef<number>(-1);
    const timeoutsRef = useRef<any[]>([]);
    const prevIsRunningRef = useRef(false);
    const remainingChunksRef = useRef<string[]>([]);

    // --- Sélection de la voix masculine française ---
    useEffect(() => {
        const pickMaleVoice = async () => {
            try {
                const voices = await Speech.getAvailableVoicesAsync();
                // Chercher Thomas (iOS) ou voix masculine française
                const frVoices = voices.filter(v =>
                    v.language?.toLowerCase().startsWith('fr') ||
                    v.identifier?.toLowerCase().includes('fr')
                );
                const thomas = frVoices.find(v => v.identifier?.toLowerCase().includes('thomas'));
                const male = frVoices.find(v =>
                    v.name?.toLowerCase().includes('thomas') ||
                    v.name?.toLowerCase().includes('male') ||
                    v.name?.toLowerCase().includes('homme') ||
                    v.identifier?.toLowerCase().includes('fr_fr_x_frc') ||
                    v.identifier?.toLowerCase().includes('-m-')
                );
                const chosen = thomas || male || frVoices[0];
                if (chosen) voiceIdRef.current = chosen.identifier;
            } catch (_) {}
        };
        pickMaleVoice();
    }, []);

    // --- Audio Control ---
    const playBgAudio = async () => {
        try {
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
            });
            if (bgSoundRef.current) {
                await bgSoundRef.current.stopAsync();
                await bgSoundRef.current.unloadAsync();
                bgSoundRef.current = null;
            }
            const { sound } = await Audio.Sound.createAsync(
                require('../../assets/hta/relax_bg.mp3')
            );
            bgSoundRef.current = sound;
            await sound.setIsLoopingAsync(true);
            await sound.setVolumeAsync(0.8);
            await sound.playAsync();
        } catch (e) {
            console.log("Audio load error:", e);
        }
    };

    const stopAll = async (naturalEnd = false) => {
        sequenceIdRef.current++; // Invalider les séquences en cours
        speechSequenceRef.current = false;
        
        // Nettoyer tous les timeouts en cours
        timeoutsRef.current.forEach(t => clearTimeout(t));
        timeoutsRef.current = [];

        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        } else {
            Speech.stop();
        }

        const handleAudio = async () => {
            if (bgSoundRef.current) {
                if (naturalEnd) {
                    await new Promise(resolve => setTimeout(resolve, 4000));
                }
                const soundToStop = bgSoundRef.current;
                bgSoundRef.current = null;
                if (soundToStop) {
                    try {
                        await soundToStop.stopAsync();
                        await soundToStop.unloadAsync();
                    } catch (e) {
                        console.log("Audio unload error:", e);
                    }
                }
            }
        };
        handleAudio();
    };

    // --- Lecteur séquentiel avec pauses (1.5s entre chaque morceau) ---
    const playSequence = (chunks: string[], isWeb: boolean, seqId: number) => {
        if (seqId !== sequenceIdRef.current || chunks.length === 0) {
            if (chunks.length === 0) remainingChunksRef.current = [];
            return;
        }
        remainingChunksRef.current = chunks;
        const chunk = chunks[0];
        const nextChunks = chunks.slice(1);

        // Si le morceau est un simple chiffre (ex: "2", "3"), la pause qui le suit est de 1s au lieu de 1.5s
        const isNumber = /^\d+$/.test(chunk.trim());
        const pauseDelay = Platform.OS === 'ios' ? (isNumber ? 1000 : 3000) : (isNumber ? 1000 : 1500);

        if (isWeb && typeof window !== 'undefined' && window.speechSynthesis) {
            const utterance = new SpeechSynthesisUtterance(chunk);
            utterance.lang = 'fr-FR';
            utterance.rate = 0.65;
            utterance.pitch = 0.75;
            // Sélectionner une voix masculine sur le web
            const webVoices = window.speechSynthesis.getVoices();
            const maleWebVoice = webVoices.find(v =>
                v.lang.startsWith('fr') && (
                    v.name.toLowerCase().includes('thomas') ||
                    v.name.toLowerCase().includes('male') ||
                    v.name.toLowerCase().includes('guy') ||
                    v.voiceURI.toLowerCase().includes('thomas')
                )
            ) || webVoices.find(v => v.lang.startsWith('fr'));
            if (maleWebVoice) utterance.voice = maleWebVoice;
            utterance.onend = () => {
                remainingChunksRef.current = nextChunks;
                if (nextChunks.length > 0 && seqId === sequenceIdRef.current) {
                    const t = setTimeout(() => playSequence(nextChunks, isWeb, seqId), pauseDelay);
                    timeoutsRef.current.push(t);
                }
            };
            window.speechSynthesis.speak(utterance);
        } else {
            Speech.speak(chunk, {
                language: 'fr',
                rate: Platform.OS === 'ios' ? 0.35 : 0.65,
                pitch: 0.75,
                voice: voiceIdRef.current,
                onDone: () => {
                    remainingChunksRef.current = nextChunks;
                    if (nextChunks.length > 0 && seqId === sequenceIdRef.current) {
                        const t = setTimeout(() => playSequence(nextChunks, isWeb, seqId), pauseDelay);
                        timeoutsRef.current.push(t);
                    }
                }
            });
        }
    };

    const speakGuide = (text: string, isResume = false) => {
        if (!text && !isResume) return;
        const currentId = ++sequenceIdRef.current;
        
        // Arrêter la voix en cours
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        } else {
            Speech.stop();
        }
        
        let chunks: string[] = [];
        if (isResume && remainingChunksRef.current.length > 0) {
            chunks = remainingChunksRef.current;
        } else if (!isResume) {
            // Correction phonétique (ex: 'sens' prononcé 'sang' sans le 's' final)
            const phoneticText = text.replace(/\bsens\b/gi, 'sang');
            
            // Découper sur "…", "...", sauts de ligne ou ". "
            chunks = phoneticText
                .split(/…|\.\.\.|\n|\. /)
                .map(s => s.trim().replace(/[^\w\s'À-ÿ,?!-]/gu, '').trim())
                .filter(s => s.length > 0);
        }

        const isWeb = Platform.OS === 'web' && typeof window !== 'undefined' && !!window.speechSynthesis;
        playSequence(chunks, isWeb, currentId);
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => { stopAll(); };
    }, []);

    // --- Timer Logic ---
    useEffect(() => {
        let timer: any;
        if (isRunning && secondsLeft > 0) {
            timer = setInterval(() => {
                setSecondsLeft(prev => prev - 1);
            }, 1000);
        } else if (secondsLeft === 0 && isRunning) {
            setIsRunning(false);
            setIsFinished(true);
            stopAll(true);
        }
        return () => clearInterval(timer);
    }, [isRunning, secondsLeft]);

    // --- Exercise Logic (phases & breathing) ---
    useEffect(() => {
        const isResuming = !prevIsRunningRef.current && isRunning;
        prevIsRunningRef.current = isRunning;

        if (!isRunning || (secondsLeft === lastSpokenTimeRef.current && !isResuming)) return;
        lastSpokenTimeRef.current = secondsLeft;

        if (type === 'breathing') {
            const elapsed = config.duration - secondsLeft;
            const cycle = elapsed % 16;
            
            if (cycle === 0 || (isResuming && cycle < 5)) {
                setBreathPhase('Inspiration');
                const isStart = secondsLeft === config.duration;
                if (isStart) {
                    const t = setTimeout(() => speakGuide('Inspiration'), 4000);
                    timeoutsRef.current.push(t);
                } else {
                    speakGuide('Inspiration');
                }
                Animated.timing(breathAnim, { toValue: 1.5, duration: 5000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
            } else if (cycle === 5 || (isResuming && cycle >= 5 && cycle < 8)) {
                setBreathPhase('Rétention');
            } else if (cycle === 8 || (isResuming && cycle >= 8 && cycle < 13)) {
                setBreathPhase('Expiration');
                speakGuide('Expiration');
                Animated.timing(breathAnim, { toValue: 1, duration: 5000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
            } else if (cycle === 13 || (isResuming && cycle >= 13)) {
                setBreathPhase('Pause');
            }
        } else if (type === 'calm_now' && secondsLeft >= 165) {
            const elapsed = config.duration - secondsLeft;
            
            if (elapsed < 8) {
                if (elapsed === 0) {
                    const t = setTimeout(() => speakGuide('On va commencer doucement'), 4000);
                    timeoutsRef.current.push(t);
                }
            } else {
                const adjustedElapsed = elapsed - 8;
                const cycle = adjustedElapsed % 16;
                
                if (cycle === 0) {
                    let text = "Inspire";
                    if (adjustedElapsed === 0) text = "Inspire lentement par le nez";
                    else if (adjustedElapsed === 16) text = "Encore une fois… Inspire";
                    else if (adjustedElapsed === 32) text = "Laisse tes épaules se détendre…";
                    else if (adjustedElapsed === 48) text = "Inspire…";
                    else if (adjustedElapsed === 64) text = "Tout va bien… tu es en train de te calmer.";
                    speakGuide(text);
                } else if (cycle === 8) {
                    let text = "Expire";
                    if (adjustedElapsed === 8) text = "Expire doucement";
                    else if (adjustedElapsed === 24) text = "Expire";
                    else if (adjustedElapsed === 40) text = "Ton rythme ralentit… Continue à respirer calmement…";
                    else if (adjustedElapsed === 56) text = "Expire lentement…";
                    else if (adjustedElapsed >= 72) text = "";
                    
                    if (text) speakGuide(text);
                }

                if (cycle === 0 || (isResuming && cycle < 5)) {
                    setBreathPhase('Inspiration');
                    Animated.timing(breathAnim, { toValue: 1.5, duration: 5000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
                } else if (cycle === 5 || (isResuming && cycle >= 5 && cycle < 8)) {
                    setBreathPhase('Rétention');
                } else if (cycle === 8 || (isResuming && cycle >= 8 && cycle < 13)) {
                    setBreathPhase('Expiration');
                    Animated.timing(breathAnim, { toValue: 1, duration: 5000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
                } else if (cycle === 13 || (isResuming && cycle >= 13)) {
                    setBreathPhase('Pause');
                }
            }
            
            const exactPhase = config.phases.find(p => p.time === secondsLeft);
            if (exactPhase) {
                setCurrentPhase(exactPhase.title);
                // On ne lit pas le guide de la phase initiale d'un bloc, car on le lit séquentiellement plus haut
                if (secondsLeft !== config.duration) {
                    speakGuide(exactPhase.guide);
                }
            } else if (isResuming) {
                speakGuide('', true);
            }
        } else {
            const exactPhase = config.phases.find(p => p.time === secondsLeft);
            if (exactPhase) {
                setCurrentPhase(exactPhase.title);
                const isStart = secondsLeft === config.duration;
                if (isStart) {
                    const t = setTimeout(() => speakGuide(exactPhase.guide), 4000);
                    timeoutsRef.current.push(t);
                } else {
                    speakGuide(exactPhase.guide);
                }
            } else if (isResuming) {
                // Relance uniquement les morceaux non lus, sans recommencer toute la phase
                speakGuide('', true);
            }
        }
    }, [secondsLeft, isRunning]);

    const toggleSession = () => {
        if (isFinished) {
            setSecondsLeft(config.duration);
            lastSpokenTimeRef.current = -1;
            remainingChunksRef.current = [];
            setIsFinished(false);
            return;
        }
        
        if (!isRunning) {
            setIsRunning(true);
            playBgAudio();
        } else {
            setIsRunning(false);
            stopAll();
        }
    };

    const formatTime = (s: number) => {
        const m = Math.floor(s / 60);
        const sec = s % 60;
        return `${m}:${sec < 10 ? '0' : ''}${sec}`;
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <LinearGradient colors={config.theme as [string, string, ...string[]]} style={StyleSheet.absoluteFillObject} />

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => { stopAll(); navigation.goBack(); }}>
                        <Ionicons name="close" size={32} color="#FFF" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{title}</Text>
                    <View style={{ width: 32 }} />
                </View>

                <View style={styles.content}>
                    <Text style={styles.phaseTitle}>{currentPhase || (type === 'breathing' ? breathPhase : '')}</Text>
                    
                    <View style={styles.centerStage}>
                        {(type === 'breathing' || (type === 'calm_now' && secondsLeft >= 165 && isRunning)) ? (
                            <Animated.View style={[styles.breathCircle, { transform: [{ scale: breathAnim }] }]}>
                                <LinearGradient 
                                    colors={type === 'calm_now' ? ['#A78BFA', '#7C3AED'] : ['#60A5FA', '#3B82F6']} 
                                    style={styles.gradientCircle} 
                                />
                            </Animated.View>
                        ) : (
                            <View style={styles.timerLargeCircle}>
                                <Text style={styles.timerLargeText}>{formatTime(secondsLeft)}</Text>
                            </View>
                        )}
                    </View>

                    {isFinished && (
                        <BlurView intensity={30} tint="light" style={styles.finishCard}>
                            <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                            <Text style={styles.finishText}>Session terminée</Text>
                            <Text style={styles.finishSub}>Vous avez pris soin de vous.</Text>
                        </BlurView>
                    )}
                </View>

                <View style={styles.footer}>
                    {!isRunning && !isFinished && (
                        <View style={styles.instructionBox}>
                            <Text style={styles.instructionText}>
                                Dans une position assise, appuyer sur commencer, fermer les yeux et laissez vous guider par la voix
                            </Text>
                        </View>
                    )}
                    
                    <TouchableOpacity style={styles.mainAction} onPress={toggleSession}>
                        <Ionicons name={isRunning ? "pause" : (isFinished ? "refresh" : "play")} size={32} color="#FFF" />
                        <Text style={styles.actionLabel}>
                            {isRunning ? 'Pause' : (isFinished ? 'Recommencer' : 'Commencer')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </View>
    );
};

export default RelaxationExerciseScreen;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
    headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '700' },
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    phaseTitle: { color: '#FFF', fontSize: 22, fontWeight: '800', marginBottom: 40, textAlign: 'center', minHeight: 60 },
    centerStage: { height: 250, justifyContent: 'center', alignItems: 'center' },
    breathCircle: { width: 140, height: 140, borderRadius: 70, overflow: 'hidden' },
    gradientCircle: { flex: 1 },
    timerLargeCircle: { width: 200, height: 200, borderRadius: 100, borderWidth: 4, borderColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    timerLargeText: { color: '#FFF', fontSize: 48, fontWeight: '900' },
    finishCard: { padding: 30, borderRadius: 30, alignItems: 'center', marginTop: 40 },
    finishText: { color: '#FFF', fontSize: 20, fontWeight: '800', marginTop: 10 },
    finishSub: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 5 },
    footer: { padding: 40, alignItems: 'center' },
    instructionBox: { marginBottom: 20, paddingHorizontal: 20 },
    instructionText: { color: '#FFF', fontSize: 14, textAlign: 'center', opacity: 0.8, lineHeight: 20, fontStyle: 'italic' },
    mainAction: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 40, gap: 15 },
    actionLabel: { color: '#FFF', fontSize: 18, fontWeight: '700' },
});
