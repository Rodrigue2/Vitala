import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, Dimensions, Animated, Platform, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { InfoModal } from '../components/InfoModal';
import { CGU_TEXT, PRIVACY_TEXT } from '../constants/legalText';
import { createFullPatientProfile, checkIfProfileExists } from '../services/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

type Step = 'gender' | 'fullName' | 'dob' | 'phone' | 'terms' | 'done';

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
  { code: 'ur', label: 'اردu', flag: '🇵🇰' },
  { code: 'zh', label: '中文', flag: '🇨🇳' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'ko', label: '한국어', flag: '🇰🇷' },
];

const GENDERS = [
  { key: 'male', label: 'Homme' },
  { key: 'female', label: 'Femme' },
  { key: 'other', label: 'Autres' },
];

const itemHeight = 70;
const visibleItems = 5;
const labelAreaHeight = 40;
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

function calculateAge(d: number, m: number, y: number) {
  const today = new Date();
  let age = today.getFullYear() - y;
  const mDiff = today.getMonth() + 1 - m;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) {
    age--;
  }
  return age;
}

export default function SignupScreen() {
  const navigation = useNavigation<any>();
  const [step, setStep] = useState<Step>('gender');

  useEffect(() => {
    // L'auto-login est maintenant géré par AuthSelection
    // pour éviter les conflits lors d'une inscription volontaire
  }, []);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Info Modal state
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [infoModalTitle, setInfoModalTitle] = useState('');
  const [infoModalContent, setInfoModalContent] = useState('');

  const [language, setLanguage] = useState<Language | null>(null);
  const [gender, setGender] = useState<string | null>(null);
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');

  const today = useMemo(() => new Date(), []);
  const [day, setDay] = useState(today.getDate());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [heightUnit, setHeightUnit] = useState<'cm' | 'in'>('cm');
  const [heightCm, setHeightCm] = useState<number>(170);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [weightKg, setWeightKg] = useState<number>(70);
  const [phone, setPhone] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const dayRef = useRef<ScrollView>(null);
  const monthRef = useRef<ScrollView>(null);
  const yearRef = useRef<ScrollView>(null);

  const maxDay = useMemo(() => daysInMonth(year, month - 1), [year, month]);

  useEffect(() => {
    if (day > maxDay) setDay(maxDay);
  }, [maxDay]);

  const onDayIdxChange = useCallback((idx: number) => setDay(idx + 1), []);
  const onMonthIdxChange = useCallback((idx: number) => setMonth(idx + 1), []);
  const onYearIdxChange = useCallback((idx: number) => setYear(yearsRange[idx]), []);

  const ageText = useMemo(() => {
    const age = calculateAge(day, month, year);
    return age > 0 ? `${age} ans` : age === 0 ? 'Nouveau-né' : '-';
  }, [day, month, year]);

  const renderHeader = (title: string, subtitle?: string) => (
    <View style={{ marginBottom: 20, paddingHorizontal: 24 }}>
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );

  const NextGradientButton = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) => (
    <View style={{ paddingHorizontal: 24, marginTop: 10, paddingBottom: 20 }}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          {
            borderRadius: 22,
            overflow: 'hidden',
            opacity: disabled ? 0.4 : (pressed ? 0.9 : 1),
            shadowColor: '#039790',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.25,
            shadowRadius: 15,
            elevation: 5
          }
        ]}
      >
        <LinearGradient
          colors={['#039790', '#02665E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ctaBtn}
        >
          <Text style={styles.ctaText}>{label}</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFF" />
        </LinearGradient>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        {step === 'gender' && (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 0.4 }} />
            {renderHeader('Sexe', 'Ces informations aident Vitalia à être plus précis')}
            <View style={{ gap: 16, paddingHorizontal: 24 }}>
              {GENDERS.filter(g => g.key !== 'other').map(g => (
                <Pressable
                  key={g.key}
                  onPress={() => {
                    setGender(g.key);
                    setStep(isEditing ? 'done' : 'fullName');
                  }}
                  style={[
                    styles.genderCard,
                    { backgroundColor: gender === g.key ? '#F0FDFA' : 'rgba(255,255,255,0.7)' }
                  ]}
                >
                  <View style={[styles.genderIconCircle, { backgroundColor: gender === g.key ? '#03979015' : '#F8FAFC' }]}>
                    <Ionicons
                      name={g.key === 'male' ? 'male' : 'female'}
                      size={28}
                      color={gender === g.key ? '#039790' : '#64748B'}
                    />
                  </View>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[styles.genderLabel, gender === g.key && { color: '#1E293B' }, { textAlign: 'center' }]}>{g.label}</Text>
                    <Text style={[styles.genderSubLabel, { textAlign: 'center' }]}>
                      {g.key === 'male' ? 'Profil masculin' : 'Profil féminin'}
                    </Text>
                  </View>
                  {gender === g.key && (
                    <View style={styles.selectionIndicator}>
                      <Ionicons name="checkmark-circle" size={24} color="#039790" />
                    </View>
                  )}
                  <Ionicons
                    name={g.key === 'male' ? 'male' : 'female'}
                    size={140}
                    color={gender === g.key ? '#039790' : '#64748B'}
                    style={{ position: 'absolute', right: -20, bottom: -30, opacity: 0.05 }}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {step === 'fullName' && (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }} />
            {renderHeader('Nom et Prénoms', 'Entrez votre identité complète')}
            <View style={{ paddingHorizontal: 24, gap: 20 }}>
              <View>
                <Text style={styles.label}>Nom de famille</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    value={lastName}
                    onChangeText={setLastName}
                    placeholder="Ex: Kouassi"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                    autoFocus
                  />
                </View>
              </View>
              <View>
                <Text style={styles.label}>Prénoms</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="Ex: Jean"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              </View>
            </View>
            <View style={{ flex: 1 }} />
            <NextGradientButton
              label="Continuer"
              onPress={() => { setStep(isEditing ? 'done' : 'dob'); }}
              disabled={!lastName.trim() || !firstName.trim()}
            />
          </View>
        )}

        {step === 'dob' && (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 0.8 }} />
            {renderHeader('Naissance', 'Indiquez votre date de naissance')}

            <View style={styles.pickerTitleContainer}>
              <View style={styles.proDateBadge}>
                <Text style={styles.proDateDayMonth}>{day} {months[month - 1]}</Text>
                <View style={styles.proDateYearBadge}>
                  <Text style={styles.proDateYearText}>{year}</Text>
                </View>
              </View>
              <View style={styles.ageBadge}>
                <Ionicons name="fitness-outline" size={14} color="#039790" />
                <Text style={styles.ageBadgeText}>{ageText}</Text>
              </View>
            </View>

            <View style={styles.proPickerContainer}>
              <View style={styles.proPickerGlass}>
                <Wheel
                  ref={dayRef}
                  data={Array.from({ length: maxDay }, (_, i) => (i + 1).toString().padStart(2, '0'))}
                  selectedIndex={Math.min(day, maxDay) - 1}
                  onIndexChange={onDayIdxChange}
                  width={70}
                  label="Jour"
                />
                <View style={styles.proPickerDivider} />
                <Wheel
                  ref={monthRef}
                  data={months.map(m => m.substring(0, 3).toUpperCase())}
                  selectedIndex={month - 1}
                  onIndexChange={onMonthIdxChange}
                  width={100}
                  label="Mois"
                />
                <View style={styles.proPickerDivider} />
                <Wheel
                  ref={yearRef}
                  data={yearsRange.map(String)}
                  selectedIndex={yearsRange.indexOf(year)}
                  onIndexChange={onYearIdxChange}
                  width={90}
                  label="Année"
                />
              </View>
            </View>

            <View style={{ flex: 1 }} />
            <NextGradientButton label="Continuer" onPress={() => { setStep(isEditing ? 'done' : 'phone'); }} />
          </View>
        )}

        {step === 'phone' && (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }} />
            {renderHeader('Téléphone', 'Votre numéro pour sécuriser votre compte')}
            <View style={{ paddingHorizontal: 24 }}>
              <View style={styles.inputWrapper}>
                <Ionicons name="call-outline" size={24} color="#039790" />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="00 00 00 00 00"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  keyboardType="phone-pad"
                  autoFocus
                />
              </View>
            </View>
            <View style={{ flex: 1 }} />
            <NextGradientButton
              label="Continuer"
              onPress={() => { setStep(isEditing ? 'done' : 'terms'); }}
              disabled={phone.length < 8}
            />
          </View>
        )}

        {step === 'terms' && (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 0.5 }} />
            {renderHeader('Conditions', 'Dernière étape avant de commencer')}
            <View style={{ paddingHorizontal: 24 }}>
              <View style={styles.termsCard}>
                <Pressable
                  style={styles.checkboxRow}
                  onPress={() => setTermsAccepted(!termsAccepted)}
                >
                  <View style={[styles.checkbox, termsAccepted && styles.checkboxActive]}>
                    {termsAccepted && <Ionicons name="checkmark" size={16} color="#FFF" />}
                  </View>
                  <Text style={styles.termsText}>
                    J’accepte les Conditions d’utilisation et la Politique de confidentialité
                  </Text>
                </Pressable>

                <View style={styles.linksContainer}>
                  <TouchableOpacity
                    style={styles.linkBtn}
                    onPress={() => {
                      setInfoModalTitle('Conditions d’utilisation');
                      setInfoModalContent(CGU_TEXT);
                      setInfoModalVisible(true);
                    }}
                  >
                    <Ionicons name="document-text-outline" size={20} color="#039790" />
                    <Text style={styles.linkText}>Conditions d’utilisation</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.linkBtn}
                    onPress={() => {
                      setInfoModalTitle('Politique de confidentialité');
                      setInfoModalContent(PRIVACY_TEXT);
                      setInfoModalVisible(true);
                    }}
                  >
                    <Ionicons name="shield-checkmark-outline" size={20} color="#039790" />
                    <Text style={styles.linkText}>Politique de confidentialité</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <View style={{ flex: 1 }} />
            <NextGradientButton
              label="Accepter et Continuer"
              onPress={() => setStep('done')}
              disabled={!termsAccepted}
            />
          </View>
        )}

        {step === 'done' && (
          <View style={{ flex: 1, paddingHorizontal: 24 }}>
            <View style={{ flex: 1 }} />
            {renderHeader('Félicitations', 'Votre profil est prêt. Bienvenue sur Vitalia !')}
            <View style={styles.summaryCard}>
              <Ionicons
                name="sparkles"
                size={220}
                color="#039790"
                style={{ position: 'absolute', right: -40, bottom: -60, opacity: 0.04 }}
              />
              <Pressable
                onPress={() => { setIsEditing(true); setStep('gender'); }}
                style={({ pressed }) => [styles.summaryRow, pressed && { backgroundColor: 'rgba(0,0,0,0.02)' }]}
              >
                <View style={styles.summaryLabelWrap}>
                  <View style={styles.summaryIconBox}>
                    <Ionicons name="male-female" size={16} color="#039790" />
                  </View>
                  <Text style={styles.summaryLabel}>Sexe</Text>
                </View>
                <Text style={styles.summaryValue}>{gender === 'male' ? 'Homme' : 'Femme'}</Text>
                <Ionicons name="chevron-forward" size={14} color="#CBD5E1" style={{ marginLeft: 8 }} />
              </Pressable>
              <View style={styles.summaryDivider} />

              <Pressable
                onPress={() => { setIsEditing(true); setStep('fullName'); }}
                style={({ pressed }) => [styles.summaryRow, pressed && { backgroundColor: 'rgba(0,0,0,0.02)' }]}
              >
                <View style={styles.summaryLabelWrap}>
                  <View style={styles.summaryIconBox}>
                    <Ionicons name="person" size={16} color="#039790" />
                  </View>
                  <Text style={styles.summaryLabel}>Identité</Text>
                </View>
                <Text style={styles.summaryValue}>{lastName} {firstName}</Text>
                <Ionicons name="chevron-forward" size={14} color="#CBD5E1" style={{ marginLeft: 8 }} />
              </Pressable>
              <View style={styles.summaryDivider} />

              <Pressable
                onPress={() => { setIsEditing(true); setStep('dob'); }}
                style={({ pressed }) => [styles.summaryRow, pressed && { backgroundColor: 'rgba(0,0,0,0.02)' }]}
              >
                <View style={styles.summaryLabelWrap}>
                  <View style={styles.summaryIconBox}>
                    <Ionicons name="calendar" size={16} color="#039790" />
                  </View>
                  <Text style={styles.summaryLabel}>Âge</Text>
                </View>
                <Text style={styles.summaryValue}>{calculateAge(day, month, year)} ans</Text>
                <Ionicons name="chevron-forward" size={14} color="#CBD5E1" style={{ marginLeft: 8 }} />
              </Pressable>
              <View style={styles.summaryDivider} />

              <Pressable
                onPress={() => { setIsEditing(true); setStep('phone'); }}
                style={({ pressed }) => [styles.summaryRow, pressed && { backgroundColor: 'rgba(0,0,0,0.02)' }]}
              >
                <View style={styles.summaryLabelWrap}>
                  <View style={styles.summaryIconBox}>
                    <Ionicons name="call" size={16} color="#039790" />
                  </View>
                  <Text style={styles.summaryLabel}>Téléphone</Text>
                </View>
                <Text style={styles.summaryValue}>{phone}</Text>
                <Ionicons name="chevron-forward" size={14} color="#CBD5E1" style={{ marginLeft: 8 }} />
              </Pressable>
            </View>

            <View style={{ flex: 1 }} />
            <Pressable
              disabled={isSaving}
              onPress={async () => {
                if (isSaving) return;
                setIsSaving(true);
                const profile = {
                  nom: lastName,
                  prenom: firstName,
                  age: calculateAge(day, month, year),
                  poids: weightKg,
                  taille: heightCm,
                  sexe: gender === 'male' ? 'Masculin' : gender === 'female' ? 'Féminin' : 'Autre',
                  isComplete: true
                };

                try {
                  const dob = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

                  await createFullPatientProfile({
                    nom: lastName,
                    prenom: firstName,
                    sexe: profile.sexe,
                    telephone: phone,
                    date_de_naissance: dob,
                    age: profile.age,
                    poids: weightKg,
                    taille: heightCm,
                    langue: 'fr'
                  });
                  await AsyncStorage.setItem('user_profile_complete', 'true');
                  await AsyncStorage.setItem('user_profile_local', JSON.stringify(profile));
                  navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
                } catch (error) {
                  console.error("Error saving profile:", error);
                  setIsSaving(false);
                  Alert.alert("Erreur", "Une erreur est survenue lors de l'enregistrement du profil.");
                }
              }}
              style={({ pressed }) => [{
                borderRadius: 100,
                overflow: 'hidden',
                opacity: pressed ? 0.9 : 1,
                shadowColor: '#039790',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.3,
                shadowRadius: 18,
                elevation: 10,
                marginBottom: 20
              }]}
            >
              <LinearGradient
                colors={['#039790', '#02665E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaBtn}
              >
                <Text style={styles.ctaText}>{isSaving ? 'Enregistrement...' : "Démarrer l'expérience"}</Text>
                <Ionicons name={isSaving ? "sync-outline" : "rocket-sharp"} size={20} color="#FFF" />
              </LinearGradient>
            </Pressable>
          </View>
        )
        }
      </SafeAreaView >

      <InfoModal
        visible={infoModalVisible}
        onClose={() => setInfoModalVisible(false)}
        title={infoModalTitle}
        content={infoModalContent}
      />
    </View >
  );
}

