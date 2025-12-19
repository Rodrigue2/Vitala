import React from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

type Step = 'language' | 'gender' | 'lastName' | 'firstName' | 'dob' | 'height' | 'weight' | 'done';

type Language = { code: string; label: string; flag: string };

const LANGUAGES: Language[] = [
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'pt', label: 'Português', flag: '🇵🇹' },
  { code: 'it', label: 'Italiano', flag: '🇮🇹' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺' },
  { code: 'hi', label: 'हिंदी', flag: '🇮🇳' },
  { code: 'sw', label: 'Kiswahili', flag: '🇹🇿' },
  { code: 'bn', label: 'বাংলা', flag: '🇧🇩' },
  { code: 'fa', label: 'فارسی', flag: '🇮🇷' },
  { code: 'ur', label: 'اردو', flag: '🇵🇰' },
  { code: 'zh', label: '中文', flag: '🇨🇳' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'ko', label: '한국어', flag: '🇰🇷' },
];

const GENDERS = [
  { key: 'male', label: 'Homme' },
  { key: 'female', label: 'Femme' },
  { key: 'other', label: 'Autres' },
];

const itemHeight = 85;
const yearsRange = (() => {
  const cy = new Date().getFullYear();
  const res: number[] = [];
  for (let y = cy; y >= 1930; y--) res.push(y);
  return res;
})();
const months = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

