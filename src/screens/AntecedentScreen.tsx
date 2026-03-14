import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Animated, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { LinearGradient } from 'expo-linear-gradient';
import { saveAntecedent, getAntecedents, AntecedentItem } from '../services/database';

// ──────────────────────────────────────────────
// Data
// ──────────────────────────────────────────────

const PERSONAL_DISEASES = [
  { id: 'hta', label: 'Hypertension artérielle', icon: 'heart-outline' },
  { id: 'diabete', label: 'Diabète', icon: 'water-outline' },
  { id: 'cardiaque', label: 'Maladie cardiaque', icon: 'pulse-outline' },
  { id: 'asthme', label: 'Asthme / maladie respiratoire', icon: 'thunderstorm-outline' },
  { id: 'renale', label: 'Insuffisance rénale', icon: 'flask-outline' },
  { id: 'avc', label: 'AVC', icon: 'flash-outline' },
  { id: 'cancer', label: 'Cancer', icon: 'ribbon-outline' },
];

const FAMILY_DISEASES = [
  { id: 'f_hta', label: 'Hypertension', icon: 'heart' },
  { id: 'f_diabete', label: 'Diabète', icon: 'water' },
  { id: 'f_cardio', label: 'Maladies cardiovasculaires', icon: 'pulse' },
  { id: 'f_cancer', label: 'Cancer', icon: 'ribbon' },
  { id: 'f_obesite', label: 'Obésité sévère', icon: 'person' },
];

const ALLERGIES_LIST = [
  { id: 'al_gluten', label: 'Gluten', icon: 'nutrition-outline' },
  { id: 'al_crustaces', label: 'Crustacés', icon: 'fish-outline' },
  { id: 'al_oeufs', label: 'Œufs', icon: 'egg-outline' },
  { id: 'al_poissons', label: 'Poissons', icon: 'water-outline' },
  { id: 'al_arachide', label: 'Arachide', icon: 'leaf-outline' },
  { id: 'al_soja', label: 'Soja', icon: 'leaf-outline' },
  { id: 'al_lait', label: 'Lait', icon: 'water-outline' },
  { id: 'al_fruits_coques', label: 'Fruits à coque', icon: 'nutrition-outline' },
  { id: 'al_celeri', label: 'Céleri', icon: 'leaf-outline' },
  { id: 'al_moutarde', label: 'Moutarde', icon: 'flask-outline' },
  { id: 'al_sesame', label: 'Sésame', icon: 'leaf-outline' },
  { id: 'al_sulfite', label: 'Sulfite', icon: 'flask-outline' },
  { id: 'al_lupin', label: 'Lupin', icon: 'leaf-outline' },
  { id: 'al_mollusque', label: 'Mollusque', icon: 'fish-outline' },
  { id: 'al_multiples', label: 'Contient multiples allergènes', icon: 'warning-outline' },
];

const CATEGORIES = [
  { id: 'Maladie', label: 'Maladie', icon: 'heart', color: '#EF4444', bg: '#FEF2F2' },
  { id: 'Allergie', label: 'Allergie', icon: 'alert-circle', color: '#F97316', bg: '#FFF7ED' },
  { id: 'Chirurgie', label: 'Chirurgie', icon: 'cut', color: '#3B82F6', bg: '#EFF6FF' },
  { id: 'Familial', label: 'Familial', icon: 'people', color: '#0D9488', bg: '#F0FDFA' },
];

// ──────────────────────────────────────────────
// Main Component
// ──────────────────────────────────────────────