type WheelProps = {
  data: string[];
  selectedIndex: number;
  onIndexChange: (index: number) => void;
  width?: number;
  label?: string;
  showNeedle?: boolean;
};

const Wheel = React.memo(React.forwardRef<ScrollView, WheelProps>(({
  data,
  selectedIndex,
  onIndexChange,
  width = 100,
  label
}, ref) => {
  const scrollY = useRef(new Animated.Value(selectedIndex * itemHeight)).current;
  const isDraggingRef = useRef(false);
  const internalRef = useRef<ScrollView>(null);
  const scrollRef = (ref as React.RefObject<ScrollView>) || internalRef;

  useEffect(() => {
    if (!isDraggingRef.current) {
      scrollRef.current?.scrollTo({ y: selectedIndex * itemHeight, animated: true });
    }
  }, [selectedIndex]);

  return (
    <View style={{ width, height: itemHeight * visibleItems + labelAreaHeight, alignItems: 'center' }}>
      <View style={{ height: labelAreaHeight, justifyContent: 'center', alignItems: 'center' }}>
        {!!label && <Text style={styles.proPickerLabel}>{label}</Text>}
      </View>
      <View style={{ height: itemHeight * visibleItems, width: '100%', position: 'relative' }}>
        <View style={styles.proPickerHighlight} pointerEvents="none" />
        <Animated.ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={itemHeight}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => { isDraggingRef.current = true; }}
          onMomentumScrollEnd={(e) => {
            isDraggingRef.current = false;
            const y = e.nativeEvent.contentOffset.y;
            const idx = Math.round(y / itemHeight);
            onIndexChange(Math.max(0, Math.min(idx, data.length - 1)));
          }}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          contentContainerStyle={{
            paddingVertical: itemHeight * (visibleItems / 2 - 0.5),
          }}
        >
          {data.map((item, index) => {
            const inputRange = [
              (index - 2) * itemHeight,
              (index - 1) * itemHeight,
              index * itemHeight,
              (index + 1) * itemHeight,
              (index + 2) * itemHeight,
            ];

            const scale = scrollY.interpolate({
              inputRange,
              outputRange: [0.7, 0.9, 1.2, 0.9, 0.7],
              extrapolate: 'clamp',
            });

            const opacity = scrollY.interpolate({
              inputRange,
              outputRange: [0.2, 0.5, 1, 0.5, 0.2],
              extrapolate: 'clamp',
            });

            const rotateX = scrollY.interpolate({
              inputRange,
              outputRange: ['45deg', '25deg', '0deg', '-25deg', '-45deg'],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={index}
                style={[
                  styles.proWheelItem,
                  {
                    opacity,
                    transform: [{ scale }, { rotateX }],
                  },
                ]}
              >
                <Text style={styles.proWheelText}>{item}</Text>
              </Animated.View>
            );
          })}
        </Animated.ScrollView>
      </View>
    </View>
  );
}));

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    position: 'relative'
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0F172A',
    lineHeight: 38,
    letterSpacing: -0.5,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 24,
    marginTop: 6,
    textAlign: 'center'
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
    textAlign: 'center'
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 10
  },
  langCard: {
    width: (width - 52) / 2,
    aspectRatio: 0.95,
    borderRadius: 30,
    borderWidth: 1.5,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  flagCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  flagLarge: { fontSize: 30 },
  langLabel: { fontSize: 14, fontWeight: '800', color: '#475569', textAlign: 'center' },
  selectionDot: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: '#039790',
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF'
  },
  genderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden'
  },
  genderIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16
  },
  genderLabel: { fontSize: 18, fontWeight: '800', color: '#475569' },
  genderSubLabel: { fontSize: 14, color: '#94A3B8', fontWeight: '500', marginTop: 3 },
  selectionIndicator: { marginLeft: 10 },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 22,
    fontSize: 20,
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'center'
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    borderRadius: 24,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  ctaBtn: {
    paddingVertical: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: 100
  },
  ctaText: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: 1.5 },

  // Pro Pickers
  proPickerContainer: {
    height: itemHeight * visibleItems,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  proPickerGlass: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 32,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 5,
  },
  proPickerHighlight: {
    position: 'absolute',
    left: 2,
    right: 2,
    top: itemHeight * 2,
    height: itemHeight,
    backgroundColor: 'rgba(3, 151, 144, 0.08)',
    borderRadius: 14,
  },
  proPickerDivider: {
    width: 1,
    height: '40%',
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginTop: labelAreaHeight / 2 + 10,
    alignSelf: 'center'
  },
  proWheelItem: {
    height: itemHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  proWheelText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
  },
  proPickerLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  pickerTitleContainer: {
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 15
  },
  proDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
  },
  proDateDayMonth: {
    fontSize: 18,
    fontWeight: '800',
    color: '#039790',
    marginRight: 12
  },
  proDateYearBadge: {
    backgroundColor: '#039790',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  proDateYearText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '900'
  },
  ageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ageBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#039790'
  },
  proValuePreview: {
    fontSize: 48,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -1
  },
  proValueUnit: {
    fontSize: 20,
    color: '#94A3B8',
    fontWeight: '600'
  },

  segmentRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 24,
    padding: 6,
    alignSelf: 'center',
    gap: 8,
    marginBottom: 20
  },
  segmentBtn: {
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 18
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3
  },
  segmentText: {
    color: '#94A3B8',
    fontWeight: '700',
    fontSize: 14
  },
  segmentTextActive: {
    color: '#0F172A'
  },
  summaryCard: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 35,
    padding: 24,
    shadowColor: '#039790',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 5
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16
  },
  summaryLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  summaryIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  summaryLabel: {
    color: '#64748B',
    fontSize: 15,
    fontWeight: '700'
  },
  summaryValue: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '900'
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginHorizontal: 10
  },
  flagSmall: {
    fontSize: 18,
  },
  // Terms Styles
  termsCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 20,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#039790',
    justifyContent: 'center',
    alignItems: 'center'
  },
  checkboxActive: {
    backgroundColor: '#039790'
  },
  termsText: {
    flex: 1,
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 20,
    fontWeight: '600'
  },
  linksContainer: {
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 15
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  linkText: {
    fontSize: 14,
    color: '#039790',
    fontWeight: '700',
    textDecorationLine: 'underline'
  }
});
