import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal, ActivityIndicator, TextInput, Alert, Animated, Easing, Image, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { HTAProgramService, DailyProgramData } from '../../services/HTAProgramService';
import { HTAMaintenanceService } from '../../services/HTAMaintenanceService';
import { saveHTALog } from '../../services/database';

interface Props {
    visible: boolean;
    onClose: () => void;
    onDayCompleted: (newDay: number) => void;
}

const ActionItem = ({ actionText, actionIndex }: { actionText: string, actionIndex: number }) => {
    // Detection logic
    const actionLines = actionText.split('\n');
    const mainInstruction = actionLines[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const tLower = actionText.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const isMentalReset = mainInstruction.includes('reset mental');
    const isBP = mainInstruction.includes('tension');
    const isBreathing = (mainInstruction.includes('respiration') || mainInstruction.includes('coherence')) && !isMentalReset;
    const isVentral = mainInstruction.includes('ventrale');
    const isStretching = mainInstruction.includes('etirement');
    const isIndustrial = mainInstruction.includes('industriel');
    const isWater = !isIndustrial && (mainInstruction.includes('eau') || mainInstruction.includes('boisson') || mainInstruction.includes('boire')) && !mainInstruction.includes('sucre');
    const isStairs = mainInstruction.includes('escalier');
    const isMeditation = mainInstruction.includes('meditation') || mainInstruction.includes('visualisation');
    const isVisualization = mainInstruction.includes('visualisation');
    const isActivity = !isStretching && !isMentalReset && !isStairs && !isMeditation && !isIndustrial && (mainInstruction.includes('marche') || mainInstruction.includes('velo'));

    // Generic Action / Water Data
    const [actionDone, setActionDone] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    const [activityChoice, setActivityChoice] = useState<'stairs' | 'elevator' | null>(null);

    // Filter text for title / description
    const displayTitle = (isMentalReset || isBP || isBreathing || isStretching || isIndustrial || isWater || isStairs || isMeditation || isActivity) ? actionLines[0] : actionText;
    const hiddenDesc = (isMentalReset || isBP || isBreathing || isStretching || isIndustrial || isWater || isStairs || isMeditation || isActivity) ? actionLines.slice(1).join('\n') : '';

    // BP State
    const [sys, setSys] = useState('');
    const [dia, setDia] = useState('');
    const [bpSaved, setBpSaved] = useState(false);

    // Timer State
    const timeMatch = actionText.match(/\d+/);
    const durationMins = timeMatch ? parseInt(timeMatch[0], 10) : (isBreathing ? 3 : (isStretching ? 5 : (isMeditation ? 10 : 10)));
    const totalSeconds = (isMentalReset || isVisualization) ? 270 : (durationMins * 60);
    
    const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
    const [isRunning, setIsRunning] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    
    // Breathing state
    const [breathPhase, setBreathPhase] = useState<'Inspiration' | 'Expiration' | 'Prêt'>('Prêt');
    const [currentChunkIndex, setCurrentChunkIndex] = useState(0);
    const [totalChunks, setTotalChunks] = useState(0);
    const [teleprompterContentHeight, setTeleprompterContentHeight] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [remainingChunks, setRemainingChunks] = useState<string[]>([]);
    const [lastOriginalTotal, setLastOriginalTotal] = useState(0);
    const breathAnim = useRef(new Animated.Value(1)).current;
    const speechSequenceRef = useRef<boolean>(false);
    const bgSoundRef = useRef<Audio.Sound | null>(null);
    const teleprompterScrollRef = useRef<ScrollView>(null);

    const playBgAudio = async () => {
        try {
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
            });
            const { sound } = await Audio.Sound.createAsync(
                require('../../../assets/hta/relax_bg.mp3')
            );
            bgSoundRef.current = sound;
            await sound.setIsLoopingAsync(true);
            await sound.setVolumeAsync(0.30); // Volume boosté à 30% pour être bien audible
            await sound.playAsync();
        } catch(e) {
            console.log("Erreur audio:", e);
        }
    };

    const stopBgAudio = async () => {
        try {
            if (bgSoundRef.current) {
                await bgSoundRef.current.stopAsync();
                await bgSoundRef.current.unloadAsync();
                bgSoundRef.current = null;
            }
        } catch(e) { console.log(e); }
    };

    useEffect(() => {
        let interval: any;
        if (isRunning && secondsLeft > 0) {
            interval = setInterval(() => {
                setSecondsLeft(prev => prev - 1);
            }, 1000);
        } else if (secondsLeft === 0 && isRunning) {
            setIsRunning(false);
            setIsFinished(true);
            setBreathPhase('Prêt');
            stopBgAudio();
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            } else {
                Speech.stop();
            }
        }
        return () => {
            clearInterval(interval);
        };
    }, [isRunning, secondsLeft]);

    // Stop audio strictly on component unmount
    useEffect(() => {
        return () => {
            speechSequenceRef.current = false;
            stopBgAudio();
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            } else {
                Speech.stop();
            }
        };
    }, []);

    useEffect(() => {
        let phaseInterval: any;
        if (isRunning && isBreathing && secondsLeft > 0) {
            // Every 5 seconds, switch phase
            const phaseDuration = 5;
            const elapsed = totalSeconds - secondsLeft;
            const currentPhaseTime = elapsed % (phaseDuration * 2);

            // On commence systématiquement par l'inspiration (0-5s du temps écoulé)
            if (currentPhaseTime < phaseDuration) {
                if (breathPhase !== 'Inspiration') {
                    setBreathPhase('Inspiration');
                    speakGuide('Inspiration…');
                    Animated.timing(breathAnim, { toValue: 1.5, duration: 5000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
                }
            } else {
                if (breathPhase !== 'Expiration') {
                    setBreathPhase('Expiration');
                    speakGuide('Expiration…');
                    Animated.timing(breathAnim, { toValue: 1, duration: 5000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
                }
            }
        } else if (!isRunning && !isFinished) {
             setBreathPhase('Prêt');
             Animated.timing(breathAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
        }
        return () => clearInterval(phaseInterval);
    }, [isRunning, secondsLeft, isBreathing, breathPhase]);

    const handleSaveBP = async () => {
        if (!sys || !dia) {
            Alert.alert('Erreur', 'Veuillez saisir SYS et DIA');
            return;
        }

        const sysVal = parseFloat(sys.replace(',', '.'));
        const diaVal = parseFloat(dia.replace(',', '.'));
        
        if (isNaN(sysVal) || isNaN(diaVal)) {
            Alert.alert('Erreur', 'Veuillez saisir des nombres valides (ex: 12 ou 12.5)');
            return;
        }

        await saveHTALog({
            systolique: Math.round(sysVal * 10),
            diastolique: Math.round(diaVal * 10),
            moment: new Date().getHours() < 12 ? 'Matin' : 'Soir',
            measurements: JSON.stringify(["Programme HTA"])
        });
        setBpSaved(true);
    };

    const playSequence = (chunks: string[], isWeb: boolean, originalTotal: number) => {
        if (!speechSequenceRef.current || chunks.length === 0) return;
        
        // Mémoriser pour une éventuelle reprise (Continuer)
        setRemainingChunks(chunks);
        setLastOriginalTotal(originalTotal);

        const chunk = chunks[0];
        const nextChunks = chunks.slice(1);
        const index = originalTotal - chunks.length;
        setCurrentChunkIndex(index);
        
        if (isWeb && typeof window !== 'undefined' && window.speechSynthesis) {
            const utterance = new SpeechSynthesisUtterance(chunk);
            utterance.lang = 'fr-FR';
            utterance.rate = 0.6; // Très lent et sensuel
            utterance.pitch = 0.8; // Voix douce et enveloppante
            utterance.onend = () => {
                if (nextChunks.length > 0) {
                    setTimeout(() => { playSequence(nextChunks, isWeb, originalTotal); }, 2500); // 2.5s de pause
                }
            };
            window.speechSynthesis.speak(utterance);
        } else {
            Speech.speak(chunk, { 
                language: 'fr', 
                rate: 0.6, // Rythme intime
                pitch: 0.8, // Tonalité veloutée
                onDone: () => {
                    if (nextChunks.length > 0) {
                        setTimeout(() => { playSequence(nextChunks, isWeb, originalTotal); }, 2500); // 2.5s de pause
                    }
                }
            });
        }
    };

    const speakGuide = (customText?: string) => {
        let textToSpeak = customText || (displayTitle || actionText);
        if (!textToSpeak) return;
        
        // Nettoyage extrême pour TTS
        let cleanText = textToSpeak.replace(/👉/g, '').replace(/“|”|"/g, '');
        
        // Correction Phonétique pour 'sens' et l'esperluette '&'
        // 'sens' (le 's' final doit être muet) et '&' doit être lu 'et'
        let phoneticText = cleanText.replace(/\bsens\b/gi, 'sen').replace(/&/g, ' et ');
        phoneticText = phoneticText.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ''); // Emojis off
        
        // Découpage par phrases ou virgules ou points de suspension pour forcer les pauses
        const chunks = phoneticText.split(/…|\.\.\.|\n|\. /).map(s => s.trim()).filter(s => s.length > 0);

        setTotalChunks(chunks.length);
        setCurrentChunkIndex(0);
        speechSequenceRef.current = true;
        const isWeb = Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis;

        if (isWeb) {
            window.speechSynthesis.cancel();
            playSequence(chunks, true, chunks.length);
        } else {
            Speech.stop();
            playSequence(chunks, false, chunks.length);
        }
    };

    const toggleTimer = () => {
        if (isFinished) {
            setSecondsLeft(totalSeconds);
            setIsFinished(false);
            setIsPaused(false);
            if (isBreathing) setBreathPhase('Prêt');
        }

        const willStart = !isRunning;
        setIsRunning(willStart);

        if (willStart) {
            setIsPaused(false);
            playBgAudio(); // Lancement universel de la musique de fond
            if (isBreathing) {
                setBreathPhase('Inspiration');
                speakGuide('Inspiration…');
            }

            if (!isMeditation && !isStretching && !isBreathing && !isMentalReset) {
                speakGuide();
            }
        } else {
            setIsPaused(true);
            speechSequenceRef.current = false;
            stopBgAudio();
            if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            } else {
                Speech.stop();
            }
        }
    };

    const handleResume = () => {
        setIsRunning(true);
        setIsPaused(false);
        speechSequenceRef.current = true;
        playBgAudio();
        const isWeb = Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis;
        playSequence(remainingChunks, !!isWeb, lastOriginalTotal);
    };

    const handleRestartPhase = () => {
        // Déterminer l'intervalle de la phase
        let interval = 60; // Défaut Etirements
        if (isMentalReset || isVisualization) interval = 90;
        else if (isMeditation) interval = 120;
        
        // Recalage au début de la phase actuelle
        const newTime = Math.ceil(secondsLeft / interval) * interval;
        const cappedTime = Math.min(newTime, totalSeconds);
        
        setSecondsLeft(cappedTime);
        setIsPaused(false);
        setIsRunning(true);
        
        // La narration sera relancée par le useEffect qui surveille isRunning et le titre
        // Si le titre ne change pas (même phase), on force une relance
        if (isMeditation) speakGuide(`${currentMeditation.title}. ${currentMeditation.guide}`);
        else if (isStretching) speakGuide(currentStretch.audioInfo);
        else if (isMentalReset && currentMentalReset) speakGuide(currentMentalReset.audioInfo);
    };

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const getStretchGuide = (secs: number) => {
        const minsLeft = Math.ceil(secs / 60);
        switch (minsLeft) {
            case 5:
                return {
                    title: "Minute 1 — Cou & épaules",
                    instructions: "Suis simplement la voix...",
                    effect: "Relâche la tension nerveuse (très lié à l’HTA)",
                    audioInfo: "On commence doucement…\nRelâche tes épaules… laisse-les tomber naturellement…\nTourne lentement ta tête vers la droite… doucement… sans forcer…\nReste quelques secondes…\nPuis reviens au centre…\nEt maintenant vers la gauche… lentement…\nTrès bien…\nMaintenant, fais rouler tes épaules vers l’arrière… lentement…\nEncore… doucement…\nEt laisse-les redescendre…\nSens déjà la tension qui diminue…"
                };
            case 4:
                return {
                    title: "Minute 2 — Bras & ouverture du corps",
                    instructions: "Suis simplement la voix...",
                    effect: "Ouvre la cage thoracique (meilleure respiration)",
                    audioInfo: "Étire doucement un bras devant toi…\nRespire calmement…\nChange de bras…\nÉtire lentement… sans effort…\nMaintenant, joins tes mains…\nEt pousse doucement vers le haut…\nComme si tu voulais t’allonger vers le ciel…\nRespire…\nSens ta poitrine s’ouvrir…\nRelâche… doucement…"
                };
            case 3:
                return {
                    title: "Minute 3 — Dos",
                    instructions: "Suis simplement la voix...",
                    effect: "Relâche le bas du dos + détente globale",
                    audioInfo: "Penche-toi lentement vers l’avant…\nLaisse ton corps se relâcher…\nPas de tension…\nLes bras tombent naturellement…\nRespire doucement…\nReste ici un instant…\nTon dos se détend…\nToute la pression descend…"
                };
            case 2:
                return {
                    title: "Minute 4 — Jambes",
                    instructions: "Suis simplement la voix...",
                    effect: "Améliore la circulation sanguine",
                    audioInfo: "Redresse-toi doucement…\nÉtire une jambe… doucement… sans forcer…\nRespire…\nChange de jambe…\nLaisse le mouvement être simple… naturel…\nSens ton corps devenir plus léger…\nPlus stable… plus détendu…"
                };
            case 1:
            default:
                return {
                    title: "Minute 5 — Respiration & relâchement global",
                    instructions: "Suis simplement la voix...",
                    effect: "Transition vers le calme total",
                    audioInfo: "Maintenant, arrête tout mouvement…\nDebout ou assis… sois simplement là…\nInspire lentement… profondément…\nEt expire doucement… relâche tout…\nEncore une fois… inspire…\nEt expire… laisse partir toute tension…\nTon corps est calme… ton esprit aussi…\nReste dans cette sensation… quelques secondes…\nTrès bien… c’est terminé…"
                };
        }
    };

    const getMentalResetGuide = (secs: number) => {
        if (secs > 180) {
            return {
                title: "Partie 1 — Arrêt du mental (pause intérieure)",
                audioInfo: "Arrête tout ce que tu fais…\nJuste un instant…\nFerme doucement les yeux…\nEt prends conscience de ta respiration…\nInspire lentement…\nEt expire doucement…\nEncore une fois… inspire…\nEt expire… relâche un peu plus…\nLaisse les pensées venir… sans les suivre…\nComme des nuages qui passent dans le ciel…\nTu n’as rien à résoudre maintenant…\nJuste respirer…"
            };
        } else if (secs > 90) {
            return {
                title: "Partie 2 — Calme du corps + espace mental",
                audioInfo: "Sens ton corps se relâcher…\nTon front se détend…\nTes mâchoires se desserrent…\nTes épaules s’allègent…\nTout ralentit… doucement…\nImagine ton esprit comme un espace calme…\nClair… silencieux…\nChaque expiration enlève un peu de tension…\nChaque souffle te calme davantage…"
            };
        } else {
            return {
                title: "Partie 3 — Recentrage + énergie stable",
                audioInfo: "Maintenant… ramène doucement ton attention ici…\nDans le moment présent…\nInspire profondément…\nEt expire complètement…\nTu es plus clair… plus calme… plus stable…\nGarde ce calme avec toi… même en reprenant ta journée…\nEncore une respiration…\nInspire…\nEt expire…\nC’est bon… tu peux rouvrir les yeux… doucement…"
            };
        }
    };

    const getVisualizationGuide = (secs: number) => {
        if (secs > 180) { // Phase 1: 0 - 90s (reste 270-180)
            return {
                title: "Partie 1 — Introduction et Respiration",
                instructions: "Laissez-vous complètement guider par la voix.",
                guide: "Ferme doucement les yeux…\nEt prends un instant juste pour toi…\nInspire lentement par le nez…\n…et expire doucement par la bouche…\nEncore une fois…\nInspire… tranquillement…\nEt expire… relâche tout…\nTrès bien…\nLaisse ton souffle devenir naturel… calme… régulier…"
            };
        } else if (secs > 90) { // Phase 2: 90 - 180s
            return {
                title: "Partie 2 — Le Lieu Paisible",
                instructions: "Visualisez cette scène apaisante au rythme de votre souffle.",
                guide: "Imagine maintenant que tu es dans un endroit totalement paisible…\nUne plage douce… au coucher du soleil…\nL’eau est calme… elle avance et recule lentement…\nComme une respiration… douce et régulière…\nTu es en sécurité ici… rien ne presse… rien ne te demande d’agir…\nJuste ce moment de calme… pour toi…\nÀ chaque respiration… ton corps se relâche un peu plus…\nTes épaules deviennent lourdes… agréablement lourdes…\nTon visage se détend… ton esprit ralentit…"
            };
        } else { // Phase 3: 180 - 270s (reste 90-0)
            return {
                title: "Partie 3 — Calme Profond et Retour",
                instructions: "Profitez du calme avant de revenir doucement en pleine conscience.",
                guide: "Tout devient plus léger… plus silencieux…\nComme si le monde autour de toi ralentissait…\nReste ici un instant… dans ce calme profond…\nEt quand tu le souhaites…\nPrends une dernière respiration…\nInspire… doucement…\nEt expire… complètement…\nPuis rouvre les yeux… lentement…\nEn gardant ce calme avec toi…"
            };
        }
    };

    const getMeditationGuide = (secs: number) => {
        if (secs > 480) { // 10:00 - 8:00
            return {
                title: "Minute 0–2 — Installation & respiration",
                instructions: "👉 Trouve une position confortable\n👉 Ferme les yeux\n👉 Respire doucement",
                guide: "Installe-toi confortablement… assis ou allongé…\nFerme doucement les yeux…\nPrends une première respiration lente…\nInspire profondément…\nEt expire doucement…\nEncore une fois…\nInspire…\nEt expire… relâche tout…\nLaisse maintenant ta respiration devenir naturelle…\nCalme… régulière…\nTu n’as rien à faire… juste être ici…"
            };
        } else if (secs > 360) { // 8:00 - 6:00
            return {
                title: "Minute 2–4 — Détente du corps",
                instructions: "👉 Relâche chaque partie de ton corps\n👉 Laisse-toi devenir plus lourd",
                guide: "Amène ton attention sur ton corps…\nRelâche ton front…\nTes yeux…\nTa mâchoire…\nRelâche tes épaules… laisse-les s’alourdir…\nTes bras deviennent détendus…\nTes mains reposent tranquillement…\nRelâche ton ventre…\nTes jambes…\nTout ton corps devient plus lourd… plus calme…\nComme s’il s’enfonçait doucement dans le support…"
            };
        } else if (secs > 240) { // 6:00 - 4:00
            return {
                title: "Minute 4–6 — Respiration consciente",
                instructions: "👉 Observe simplement le passage de l'air\n👉 Reviens au souffle sans jugement",
                guide: "Porte maintenant ton attention sur ta respiration…\nSens l’air entrer…\nEt sortir…\nSans forcer… sans contrôler…\nJuste observer…\nChaque inspiration apporte du calme…\nChaque expiration relâche les tensions…\nSi ton esprit s’échappe…\nRamène-le doucement à la respiration…\nSans jugement…"
            };
        } else if (secs > 120) { // 4:00 - 2:00
            return {
                title: "Minute 6–8 — Visualisation apaisante",
                instructions: "👉 Imagine un lieu de paix absolue\n👉 Ressors-en apaisé",
                guide: "Imagine maintenant un endroit paisible…\nUn lieu où tu te sens parfaitement bien…\nPeut-être une plage calme…\nOu un espace naturel silencieux…\nObserve les détails…\nLes couleurs…\nLes sons doux…\nL’air est agréable…\nTout est lent… tranquille…\nTu es en sécurité ici…\nLaisse cette sensation de calme s’installer profondément…"
            };
        } else if (secs > 60) { // 2:00 - 1:00
            return {
                title: "Minute 8–9 — Ancrage du calme",
                instructions: "👉 Sens le calme t'envelopper\n👉 Garde cette sensation en toi",
                guide: "Sens maintenant ce calme dans tout ton corps…\nDans ta poitrine…\nDans ton ventre…\nDans ta tête…\nComme une vague douce qui t’enveloppe…\nCe calme est en toi…\nEt tu peux y revenir à tout moment…"
            };
        } else { // 1:00 - 0:00
            return {
                title: "Minute 9–10 — Retour progressif",
                instructions: "👉 Bouge doucement\n👉 Reprends conscience de ton environnement",
                guide: "Reviens doucement à ta respiration…\nInspire un peu plus profondément…\nBouge légèrement les doigts…\nPuis les épaules…\nEt quand tu es prêt…\nRouvre doucement les yeux…\nEn gardant cette sensation de calme avec toi…"
            };
        }
    };

    const currentStretch = getStretchGuide(secondsLeft);
    const currentMeditation = isVisualization ? getVisualizationGuide(secondsLeft) : getMeditationGuide(secondsLeft);
    const currentMentalReset = getMentalResetGuide(secondsLeft);

    // Lecture automatique de la phase actuelle au changement de titre (début de phase ou premier départ)
    useEffect(() => {
        if (isRunning && isMeditation && !isPaused) {
            const boundary = isVisualization ? 90 : 120;
            // On ne déclenche la lecture automatique que si on est pile au début d'une phase
            // Cela évite que "Continuer" ne relance tout le texte depuis le début
            if (secondsLeft % boundary === 0 || secondsLeft === totalSeconds) {
                speakGuide(`${currentMeditation.title}. ${currentMeditation.guide}`);
            }
        }
    }, [isRunning, currentMeditation.title]);

    useEffect(() => {
        if (isRunning && isStretching && !isPaused) {
            if (secondsLeft % 60 === 0 || secondsLeft === totalSeconds) {
                speakGuide(`${currentStretch.title}. ${currentStretch.audioInfo}`);
            }
        }
    }, [isRunning, currentStretch?.title]);

    useEffect(() => {
        if (isRunning && isMentalReset && currentMentalReset && !isPaused) {
            if (secondsLeft % 90 === 0 || secondsLeft === totalSeconds) {
                speakGuide(`${currentMentalReset.title}. ${currentMentalReset.audioInfo}`);
            }
        }
    }, [isRunning, currentMentalReset?.title]);

    // Défilement progressif synchronisé avec la voix (index des phrases)
    useEffect(() => {
        const isGuideAction = isMentalReset || isMeditation || isStretching;
        if (isRunning && isGuideAction && teleprompterScrollRef.current && totalChunks > 1 && teleprompterContentHeight > 0) {
            // Défilement basé sur l'avancement de la lecture (index actuel sur total-1 pour finir à 100%)
            const progress = currentChunkIndex / (totalChunks - 1);
            const maxScroll = Math.max(0, teleprompterContentHeight - 110);
            const scrollY = progress * maxScroll;
            teleprompterScrollRef.current.scrollTo({ y: scrollY, animated: true });
        } else if (!isRunning && isGuideAction && teleprompterScrollRef.current) {
             // Remise à zéro lors des transitions de phase
             const boundary = (isMentalReset || isVisualization) ? 90 : (isStretching ? 60 : 120);
             if (secondsLeft % boundary === 0) {
                 teleprompterScrollRef.current.scrollTo({ y: 0, animated: true });
             }
        }
    }, [currentChunkIndex, isRunning, isMentalReset, isMeditation, isStretching, totalChunks, secondsLeft, teleprompterContentHeight]);

    return (
        <View style={styles.actionItemContainer}>
            <View style={styles.actionRow}>
                <View style={[styles.actionNumberBox, (bpSaved || isFinished || actionDone) && { backgroundColor: '#10B981', borderColor: '#059669' }]}>
                    {bpSaved || isFinished || actionDone ? (
                        <Ionicons name="checkmark" size={16} color="#fff" />
                    ) : (
                        <Text style={styles.actionNumber}>{actionIndex + 1}</Text>
                    )}
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.actionText}>{displayTitle}</Text>
                    {hiddenDesc !== '' && !isMentalReset && (
                        <Text style={[styles.actionText, { fontSize: 14, color: '#64748B', fontWeight: '500', marginTop: 4 }]}>
                            {hiddenDesc}
                        </Text>
                    )}
                </View>
            </View>

            {isBP && (
                <View style={styles.interactiveBox}>
                    {bpSaved ? (
                        <View style={styles.successBadge}>
                            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                            <Text style={styles.successText}>Tension enregistrée pour ce défi</Text>
                        </View>
                    ) : (
                        <View style={styles.bpRow}>
                            <View style={styles.bpInputWrapper}>
                                <TextInput style={styles.bpInput} placeholder="12" keyboardType="numeric" value={sys} onChangeText={setSys} maxLength={4} />
                                <Text style={styles.bpSub}>SYS</Text>
                            </View>
                            <Text style={{ fontSize: 24, color: '#CBD5E1', paddingHorizontal: 4, paddingBottom: 16 }}>/</Text>
                            <View style={styles.bpInputWrapper}>
                                <TextInput style={styles.bpInput} placeholder="8" keyboardType="numeric" value={dia} onChangeText={setDia} maxLength={4} />
                                <Text style={styles.bpSub}>DIA</Text>
                            </View>
                            <Pressable style={styles.miniBtn} onPress={handleSaveBP}>
                                <Text style={styles.miniBtnText}>Noter</Text>
                                <Ionicons name="save-outline" size={14} color="#fff" style={{marginLeft: 4}} />
                            </Pressable>
                        </View>
                    )}
                </View>
            )}

            {isBreathing && (
                <View style={styles.interactiveBox}>
                    <View style={styles.timerRow}>
                        <Pressable style={[styles.timerBtn, isRunning && styles.timerBtnActive]} onPress={toggleTimer}>
                            <Ionicons name={isRunning ? "pause" : (isFinished ? "refresh" : "play")} size={16} color={isRunning ? "#B45309" : "#fff"} />
                            <Text style={[styles.timerBtnText, isRunning && { color: "#B45309" }]}>{isRunning ? 'Pause' : (isFinished ? 'Recommencer' : 'Démarrer (5s/5s)')}</Text>
                        </Pressable>
                        <Text style={styles.timerClock}>{formatTime(secondsLeft)}</Text>
                    </View>
                    {(isRunning || isFinished || breathPhase !== 'Prêt') && (
                        <View style={styles.breathingContainer}>
                            <Animated.View style={[styles.breathCircle, { transform: [{ scale: breathAnim }] }]} />
                            <Text style={[styles.breathPhaseText, breathPhase === 'Inspiration' && { color: '#2563EB' }]}>
                                {isFinished ? "Terminé !" : (
                                    breathPhase === 'Inspiration' ? (isVentral ? 'Inspiration (on gonfle le ventre)' : 'Inspiration') :
                                    breathPhase === 'Expiration' ? (isVentral ? 'Expiration (on redescend le ventre)' : 'Expiration') :
                                    breathPhase
                                )}
                            </Text>
                        </View>
                    )}
                </View>
            )}

            {isWater && !isBP && (
                <View style={styles.interactiveBox}>
                    {actionDone ? (
                        <View style={styles.successBadge}>
                            <Ionicons name="water" size={16} color="#10B981" />
                            <Text style={styles.successText}>Hydratation validée</Text>
                        </View>
                    ) : (
                        <View style={styles.bpRow}>
                            <Pressable style={[styles.miniBtn, { flex: 1, backgroundColor: '#0284C7', justifyContent: 'center' }]} onPress={() => setActionDone(true)}>
                                <Ionicons name="water-outline" size={18} color="#fff" style={{marginRight: 8}} />
                                <Text style={styles.miniBtnText}>J'ai bu mon verre</Text>
                            </Pressable>
                        </View>
                    )}
                </View>
            )}

            {isStretching && (
                <View style={[styles.interactiveBox, { marginLeft: 0 }]}>
                    <View style={styles.timerRow}>
                        {(!isRunning && isPaused) ? (
                            <View style={{ flexDirection: 'row', gap: 10, flex: 1 }}>
                                <Pressable style={[styles.timerBtn, { backgroundColor: '#10B981', flex: 1 }]} onPress={handleResume}>
                                    <Ionicons name="play" size={16} color="#fff" />
                                    <Text style={styles.timerBtnText}>Continuer</Text>
                                </Pressable>
                                <Pressable style={[styles.timerBtn, { backgroundColor: '#F59E0B', flex: 1.2 }]} onPress={handleRestartPhase}>
                                    <Ionicons name="refresh" size={16} color="#fff" />
                                    <Text style={styles.timerBtnText}>Reprendre Part</Text>
                                </Pressable>
                            </View>
                        ) : (
                            <Pressable style={[styles.timerBtn, { backgroundColor: '#8B5CF6' }, isRunning && styles.timerBtnActive]} onPress={toggleTimer}>
                                <Ionicons name={isRunning ? "pause" : (isFinished ? "refresh" : "body")} size={16} color={isRunning ? "#B45309" : "#fff"} />
                                <Text style={[styles.timerBtnText, isRunning && { color: "#B45309" }]}>
                                    {isRunning ? 'Pause' : (isFinished ? 'Recommencer' : `Détendre mon corps (${durationMins} min)`)}
                                </Text>
                            </Pressable>
                        )}
                        <Text style={styles.timerClock}>{formatTime(secondsLeft)}</Text>
                    </View>
                    
                    {(isRunning || (secondsLeft < totalSeconds && !isFinished)) && (
                        <View style={styles.stretchGuideBox}>
                            <Text style={[styles.stretchTitle, { marginBottom: 12, textAlign: 'center', fontSize: 18, color: '#8B5CF6' }]}>{currentStretch.title}</Text>
                            <ScrollView 
                                ref={teleprompterScrollRef} 
                                style={{ maxHeight: 110 }} 
                                showsVerticalScrollIndicator={true} 
                                nestedScrollEnabled={true}
                                onContentSizeChange={(w, h) => setTeleprompterContentHeight(h)}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                                    <Ionicons name="volume-medium" size={18} color="#8B5CF6" style={{ marginTop: 2 }} />
                                    <Text style={[styles.stretchAudioText, { flex: 1, lineHeight: 22 }]}>"{currentStretch.audioInfo}"</Text>
                                </View>
                            </ScrollView>
                            <Text style={[styles.stretchInstructions, { marginTop: 10, fontSize: 13 }]}>{currentStretch.instructions}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 8 }}>
                                <Ionicons name="flash" size={14} color="#F59E0B" />
                                <Text style={styles.stretchEffectText}>{currentStretch.effect}</Text>
                            </View>
                        </View>
                    )}
                </View>
            )}

            {isMentalReset && (
                <View style={[styles.interactiveBox, { marginLeft: 0 }]}>
                    {!showInstructions ? (
                        <View style={styles.timerRow}>
                            <Pressable style={[styles.timerBtn, { backgroundColor: '#0D9488' }]} onPress={() => setShowInstructions(true)}>
                                <Ionicons name="play" size={16} color="#fff" />
                                <Text style={styles.timerBtnText}>Commencer</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.stretchGuideBox}>
                            {isRunning || (secondsLeft < totalSeconds && !isFinished) ? (
                                <>
                                    <Text style={[styles.stretchTitle, { marginBottom: 12, textAlign: 'center', fontSize: 18, color: '#0D9488' }]}>{currentMentalReset?.title}</Text>
                                    <ScrollView 
                                        ref={teleprompterScrollRef} 
                                        style={{ maxHeight: 110 }} 
                                        showsVerticalScrollIndicator={true} 
                                        nestedScrollEnabled={true}
                                        onContentSizeChange={(w, h) => setTeleprompterContentHeight(h)}
                                    >
                                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                                            <Ionicons name="volume-medium" size={18} color="#0D9488" style={{ marginTop: 2 }} />
                                            <Text style={[styles.stretchAudioText, { flex: 1, lineHeight: 22 }]}>"{currentMentalReset?.audioInfo}"</Text>
                                        </View>
                                    </ScrollView>
                                </>
                            ) : (
                                <>
                                    <Text style={styles.stretchTitle}>Instructions</Text>
                                    <Text style={styles.stretchInstructions}>En position assis ou couché, appuie sur démarrer et suis la voix.</Text>
                                </>
                            )}
                            
                            <View style={{ marginTop: 20, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 12 }}>
                                <View style={styles.timerRow}>
                                    {(!isRunning && isPaused) ? (
                                        <View style={{ flexDirection: 'row', gap: 10, flex: 1 }}>
                                            <Pressable style={[styles.timerBtn, { backgroundColor: '#10B981', flex: 1 }]} onPress={handleResume}>
                                                <Ionicons name="play" size={16} color="#fff" />
                                                <Text style={styles.timerBtnText}>Continuer</Text>
                                            </Pressable>
                                            <Pressable style={[styles.timerBtn, { backgroundColor: '#F59E0B', flex: 1.2 }]} onPress={handleRestartPhase}>
                                                <Ionicons name="refresh" size={16} color="#fff" />
                                                <Text style={styles.timerBtnText}>Reprendre Part</Text>
                                            </Pressable>
                                        </View>
                                    ) : (
                                        <Pressable style={[styles.timerBtn, { backgroundColor: isRunning ? '#FEF3C7' : '#0D9488' }, isRunning && styles.timerBtnActive]} onPress={toggleTimer}>
                                            <Ionicons name={isRunning ? "pause" : (isFinished ? "refresh" : "play")} size={16} color={isRunning ? "#B45309" : "#fff"} />
                                            <Text style={[styles.timerBtnText, isRunning && { color: "#B45309" }]}>
                                                {isRunning ? 'Pause' : (isFinished ? 'Recommencer' : `Démarrer le minuteur (${isMentalReset ? '4:30' : durationMins} min)`)}
                                            </Text>
                                        </Pressable>
                                    )}
                                    <Text style={[styles.timerClock, { marginLeft: 15 }]}>{formatTime(secondsLeft)}</Text>
                                </View>
                            </View>
                        </View>
                    )}
                </View>
            )}

            {isStairs && (
                <View style={[styles.interactiveBox, { marginLeft: 0 }]}>
                    <Text style={styles.choiceTitle}>Qu'avez-vous choisi ?</Text>
                    <View style={styles.choiceRow}>
                        <Pressable 
                            style={[styles.choiceCard, activityChoice === 'stairs' && styles.choiceCardSelected]} 
                            onPress={() => { setActivityChoice('stairs'); setActionDone(true); }}
                        >
                            <Image source={require('../../../assets/hta/stairs.png')} style={styles.choiceImage} />
                            <Text style={styles.choiceLabel}>Escalier</Text>
                            {activityChoice === 'stairs' && <Ionicons name="checkmark-circle" size={24} color="#10B981" style={styles.choiceCheck} />}
                        </Pressable>
                        
                        <Pressable 
                            style={[styles.choiceCard, activityChoice === 'elevator' && styles.choiceCardSelected]} 
                            onPress={() => { setActivityChoice('elevator'); setActionDone(true); }}
                        >
                            <Image source={require('../../../assets/hta/elevator.png')} style={styles.choiceImage} />
                            <Text style={styles.choiceLabel}>Ascenseur</Text>
                            {activityChoice === 'elevator' && <Ionicons name="close-circle" size={24} color="#64748B" style={styles.choiceCheck} />}
                        </Pressable>
                    </View>
                    {activityChoice === 'stairs' && (
                        <Text style={styles.choiceFeedbackStairs}>Excellent choix pour votre cœur ! (+1 point énergie)</Text>
                    )}
                    {activityChoice === 'elevator' && (
                        <Text style={styles.choiceFeedbackElevator}>C'est noté. Demain, essayez de relever le défi des escaliers !</Text>
                    )}
                </View>
            )}

            {isMeditation && (
                <View style={[styles.interactiveBox, { marginLeft: 0 }]}>
                    <View style={styles.timerRow}>
                        {(!isRunning && isPaused) ? (
                            <View style={{ flexDirection: 'row', gap: 10, flex: 1 }}>
                                <Pressable style={[styles.timerBtn, { backgroundColor: '#10B981', flex: 1 }]} onPress={handleResume}>
                                    <Ionicons name="play" size={16} color="#fff" />
                                    <Text style={styles.timerBtnText}>Continuer</Text>
                                </Pressable>
                                <Pressable style={[styles.timerBtn, { backgroundColor: '#F59E0B', flex: 1.2 }]} onPress={handleRestartPhase}>
                                    <Ionicons name="refresh" size={16} color="#fff" />
                                    <Text style={styles.timerBtnText}>Reprendre Part</Text>
                                </Pressable>
                            </View>
                        ) : (
                            <Pressable style={[styles.timerBtn, { backgroundColor: '#10B981' }, isRunning && styles.timerBtnActive]} onPress={toggleTimer}>
                                <Ionicons name={isRunning ? "pause" : (isFinished ? "refresh" : (isMeditation && !mainInstruction.includes('visualisation') ? "leaf" : "play"))} size={16} color={isRunning ? "#B45309" : "#fff"} />
                                <Text style={[styles.timerBtnText, isRunning && { color: "#B45309" }]}>
                                    {isRunning ? 'Pause' : (isFinished ? 'Recommencer' : `Démarrer (${durationMins} min)`)}
                                </Text>
                            </Pressable>
                        )}
                        <Text style={styles.timerClock}>{formatTime(secondsLeft)}</Text>
                    </View>
                    
                    {(isRunning || (secondsLeft < totalSeconds && !isFinished)) && (
                        <View style={styles.stretchGuideBox}>
                            <Text style={[styles.stretchTitle, { marginBottom: 12, textAlign: 'center', fontSize: 18, color: '#10B981' }]}>{currentMeditation.title}</Text>
                            <ScrollView 
                                ref={teleprompterScrollRef} 
                                style={{ maxHeight: 110 }} 
                                showsVerticalScrollIndicator={true} 
                                nestedScrollEnabled={true}
                                onContentSizeChange={(w, h) => setTeleprompterContentHeight(h)}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                                    <Ionicons name="volume-medium" size={18} color="#10B981" style={{ marginTop: 2 }} />
                                    <Text style={[styles.stretchAudioText, { flex: 1, lineHeight: 22 }]}>"{currentMeditation.guide}"</Text>
                                </View>
                            </ScrollView>
                            <Text style={[styles.stretchInstructions, { marginTop: 10, fontSize: 13, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 8 }]}>{currentMeditation.instructions}</Text>
                        </View>
                    )}
                </View>
            )}

            {!isBreathing && isActivity && !isStretching && !isMentalReset && !isStairs && !isMeditation && (
                <View style={styles.interactiveBox}>
                    <View style={styles.timerRow}>
                        <Pressable style={[styles.timerBtn, isRunning && styles.timerBtnActive]} onPress={toggleTimer}>
                            <Ionicons name={isRunning ? "pause" : (isFinished ? "refresh" : "play")} size={16} color={isRunning ? "#B45309" : "#fff"} />
                            <Text style={[styles.timerBtnText, isRunning && { color: "#B45309" }]}>{isRunning ? 'Pause' : (isFinished ? 'Recommencer' : `Démarrer chrono`)}</Text>
                        </Pressable>
                        <Text style={styles.timerClock}>{formatTime(secondsLeft)}</Text>
                    </View>
                </View>
            )}
        </View>
    );
};