export default function AntecedentScreen() {
  const navigation = useNavigation<any>();

  // UI state
  const [isAdding, setIsAdding] = useState(false);
  const [activeTab, setActiveTab] = useState<'Tous' | 'Allergie' | 'Chirurgie' | 'Familial' | 'Maladie'>('Tous');
  const [step, setStep] = useState<number>(0); // 0=choose category, 1=perso diseases, 2=family, 3=activity, 4=free form

  // Data
  const [antecedents, setAntecedents] = useState<AntecedentItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Form: category choice
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Form: personal diseases (step 1 - for Maladie)
  const [personalSelections, setPersonalSelections] = useState<Record<string, { selected: boolean, duration: string, followsUp: string }>>({});

  // Form: family diseases (step 2 - for Familial)
  const [familySelections, setFamilySelections] = useState<Record<string, boolean>>({});

  // Form: allergies (step 3 - for Allergie)
  const [allergySelections, setAllergySelections] = useState<Record<string, boolean>>({});

  // Form: free entry (for Chirurgie)
  const [freeName, setFreeName] = useState('');
  const [freeDetail, setFreeDetail] = useState('');
  const [freeDate, setFreeDate] = useState('');

  // ────────────────────────────────────────────
  // Load history on mount
  // ────────────────────────────────────────────
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const data = await getAntecedents();
    setAntecedents(data);
  };

  // ────────────────────────────────────────────
  // Filtering
  // ────────────────────────────────────────────
  const filtered = activeTab === 'Tous'
    ? antecedents
    : antecedents.filter(a => a.categorie === activeTab);

  // ────────────────────────────────────────────
  // Form handlers
  // ────────────────────────────────────────────
  const resetForm = () => {
    setStep(0);
    setSelectedCategory('');
    setPersonalSelections({});
    setFamilySelections({});
    setAllergySelections({});
    setFreeName('');
    setFreeDetail('');
    setFreeDate('');
  };

  const openForm = () => {
    resetForm();
    setIsAdding(true);
  };

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === 'Maladie') setStep(1);
    else if (cat === 'Familial') setStep(2);
    else if (cat === 'Allergie') setStep(3);
    else setStep(4); // Chirurgie → free form
  };

  const togglePersonal = (id: string) => {
    setPersonalSelections(prev => ({
      ...prev,
      [id]: {
        selected: !prev[id]?.selected,
        duration: prev[id]?.duration || '',
        followsUp: prev[id]?.followsUp || ''
      }
    }));
  };

  const updatePersonalDetail = (id: string, key: 'duration' | 'followsUp', value: string) => {
    setPersonalSelections(prev => ({
      ...prev,
      [id]: { ...prev[id], [key]: value }
    }));
  };

  // ────────────────────────────────────────────
  // Save handlers
  // ────────────────────────────────────────────
  const handleSaveMaladie = async () => {
    setLoading(true);
    const selected = PERSONAL_DISEASES.filter(d => personalSelections[d.id]?.selected);
    for (const d of selected) {
      const sel = personalSelections[d.id];
      await saveAntecedent({
        categorie: 'Maladie',
        nom: d.label,
        detail: sel.duration ? `Depuis ${sel.duration}` : '',
        suivi: sel.followsUp || ''
      });
      console.log('✅ Savaged disease:', d.label);
    }
    await loadHistory();
    setLoading(false);
    setIsAdding(false);
    Alert.alert('Succès', 'Vos antécédents personnels ont été enregistrés.');
  };

  const handleSaveFamilial = async () => {
    setLoading(true);
    const selected = FAMILY_DISEASES.filter(d => familySelections[d.id]);
    for (const d of selected) {
      await saveAntecedent({ categorie: 'Familial', nom: d.label, detail: '' });
      console.log('✅ Savaged family history:', d.label);
    }
    await loadHistory();
    setLoading(false);
    setIsAdding(false);
    Alert.alert('Succès', 'Les antécédents familiaux ont été enregistrés.');
  };

  const handleSaveAllergie = async () => {
    setLoading(true);
    const selected = ALLERGIES_LIST.filter(d => allergySelections[d.id]);

    if (selected.length === 0) {
      setLoading(false);
      Alert.alert('Information', 'Veuillez sélectionner au moins une allergie.');
      return;
    }

    for (const d of selected) {
      await saveAntecedent({ categorie: 'Allergie', nom: d.label, detail: '' });
      console.log('✅ Savaged allergy:', d.label);
    }

    await loadHistory();
    setLoading(false);
    setIsAdding(false);
    Alert.alert('Succès', 'Vos allergies ont été enregistrées.');
  };

  const handleSaveFree = async () => {
    if (!freeName.trim()) {
      Alert.alert('Champ requis', 'Veuillez saisir un nom.');
      return;
    }
    setLoading(true);
    await saveAntecedent({
      categorie: selectedCategory,
      nom: freeName.trim(),
      detail: freeDetail.trim() + (freeDate ? ` (${freeDate})` : '')
    });
    console.log('✅ Savaged entry:', freeName);
    await loadHistory();
    setLoading(false);
    setIsAdding(false);
    Alert.alert('Succès', 'L\'antécédent a été enregistré.');
  };

  const handleTerminer = () => {
    if (step === 1) handleSaveMaladie();
    else if (step === 2) handleSaveFamilial();
    else if (step === 3) handleSaveAllergie();
    else if (step === 4) handleSaveFree();
    else setIsAdding(false);
  };

  // ────────────────────────────────────────────
  // Renderers
  // ────────────────────────────────────────────
  const getCategoryStyle = (cat: string) => CATEGORIES.find(c => c.id === cat) || CATEGORIES[0];

  const renderHeader = () => (
    <View style={styles.headerRow}>
      <Pressable onPress={() => isAdding ? setIsAdding(false) : navigation.goBack()} style={styles.backButton}>
        <Ionicons name="arrow-back" size={24} color="#1E293B" />
      </Pressable>
      <View style={{ marginLeft: 16 }}>
        <Text style={styles.title}>Vitalia Health</Text>
        <Text style={styles.subtitle}>{isAdding ? 'Saisie d\'antécédent' : 'Antécédents & Historique'}</Text>
      </View>
    </View>
  );

  // ── LIST VIEW ──
  const renderListView = () => (
    <View style={{ flex: 1 }}>
      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={{ paddingHorizontal: 24 }}>
        {['Tous', 'Maladie', 'Allergie', 'Chirurgie', 'Familial'].map(tab => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab as any)}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.listContainer}>
        {filtered.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Aucun antécédent enregistré</Text>
            <Text style={styles.emptySubText}>Appuyez sur le bouton ci-dessous pour en ajouter.</Text>
          </View>
        )}

        {filtered.map((item, idx) => {
          const cat = getCategoryStyle(item.categorie);
          return (
            <View key={item.id || idx} style={styles.recordCard}>
              <View style={[styles.iconBox, { backgroundColor: cat.bg }]}>
                <Ionicons name={cat.icon as any} size={24} color={cat.color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[styles.cardCategory, { color: cat.color }]}>{item.categorie.toUpperCase()}</Text>
                  {item.date_heure && (
                    <Text style={styles.cardDate}>
                      {new Date(item.date_heure).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </Text>
                  )}
                </View>
                <Text style={styles.cardRecordTitle}>{item.nom}</Text>
                {!!item.detail && <Text style={styles.cardRecordDetail}>{item.detail}</Text>}
                {!!item.suivi && (
                  <View style={styles.suiviBadge}>
                    <Ionicons name={item.suivi === 'Oui' ? 'checkmark-circle' : 'close-circle'} size={13} color={item.suivi === 'Oui' ? '#059669' : '#DC2626'} />
                    <Text style={[styles.suiviText, { color: item.suivi === 'Oui' ? '#059669' : '#DC2626' }]}>
                      Suivi: {item.suivi}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}

        <Pressable style={styles.addBtn} onPress={openForm}>
          <Ionicons name="add-circle-outline" size={24} color="#039790" />
          <Text style={styles.addBtnText}>Ajouter un antécédent</Text>
        </Pressable>
      </ScrollView>
    </View>
  );

  // ── STEP 0: Choose category ──
  const renderStepCategory = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.headerAccent} />
        <Text style={styles.sectionTitle}>Quel type d'antécédent ?</Text>
      </View>
      <Text style={styles.sectionIntro}>Sélectionnez une catégorie pour documenter votre profil santé avec précision.</Text>

      <View style={styles.catGrid}>
        {CATEGORIES.map(cat => (
          <Pressable
            key={cat.id}
            onPress={() => handleCategorySelect(cat.id)}
            style={({ pressed }) => [
              styles.catCard,
              { transform: [{ scale: pressed ? 0.98 : 1 }] }
            ]}
          >
            <LinearGradient
              colors={[cat.bg, '#FFFFFF']}
              style={styles.catGradient}
            >
              <View style={[styles.catIconBox, { backgroundColor: '#FFFFFF', shadowColor: cat.color, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 }]}>
                <Ionicons name={cat.icon as any} size={30} color={cat.color} />
              </View>
              <Text style={[styles.catLabel, { color: '#0F172A' }]}>{cat.label}</Text>
              <View style={[styles.catBadge, { backgroundColor: cat.color + '15' }]}>
                <Ionicons name="add" size={14} color={cat.color} />
                <Text style={[styles.catBadgeText, { color: cat.color }]}>Ajouter</Text>
              </View>
            </LinearGradient>
          </Pressable>
        ))}
      </View>
    </View>
  );

  // ── STEP 1: Personal diseases ──
  const renderStep1 = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionEmoji}>❤️</Text>
        <Text style={styles.sectionTitle}>Antécédents personnels</Text>
      </View>
      <Text style={styles.sectionIntro}>As-tu déjà été diagnostiqué(e) avec :</Text>
      <View style={styles.formList}>
        {PERSONAL_DISEASES.map(disease => (
          <View key={disease.id} style={styles.diseaseItemWrapper}>
            <Pressable
              onPress={() => togglePersonal(disease.id)}
              style={[styles.diseaseCard, personalSelections[disease.id]?.selected && styles.diseaseCardActive]}
            >
              <View style={[styles.checkCircle, personalSelections[disease.id]?.selected && styles.checkCircleActive]}>
                {personalSelections[disease.id]?.selected && <Ionicons name="checkmark" size={16} color="#fff" />}
              </View>
              <Text style={[styles.diseaseLabel, personalSelections[disease.id]?.selected && styles.diseaseLabelActive]}>{disease.label}</Text>
            </Pressable>

            {personalSelections[disease.id]?.selected && (
              <Animated.View style={styles.diseaseDetails}>
                <Text style={styles.detailLabel}>Depuis combien de temps ?</Text>
                <TextInput
                  style={styles.detailInput}
                  placeholder="Ex: 2 ans"
                  value={personalSelections[disease.id].duration}
                  onChangeText={(val) => updatePersonalDetail(disease.id, 'duration', val)}
                />
                <Text style={styles.detailLabel}>Suivi médical régulier ?</Text>
                <View style={styles.radioRow}>
                  {['Oui', 'Non'].map(opt => (
                    <Pressable
                      key={opt}
                      onPress={() => updatePersonalDetail(disease.id, 'followsUp', opt)}
                      style={[styles.radio, personalSelections[disease.id].followsUp === opt && styles.radioActive]}
                    >
                      <Text style={[styles.radioText, personalSelections[disease.id].followsUp === opt && styles.radioTextActive]}>{opt}</Text>
                    </Pressable>
                  ))}
                </View>
              </Animated.View>
            )}
          </View>
        ))}
      </View>
    </View>
  );

  // ── STEP 2: Family diseases ──
  const renderStep2 = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionEmoji}>🧬</Text>
        <Text style={styles.sectionTitle}>Antécédents familiaux</Text>
      </View>
      <Text style={styles.sectionIntro}>Dans ta famille proche, y a-t-il :</Text>
      <View style={styles.grid}>
        {FAMILY_DISEASES.map(disease => (
          <Pressable
            key={disease.id}
            onPress={() => setFamilySelections(prev => ({ ...prev, [disease.id]: !prev[disease.id] }))}
            style={[styles.smallCard, familySelections[disease.id] && styles.smallCardActive]}
          >
            <Ionicons name={disease.icon as any} size={24} color={familySelections[disease.id] ? '#039790' : '#64748B'} />
            <Text style={[styles.smallCardLabel, familySelections[disease.id] && styles.smallCardLabelActive]}>{disease.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  // ── STEP 3: Allergies ──
  const renderStep3 = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionEmoji}>🤧</Text>
        <Text style={styles.sectionTitle}>Allergies</Text>
      </View>
      <Text style={styles.sectionIntro}>Cochez les allergènes auxquels vous êtes sensible :</Text>
      <View style={styles.grid}>
        {ALLERGIES_LIST.map(allergy => (
          <Pressable
            key={allergy.id}
            onPress={() => setAllergySelections(prev => ({ ...prev, [allergy.id]: !prev[allergy.id] }))}
            style={[styles.smallCard, allergySelections[allergy.id] && styles.smallCardActive]}
          >
            <Ionicons name={allergy.icon as any} size={24} color={allergySelections[allergy.id] ? '#F97316' : '#64748B'} />
            <Text style={[styles.smallCardLabel, allergySelections[allergy.id] && { color: '#C2410C' }]}>{allergy.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  // ── STEP 4: Free form (Chirurgie) ──
  const renderStepFree = () => {
    const cat = getCategoryStyle(selectedCategory);
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={[styles.catIconBox, { backgroundColor: cat.bg, width: 40, height: 40 }]}>
            <Ionicons name={cat.icon as any} size={22} color={cat.color} />
          </View>
          <Text style={[styles.sectionTitle, { marginLeft: 12 }]}>{selectedCategory}</Text>
        </View>

        <Text style={styles.detailLabel}>Nom *</Text>
        <TextInput
          style={styles.freeInput}
          placeholder={selectedCategory === 'Allergie' ? 'Ex: Pénicilline, Arachides...' : 'Ex: Appendicectomie...'}
          value={freeName}
          onChangeText={setFreeName}
        />

        <Text style={styles.detailLabel}>Détails / Réaction</Text>
        <TextInput
          style={[styles.freeInput, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Ex: Éruption cutanée, réalisé à Hôpital Cocody..."
          value={freeDetail}
          onChangeText={setFreeDetail}
          multiline
        />

        <Text style={styles.detailLabel}>Année / Date (optionnel)</Text>
        <TextInput
          style={styles.freeInput}
          placeholder="Ex: 2021 ou 15/03/2021"
          value={freeDate}
          onChangeText={setFreeDate}
          keyboardType="numeric"
        />
      </View>
    );
  };

  // ── FORM VIEW ──
  const renderFormView = () => (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 150 }}>
        {step === 0 && renderStepCategory()}
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStepFree()}
      </ScrollView>

      {step > 0 && (
        <View style={styles.footer}>
          <Pressable onPress={() => setStep(0)} style={styles.prevBtn}>
            <Ionicons name="arrow-back" size={20} color="#64748B" />
            <Text style={styles.prevBtnText}>Retour</Text>
          </Pressable>
          <Pressable onPress={handleTerminer} style={styles.nextBtn} disabled={loading}>
            <LinearGradient colors={['#039790', '#02665E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.nextGradient}>
              <Text style={styles.nextBtnText}>{loading ? 'Enregistrement...' : 'Enregistrer'}</Text>
              <Ionicons name="checkmark" size={20} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      )}
    </View>
  );

  // ────────────────────────────────────────────
  // Render
  // ────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        {renderHeader()}
        <View style={{ flex: 1 }}>
          {isAdding ? renderFormView() : renderListView()}
        </View>
      </SafeAreaView>
    </View>
  );
}

// ──────────────────────────────────────────────
// Styles
// ──────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 15 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#64748B', fontWeight: '600' },

  // Tabs
  tabsScroll: { marginBottom: 16, flexGrow: 0 },
  tab: { paddingVertical: 8, paddingHorizontal: 20, borderRadius: 20, backgroundColor: '#F1F5F9', marginRight: 10, borderWidth: 1, borderColor: 'transparent' },
  tabActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  tabText: { fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#FFF' },

  // List
  listContainer: { paddingHorizontal: 24, paddingBottom: 40 },
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#94A3B8' },
  emptySubText: { fontSize: 14, color: '#CBD5E1', textAlign: 'center' },
  recordCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, alignItems: 'flex-start' },
  iconBox: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardCategory: { fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  cardRecordTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 2 },
  cardRecordDetail: { fontSize: 14, color: '#64748B' },
  cardDate: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  suiviBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  suiviText: { fontSize: 12, fontWeight: '600' },

  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderWidth: 1, borderColor: '#039790', borderStyle: 'dashed', borderRadius: 16, gap: 8, backgroundColor: '#F0FDFA', marginTop: 10 },
  addBtnText: { color: '#039790', fontWeight: '700', fontSize: 15 },

  // Form
  section: { paddingHorizontal: 24, marginTop: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  sectionEmoji: { fontSize: 24, marginRight: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  sectionIntro: { fontSize: 15, color: '#475569', marginBottom: 20 },

  // Category selection
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, justifyContent: 'space-between' },
  catCard: { width: '47%', borderRadius: 24, overflow: 'hidden', backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  catGradient: { padding: 20, alignItems: 'center', gap: 12 },
  catIconBox: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  catLabel: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  catBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, gap: 4, marginTop: 4 },
  catBadgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  headerAccent: { width: 4, height: 24, backgroundColor: '#039790', borderRadius: 2, marginRight: 10 },

  // Personal diseases
  formList: { gap: 12 },
  diseaseItemWrapper: { marginBottom: 4 },
  diseaseCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  diseaseCardActive: { backgroundColor: '#F0FDFA', borderColor: '#039790' },
  checkCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CBD5E1', marginRight: 15, justifyContent: 'center', alignItems: 'center' },
  checkCircleActive: { backgroundColor: '#039790', borderColor: '#039790' },
  diseaseLabel: { fontSize: 16, color: '#475569', fontWeight: '500' },
  diseaseLabelActive: { color: '#134E4A', fontWeight: '700' },
  diseaseDetails: { marginTop: 12, paddingLeft: 40, borderLeftWidth: 2, borderLeftColor: '#03979040', paddingBottom: 15 },
  detailLabel: { fontSize: 13, color: '#64748B', fontWeight: '600', marginBottom: 8 },
  detailInput: { backgroundColor: '#F1F5F9', borderRadius: 12, padding: 12, fontSize: 14, color: '#1E293B', marginBottom: 16 },
  radioRow: { flexDirection: 'row', gap: 10 },
  radio: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', borderWidth: 1, borderColor: 'transparent' },
  radioActive: { backgroundColor: '#CCFBF1', borderColor: '#039790' },
  radioText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  radioTextActive: { color: '#0D9488' },

  // Family diseases
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  smallCard: { width: '48%', padding: 16, borderRadius: 16, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', gap: 8 },
  smallCardActive: { backgroundColor: '#F0FDFA', borderColor: '#039790' },
  smallCardLabel: { fontSize: 13, fontWeight: '600', color: '#64748B', textAlign: 'center' },
  smallCardLabelActive: { color: '#134E4A' },

  // Free form
  freeInput: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, fontSize: 15, color: '#1E293B', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 16 },

  // Footer
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, backgroundColor: 'rgba(255,255,255,0.95)', flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  prevBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, backgroundColor: '#F1F5F9', borderRadius: 16, gap: 8 },
  prevBtnText: { color: '#64748B', fontWeight: '700' },
  nextBtn: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  nextGradient: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 8 },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