function daysInMonth(year: number, monthIndex0: number) {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export default function SignupScreen() {
  const navigation = useNavigation<any>();
  const [step, setStep] = React.useState<Step>('language');
  const [language, setLanguage] = React.useState<Language | null>(null);
  const [gender, setGender] = React.useState<string | null>(null);
  const [lastName, setLastName] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  // DOB par défaut: aujourd'hui
  const today = React.useMemo(() => new Date(), []);
  const [day, setDay] = React.useState(today.getDate());
  const [month, setMonth] = React.useState(today.getMonth() + 1); // 1-12
  const [year, setYear] = React.useState(today.getFullYear());
  const [heightUnit, setHeightUnit] = React.useState<'cm' | 'in'>('cm');
  const [heightCm, setHeightCm] = React.useState<number>(170);
  const [weightUnit, setWeightUnit] = React.useState<'kg' | 'lb'>('kg');
  const [weightKg, setWeightKg] = React.useState<number>(70);

  // pour les roues
  const dayRef = React.useRef<ScrollView>(null);
  const monthRef = React.useRef<ScrollView>(null);
  const yearRef = React.useRef<ScrollView>(null);

  const maxDay = React.useMemo(() => daysInMonth(year, month - 1), [year, month]);
  React.useEffect(() => {
    if (day > maxDay) setDay(maxDay);
  }, [maxDay]);

  // Callbacks stables pour éviter les re-renders des autres roues
  const onDayIdxChange = React.useCallback((idx: number) => setDay(idx + 1), []);
  const onMonthIdxChange = React.useCallback((idx: number) => setMonth(idx + 1), []);
  const onYearIdxChange = React.useCallback((idx: number) => setYear(yearsRange[idx]), []);

  // no sub-step animation when all wheels are shown together

  const renderHeader = (title: string, subtitle?: string) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );

  const NextGradientButton = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) => (
    <Pressable disabled={disabled} onPress={onPress} style={{ borderRadius: 16, overflow: 'hidden', opacity: disabled ? 0.6 : 1 }}>
      <LinearGradient colors={["#238f89ff", "#034b42ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtn}>
        <Text style={styles.ctaText}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      {step === 'language' && (
        <>
          {renderHeader('Choisissez votre langue', 'Français est recommandé en premier')}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
            <View style={{ gap: 10 }}>
              {LANGUAGES.map((l) => (
                <Pressable
                  key={l.code}
                  onPress={() => { setLanguage(l); setStep('gender'); }}
                  style={[styles.rowCard, { borderColor: language?.code === l.code ? '#039790' : '#E5E7EB' }]}
                >
                  <Text style={styles.flag}>{l.flag}</Text>
                  <Text style={styles.rowCardText}>{l.label}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </>
      )}

      {step === 'gender' && (
        <>
          {renderHeader('Votre genre', 'Sélectionnez une option')}
          <View style={{ gap: 12 }}>
            {GENDERS.map(g => (
              <Pressable
                key={g.key}
                onPress={() => { setGender(g.key); setStep('lastName'); }}
                style={[styles.rowCard, { borderColor: gender === g.key ? '#039790' : '#E5E7EB' }]}
              >
                <Ionicons
                  name={g.key === 'male' ? 'male-outline' : g.key === 'female' ? 'female-outline' : 'male-female-outline'}
                  size={20}
                  color={gender === g.key ? '#039790' : '#6B7280'}
                  style={{ marginRight: 10 }}
                />
                <Text style={styles.rowCardText}>{g.label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {step === 'lastName' && (
        <>
          {renderHeader('Votre nom', 'Entrez votre nom de famille')}
          <TextInput
            value={lastName}
            onChangeText={setLastName}
            placeholder="Nom"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />
          <View style={{ height: 12 }} />
          <NextGradientButton label="Continuer" onPress={() => setStep('firstName')} disabled={!lastName.trim()} />
        </>
      )}

      {step === 'firstName' && (
        <>
          {renderHeader('Votre prénom', 'Entrez votre prénom')}
          <TextInput
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Prénom"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />
          <View style={{ height: 12 }} />
          <NextGradientButton label="Continuer" onPress={() => setStep('dob')} disabled={!firstName.trim()} />
        </>
      )}

      {step === 'dob' && (
        <>
          {renderHeader('Date de naissance', 'Faites rouler pour choisir jour, mois et année')}
          <View style={[styles.wheelsWrap, { justifyContent: 'space-between' }]}>
            <Wheel
              ref={dayRef}
              data={Array.from({ length: maxDay }, (_, i) => (i + 1).toString())}
              selectedIndex={Math.min(day, maxDay) - 1}
              onIndexChange={onDayIdxChange}
              width={Math.max(80, width / 5)}
            />
            <Wheel
              ref={monthRef}
              data={months}
              selectedIndex={month - 1}
              onIndexChange={onMonthIdxChange}
              width={Math.max(140, width / 3)}
            />
            <Wheel
              ref={yearRef}
              data={yearsRange.map(String)}
              selectedIndex={yearsRange.indexOf(year)}
              onIndexChange={onYearIdxChange}
              width={Math.max(90, width / 4.5)}
            />
          </View>
          <View style={{ alignItems: 'center', marginTop: 12 }}>
            <Text style={[styles.subtitle, { fontWeight: '800', color: '#111827' }]}>
              {day} {months[month - 1]} {year}
            </Text>
          </View>
          <View style={{ height: 8 }} />
          <NextGradientButton label="Continuer" onPress={() => setStep('height')} />
        </>
      )}

      {step === 'height' && (
        <>
          {renderHeader('Votre taille', 'Choisissez votre taille')}
          <View style={styles.segmentRow}>
            {(['cm', 'in'] as const).map(u => (
              <Pressable key={u} onPress={() => {
                if (u === heightUnit) return;
                // convertir la valeur actuelle
                if (u === 'cm') {
                  setHeightCm(Math.round(heightCm));
                } else {
                  // rien à convertir en interne, on garde heightCm comme source
                }
                setHeightUnit(u);
              }} style={[styles.segmentBtn, heightUnit === u && styles.segmentBtnActive]}>
                <Text style={[styles.segmentText, heightUnit === u && styles.segmentTextActive]}>{u.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.wheelsWrap}>
            <Wheel
              data={(heightUnit === 'cm'
                ? Array.from({ length: 121 }, (_, i) => (120 + i).toString()) // 120..240
                : Array.from({ length: 71 }, (_, i) => (48 + i).toString()) // 48..118 inches ~ 122..300cm
              )}
              selectedIndex={(heightUnit === 'cm'
                ? Math.max(0, Math.min(240, heightCm)) - 120
                : Math.round(heightCm / 2.54) - 48
              )}
              onIndexChange={(idx) => {
                if (heightUnit === 'cm') {
                  setHeightCm(120 + idx);
                } else {
                  const inches = 48 + idx;
                  setHeightCm(Math.round(inches * 2.54));
                }
              }}
              width={Math.max(120, width / 2.5)}
              getTickType={(i) => {
                if (heightUnit === 'cm') {
                  const v = 120 + i;
                  if (v % 10 === 0) return 'major';
                  if (v % 5 === 0) return 'medium';
                  return 'minor';
                } else {
                  const v = 48 + i; // inches
                  if (v % 12 === 0) return 'major'; // chaque pied
                  if (v % 6 === 0) return 'medium';
                  return 'minor';
                }
              }}
              getTickLabel={(i) => {
                if (heightUnit === 'cm') {
                  const v = 120 + i;
                  return v % 10 === 0 ? String(v) : null;
                } else {
                  const v = 48 + i;
                  if (v % 12 === 0) return `${v/12}\u2032`; // ex: 5′
                  return null;
                }
              }}
            />
          </View>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Text style={styles.subtitle}>
              {heightUnit === 'cm' ? `${heightCm} cm` : `${Math.round(heightCm / 2.54)} in`}
            </Text>
          </View>
          <View style={{ height: 12 }} />
          <NextGradientButton label="Continuer" onPress={() => setStep('weight')} />
        </>
      )}

      {step === 'weight' && (
        <>
          {renderHeader('Votre poids', 'Choisissez votre poids')}
          <View style={styles.segmentRow}>
            {(['kg', 'lb'] as const).map(u => (
              <Pressable key={u} onPress={() => {
                if (u === weightUnit) return;
                if (u === 'kg') {
                  setWeightKg(Math.round(weightKg));
                } else {
                  // conserver la source en kg
                }
                setWeightUnit(u);
              }} style={[styles.segmentBtn, weightUnit === u && styles.segmentBtnActive]}>
                <Text style={[styles.segmentText, weightUnit === u && styles.segmentTextActive]}>{u.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.wheelsWrap}>
            <Wheel
              data={(weightUnit === 'kg'
                ? Array.from({ length: 171 }, (_, i) => (30 + i).toString()) // 30..200
                : Array.from({ length: 301 }, (_, i) => (66 + i).toString()) // 66..366 lb ~ 30..166kg
              )}
              selectedIndex={(weightUnit === 'kg'
                ? Math.max(30, Math.min(200, Math.round(weightKg))) - 30
                : Math.round((weightKg * 2.20462)) - 66
              )}
              onIndexChange={(idx) => {
                if (weightUnit === 'kg') {
                  setWeightKg(30 + idx);
                } else {
                  const lb = 66 + idx;
                  setWeightKg(Math.round(lb / 2.20462));
                }
              }}
              width={Math.max(120, width / 2.5)}
              // Règle et aiguille comme une balance
              getTickType={(i) => {
                if (weightUnit === 'kg') {
                  const v = 30 + i;
                  if (v % 10 === 0) return 'major';
                  if (v % 5 === 0) return 'medium';
                  return 'minor';
                } else {
                  const v = 66 + i; // lb
                  if (v % 20 === 0) return 'major';
                  if (v % 10 === 0) return 'medium';
                  return 'minor';
                }
              }}
              showNeedle
              getTickLabel={(i) => {
                if (weightUnit === 'kg') {
                  const v = 30 + i;
                  return v % 10 === 0 ? String(v) : null;
                } else {
                  const v = 66 + i;
                  return v % 20 === 0 ? String(v) : null;
                }
              }}
            />
          </View>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Text style={styles.subtitle}>
              {weightUnit === 'kg' ? `${weightKg} kg` : `${Math.round(weightKg * 2.20462)} lb`}
            </Text>
          </View>
          <View style={{ height: 12 }} />
          <NextGradientButton label="Terminer" onPress={() => setStep('done')} />
        </>
      )}

      {step === 'done' && (
        <View style={{ flex: 1 }}>
          {renderHeader('Résumé', 'Vérifiez vos informations avant de terminer')}
          <View style={styles.summaryCard}>
            {/* Identité */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryLabelWrap}>
                <Ionicons name="person-outline" size={18} color="#6B7280" style={{ marginRight: 8 }} />
                <Text style={styles.summaryLabel}>Identité</Text>
              </View>
              <Text style={styles.summaryValue}>{firstName || '-'} {lastName || ''}</Text>
            </View>
            <View style={styles.summaryDivider} />

            {/* Langue */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryLabelWrap}>
                <Ionicons name="globe-outline" size={18} color="#6B7280" style={{ marginRight: 8 }} />
                <Text style={styles.summaryLabel}>Langue</Text>
              </View>
              <Text style={styles.summaryValue}>{language?.label || '-'}</Text>
            </View>
            <View style={styles.summaryDivider} />

            {/* Genre */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryLabelWrap}>
                <Ionicons
                  name={gender === 'male' ? 'male-outline' : gender === 'female' ? 'female-outline' : 'male-female-outline'}
                  size={18}
                  color="#6B7280"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.summaryLabel}>Genre</Text>
              </View>
              <Text style={styles.summaryValue}>{GENDERS.find(g=>g.key===gender)?.label || '-'}</Text>
            </View>
            <View style={styles.summaryDivider} />

            {/* Naissance */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryLabelWrap}>
                <Ionicons name="calendar-outline" size={18} color="#6B7280" style={{ marginRight: 8 }} />
                <Text style={styles.summaryLabel}>Naissance</Text>
              </View>
              <Text style={styles.summaryValue}>
                {day} {months[month - 1]} {year}
              </Text>
            </View>
            <View style={styles.summaryDivider} />

            {/* Taille */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryLabelWrap}>
                <Ionicons name="resize-outline" size={18} color="#6B7280" style={{ marginRight: 8 }} />
                <Text style={styles.summaryLabel}>Taille</Text>
              </View>
              <Text style={styles.summaryValue}>
                {heightUnit === 'cm' ? `${heightCm} cm` : `${Math.round(heightCm/2.54)} in`}
                <Text style={styles.summaryAltValue}>
                  {heightUnit === 'cm'
                    ? `  (${Math.floor(Math.round(heightCm/2.54)/12)}′${Math.round(heightCm/2.54)%12}″)`
                    : `  (${Math.round(heightCm)} cm)`}
                </Text>
              </Text>
            </View>
            <View style={styles.summaryDivider} />

            {/* Poids */}
            <View style={styles.summaryRow}>
              <View style={styles.summaryLabelWrap}>
                <Ionicons name="barbell-outline" size={18} color="#6B7280" style={{ marginRight: 8 }} />
                <Text style={styles.summaryLabel}>Poids</Text>
              </View>
              <Text style={styles.summaryValue}>
                {weightUnit === 'kg' ? `${weightKg} kg` : `${Math.round(weightKg * 2.20462)} lb`}
                <Text style={styles.summaryAltValue}>
                  {weightUnit === 'kg' ? `  (${Math.round(weightKg * 2.20462)} lb)` : `  (${weightKg} kg)`}
                </Text>
              </Text>
            </View>
          </View>

          <View style={{ height: 16 }} />
          <NextGradientButton
            label="Terminer"
            onPress={() => {
              // Aller à Home et réinitialiser l'historique pour ne pas revenir à l'inscription
              navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

type WheelProps = {
  data: string[];
  selectedIndex: number;
  onIndexChange: (index: number) => void;
  width?: number;
  // Afficher des traits de règle à gauche (optionnel)
  getTickType?: (index: number) => 'major' | 'medium' | 'minor';
  // Afficher une aiguille rouge sur la ligne de sélection (optionnel)
  showNeedle?: boolean;
  // Libellé facultatif à afficher près des traits (ex: pour weight major ticks)
  getTickLabel?: (index: number) => string | null;
};

const WheelBase = React.forwardRef<ScrollView, WheelProps>(({
  data, selectedIndex, onIndexChange, width = 120, getTickType, showNeedle, getTickLabel
}, ref) => {
  const paddingVertical = (itemHeight * 2);
  const isDraggingRef = React.useRef(false);
  const lastIdxRef = React.useRef(selectedIndex);
  const onEnd = (e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / itemHeight);
    const clamped = Math.max(0, Math.min(idx, data.length - 1));
    lastIdxRef.current = clamped;
    onIndexChange(clamped);
    isDraggingRef.current = false;
  };

  const onScroll = (e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / itemHeight);
    const clamped = Math.max(0, Math.min(idx, data.length - 1));
    if (lastIdxRef.current !== clamped) {
      lastIdxRef.current = clamped;
      onIndexChange(clamped);
    }
  };

  React.useEffect(() => {
    // Scroll to selected index when it changes externally (not while dragging)
    if (!isDraggingRef.current) {
      (ref as any)?.current?.scrollTo?.({ y: selectedIndex * itemHeight, animated: true });
      lastIdxRef.current = selectedIndex;
    }
  }, [selectedIndex]);

  return (
    <View style={[styles.wheelContainer, { width, height: itemHeight * 5 }]}> 
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={itemHeight}
        snapToAlignment="center"
        decelerationRate="fast"
        onMomentumScrollEnd={onEnd}
        onScrollBeginDrag={() => { isDraggingRef.current = true; }}
        onScroll={onScroll}
        removeClippedSubviews
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingVertical }}
      >
        {data.map((label, i) => {
          const tick = getTickType ? getTickType(i) : null;
          const isActive = i === selectedIndex;
          let tickLen = 0;
          if (tick === 'major') tickLen = 24;
          else if (tick === 'medium') tickLen = 16;
          else if (tick === 'minor') tickLen = 10;
          // Style du trait pour l'élément sélectionné: plus long et rouge
          let tickColor = '#9CA3AF';
          let tickThickness = tick ? (tick === 'major' ? 3 : tick === 'medium' ? 2 : 1) : 0;
          if (tick && isActive) {
            tickLen = Math.max(tickLen, 32);
            tickColor = '#EF4444';
            tickThickness = Math.max(tickThickness, 3);
          }
          const sideLabel = getTickLabel ? getTickLabel(i) : null;

          return (
            <View key={i} style={[styles.wheelItem, { height: itemHeight }]}> 
              {tick && (
                <View style={styles.tickWrap}>
                  <View style={[styles.tickLine, { width: tickLen, backgroundColor: tickColor, height: tickThickness }]} />
                </View>
              )}
              {tick === 'major' && sideLabel && (
                <View style={[styles.tickLabelWrap, { left: 8 + tickLen + 6 }]}>
                  <Text style={styles.tickLabelText}>{sideLabel}</Text>
                </View>
              )}
              <Text style={[styles.wheelText, isActive && styles.wheelTextActive]}>{label}</Text>
            </View>
          );
        })}
      </ScrollView>
      {/* Overlays top/bottom fade for effet roue moderne */}
      <LinearGradient colors={[ '#F9FAFB', 'rgba(249,250,251,0)' ]} style={[styles.wheelFadeTop, { pointerEvents: 'none' }]} />
      <LinearGradient colors={[ 'rgba(249,250,251,0)', '#F9FAFB' ]} style={[styles.wheelFadeBottom, { pointerEvents: 'none' }]} />
      {/* bande de sélection centrale */}
      <View style={[styles.wheelHighlight, { top: paddingVertical, height: itemHeight, pointerEvents: 'none' }]} />
      {showNeedle && (
        <View style={[
          styles.wheelNeedle,
          { top: paddingVertical, height: itemHeight, pointerEvents: 'none' }
        ]} />
      )}
    </View>
  );
});

const Wheel = React.memo(WheelBase);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB', paddingHorizontal: 24, paddingTop: 24 },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  exampleImg: { width: '100%', height: 120, marginBottom: 8 },
  rowCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, backgroundColor: '#FFFFFF' },
  flag: { fontSize: 20, marginRight: 12 },
  rowCardText: { fontSize: 16, color: '#111827', fontWeight: '600' },
  input: { backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: '#111827' },
  ctaBtn: { paddingVertical: 14, alignItems: 'center', borderRadius: 16 },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  wheelsWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 4 },
  wheelContainer: { position: 'relative', backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden' },
  wheelItem: { alignItems: 'center', justifyContent: 'center' },
  wheelText: { color: '#6B7280', fontSize: 16 },
  wheelTextActive: { color: '#111827', fontSize: 18, fontWeight: '900' },
  wheelHighlight: { position: 'absolute', left: 0, right: 0, backgroundColor: 'rgba(3,151,144,0.08)', borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: 'rgba(3,151,144,0.35)' },
  wheelFadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: itemHeight * 1.5 },
  wheelFadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: itemHeight * 1.5 },
  tickWrap: { position: 'absolute', left: 8, top: 0, bottom: 0, justifyContent: 'center' },
  tickLine: { height: 2, backgroundColor: '#9CA3AF', borderRadius: 2 },
  wheelNeedle: { position: 'absolute', left: 8 + 36, width: 2, backgroundColor: '#EF4444', borderRadius: 2 },
  tickLabelWrap: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  tickLabelText: { fontSize: 10, color: '#6B7280' },
  segmentRow: { flexDirection: 'row', backgroundColor: '#E5E7EB', borderRadius: 999, padding: 4, alignSelf: 'flex-start', gap: 4, marginTop: 8 },
  segmentBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
  segmentBtnActive: { backgroundColor: '#FFFFFF' },
  segmentText: { color: '#374151', fontWeight: '700' },
  segmentTextActive: { color: '#111827' },
  stepChips: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  stepChip: { backgroundColor: '#E5E7EB', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  stepChipActive: { backgroundColor: '#03979022' },
  stepChipText: { color: '#374151', fontWeight: '700' },
  stepChipTextActive: { color: '#034b42' },
  // Summary styles
  summaryCard: { backgroundColor: '#FFFFFF', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  summaryLabelWrap: { flexDirection: 'row', alignItems: 'center' },
  summaryLabel: { color: '#6B7280', fontSize: 14, fontWeight: '700' },
  summaryValue: { color: '#111827', fontSize: 15, fontWeight: '800' },
  summaryAltValue: { color: '#6B7280', fontSize: 12, fontWeight: '600' },
  summaryDivider: { height: 1, backgroundColor: '#F3F4F6' },
});