export default function HTAProgramDailyModal({ visible, onClose, onDayCompleted }: Props) {
    const [loading, setLoading] = useState(true);
    const [currentDay, setCurrentDay] = useState(1);
    const [isMaintenance, setIsMaintenance] = useState(false);
    const [dayContent, setDayContent] = useState<any | null>(null);

    useEffect(() => {
        if (visible) {
            loadDay();
        }
    }, [visible]);

    const loadDay = async () => {
        setLoading(true);
        const maintenanceActive = await HTAMaintenanceService.isMaintenanceActive();
        setIsMaintenance(maintenanceActive);

        if (maintenanceActive) {
            const mDay = await HTAMaintenanceService.getMaintenanceDay();
            setCurrentDay(mDay);
            setDayContent(HTAMaintenanceService.getDayContent(mDay));
        } else {
            const day = await HTAProgramService.getCurrentDay();
            setCurrentDay(day);
            setDayContent(HTAProgramService.getDayContent(day));
        }
        setLoading(false);
    };

    const handleComplete = async () => {
        if (!isMaintenance) {
            const nextDay = await HTAProgramService.completeDay(currentDay);
            setTimeout(() => {
                onDayCompleted(nextDay);
                onClose();
            }, 300);
        } else {
            const nextDay = await HTAMaintenanceService.completeDay(currentDay);
            setTimeout(() => {
                onDayCompleted(nextDay);
                onClose();
            }, 300);
        }
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} animationType="slide">
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <Pressable onPress={onClose} style={styles.backBtn}>
                        <Ionicons name="close" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={styles.headerTitle}>
                        {isMaintenance ? `Maintenance Jour ${currentDay}` : `Jour ${currentDay} sur 90`}
                    </Text>
                    <View style={{ width: 44 }} />
                </View>

                <View style={styles.progressContainer}>
                    <View style={styles.progressBg}>
                        <View style={[styles.progressFill, { 
                            width: isMaintenance ? `${(currentDay / 30) * 100}%` : `${(currentDay / 90) * 100}%`,
                            backgroundColor: isMaintenance ? '#F59E0B' : '#3B82F6'
                        }]} />
                    </View>
                </View>

                {loading ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color="#3B82F6" />
                    </View>
                ) : dayContent ? (
                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        
                        <View style={styles.heroBox}>
                            <Text style={styles.phaseTitle}>{dayContent.phaseTitle}</Text>
                            <Text style={styles.heroTitle}>🎯 {dayContent.objective}</Text>
                        </View>

                        <Text style={styles.sectionLabel}>TES ACTIONS DU JOUR</Text>
                        <View style={styles.actionsCard}>
                            {dayContent.actions.map((action: string, index: number) => (
                                <ActionItem key={index} actionText={action} actionIndex={index} />
                            ))}
                        </View>

                        <Text style={styles.sectionLabel}>LE MOT DU COACH</Text>
                        <View style={styles.motivationCard}>
                            <Ionicons name="chatbubbles" size={24} color="#F59E0B" />
                            <Text style={styles.motivationText}>"{dayContent.motivation}"</Text>
                        </View>

                        <Text style={styles.sectionLabel}>L'EFFET ATTENDU</Text>
                        <View style={styles.effectCard}>
                            <Ionicons name="trending-down" size={24} color="#10B981" />
                            <Text style={styles.effectText}>{dayContent.effect}</Text>
                        </View>

                        <LinearGradient
                            colors={['#3B82F6', '#2563EB']}
                            style={styles.saveBtnWrapper}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <Pressable style={styles.saveBtn} onPress={handleComplete}>
                                <Ionicons name="checkmark-circle" size={24} color="#fff" />
                                <Text style={styles.saveBtnText}>Valider ma journée</Text>
                            </Pressable>
                        </LinearGradient>

                    </ScrollView>
                ) : (
                    <View style={styles.centerBox}>
                        <Text>Impossible de charger le jour.</Text>
                    </View>
                )}
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
    backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
    progressContainer: { paddingHorizontal: 24, marginBottom: 12 },
    progressBg: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: '#3B82F6', borderRadius: 4 },
    scrollContent: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 10 },
    
    heroBox: { marginBottom: 30, alignItems: 'center' },
    phaseTitle: { fontSize: 13, fontWeight: '800', color: '#64748B', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 },
    heroTitle: { fontSize: 24, fontWeight: '900', color: '#1E3A8A', textAlign: 'center', lineHeight: 32 },
    
    sectionLabel: { fontSize: 13, fontWeight: '800', color: '#64748B', marginBottom: 12, marginTop: 10 },
    
    actionsCard: { backgroundColor: '#fff', borderRadius: 24, padding: 16, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
    
    // Action Item Styles
    actionItemContainer: { marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 16 },
    actionRow: { flexDirection: 'row', alignItems: 'flex-start' },
    actionNumberBox: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginRight: 16, borderWidth: 1, borderColor: '#BFDBFE' },
    actionNumber: { fontSize: 14, fontWeight: '900', color: '#1D4ED8' },
    actionText: { flex: 1, fontSize: 16, fontWeight: '600', color: '#334155', lineHeight: 24, marginTop: 4 },
    
    interactiveBox: { marginLeft: 48, marginTop: 12, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
    
    // BP Input Styles
    bpRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    bpInputWrapper: { alignItems: 'center' },
    bpInput: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 18, fontWeight: '800', width: 64, textAlign: 'center', color: '#0F172A' },
    bpSub: { fontSize: 10, fontWeight: '700', color: '#94A3B8', marginTop: 4 },
    miniBtn: { backgroundColor: '#2563EB', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, flexDirection: 'row', alignItems: 'center', shadowColor: '#2563EB', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2, marginBottom: 16 },
    miniBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
    successBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#DCFCE7', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#A7F3D0' },
    successText: { color: '#065F46', fontWeight: '700', fontSize: 13 },

    // Timer Styles
    timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    timerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#3B82F6', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
    timerBtnActive: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#F59E0B' },
    timerBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
    timerClock: { fontSize: 24, fontWeight: '900', color: '#0F172A', fontVariant: ['tabular-nums'] },
    
    // Breathing UI
    breathingContainer: { alignItems: 'center', marginTop: 24, paddingBottom: 10 },
    breathCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#DBEAFE', borderWidth: 2, borderColor: '#60A5FA', opacity: 0.8 },
    breathPhaseText: { position: 'absolute', top: 20, fontSize: 14, fontWeight: '900', color: '#0F172A' },
    
    // Stretch UI
    stretchGuideBox: { marginTop: 16, backgroundColor: '#F8FAFC', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#E2E8F0' },
    stretchTitle: { fontSize: 18, fontWeight: '900', color: '#4C1D95', marginBottom: 12 },
    stretchInstructions: { fontSize: 16, color: '#334155', lineHeight: 26 },
    stretchAudioText: { fontStyle: 'italic', color: '#6366F1', fontWeight: '600', fontSize: 15 },
    stretchEffectText: { fontSize: 14, fontWeight: '700', color: '#B45309' },

    motivationCard: { flexDirection: 'row', backgroundColor: '#FFFBEB', borderRadius: 20, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: '#FEF3C7', gap: 16, alignItems: 'center' },
    motivationText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#92400E', fontStyle: 'italic', lineHeight: 22 },
    
    effectCard: { flexDirection: 'row', backgroundColor: '#F0FDF4', borderRadius: 20, padding: 20, marginBottom: 30, borderWidth: 1, borderColor: '#DCFCE7', gap: 16, alignItems: 'center' },
    effectText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#166534', lineHeight: 22 },
    
    saveBtnWrapper: { borderRadius: 20, overflow: 'hidden', marginTop: 10, shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
    saveBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingVertical: 20 },
    saveBtnText: { fontSize: 18, fontWeight: '900', color: '#fff' },

    // Choice UI Styles
    choiceTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B', marginBottom: 16, textAlign: 'center' },
    choiceRow: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
    choiceCard: { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 12, alignItems: 'center', borderWidth: 2, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    choiceCardSelected: { borderColor: '#3B82F6', backgroundColor: '#EFF6FF' },
    choiceImage: { width: '100%', height: 100, borderRadius: 12, marginBottom: 8, resizeMode: 'cover' },
    choiceLabel: { fontSize: 14, fontWeight: '800', color: '#334155' },
    choiceCheck: { position: 'absolute', top: 4, right: 4 },
    choiceFeedbackStairs: { marginTop: 12, fontSize: 13, fontWeight: '700', color: '#10B981', textAlign: 'center', backgroundColor: '#DCFCE7', padding: 8, borderRadius: 8 },
    choiceFeedbackElevator: { marginTop: 12, fontSize: 13, fontWeight: '700', color: '#64748B', textAlign: 'center', backgroundColor: '#F1F5F9', padding: 8, borderRadius: 8 }
});
