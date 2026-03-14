import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { PharmacyService, Ordonnance } from '../services/PharmacyService';
import { TreatmentService, Traitement } from '../services/TreatmentService';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

type EtatOrdonnance = 'en_attente' | 'demande_envoyee' | 'reponse_recue' | 'active' | 'archived';

const OrdonnancesScreen = () => {
  const navigation = useNavigation<any>();
  const [ordonnances, setOrdonnances] = useState<Ordonnance[]>([]);
  const [traitements, setTraitements] = useState<Traitement[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Toutes' | 'En cours' | 'Archivées' | 'Traitement'>('Toutes');
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [takenKeys, setTakenKeys] = useState<Set<string>>(new Set());

  const loadData = async () => {
    setLoading(true);
    const ordData = await PharmacyService.getAllOrdonnances();
    setOrdonnances(ordData);

    const trData = await TreatmentService.getAllTraitements();
    setTraitements(trData.filter(t => t.statut !== 'termine' && t.statut !== 'suspendu'));

    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      loadData();
      setTakenKeys(new Set());
    }, [])
  );

  const toggleTaken = async (id: number, period: string, day: Date) => {
    const key = `${id}-${period}-${day.toDateString()}`;
    await TreatmentService.recordPrise(id, 'pris');
    setTakenKeys(prev => new Set([...prev, key]));
  };

  const getPeriod = (time: string) => {
    const hour = parseInt(time.split(':')[0]);
    if (hour < 11) return 'Matin';
    if (hour < 15) return 'Midi';
    return 'Soir';
  };

  const getDayRange = (traitement: Traitement): Date[] => {
    const startDate = traitement.date_debut ? new Date(traitement.date_debut) : new Date();
    const days = traitement.duree_jours || 7;
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      return d;
    });
  };

  const getFirstTreatmentDays = (): Date[] => {
    if (traitements.length === 0) return [];
    const earliest = traitements.reduce((min, t) => {
      const d = t.date_debut ? new Date(t.date_debut) : new Date();
      return d < min ? d : min;
    }, new Date());
    const maxEnd = traitements.reduce((max, t) => {
      const start = t.date_debut ? new Date(t.date_debut) : new Date();
      start.setDate(start.getDate() + (t.duree_jours || 7) - 1);
      return start > max ? start : max;
    }, new Date(0));
    const days: Date[] = [];
    const cur = new Date(earliest);
    while (cur <= maxEnd) {
      days.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  };

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const filtered = ordonnances.filter(o => {
    if (activeTab === 'Toutes') return true;
    if (activeTab === 'En cours') return o.statut !== 'archived';
    if (activeTab === 'Archivées') return o.statut === 'archived';
    return true;
  });

  const getStatusInfo = (statut: string) => {
    switch (statut) {
      case 'en_attente': return { label: 'En attente', color: '#F59E0B', bg: '#FFFBEB' };
      case 'active': return { label: 'Active', color: '#10B981', bg: '#ECFDF5' };
      case 'archived': return { label: 'Archivée', color: '#64748B', bg: '#F1F5F9' };
      default: return { label: 'Inconnu', color: '#6B7280', bg: '#F3F4F6' };
    }
  };

  return (
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </Pressable>
          <Text style={styles.headerTitle}>Mes Ordonnances</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* KPI Cards */}
        {activeTab !== 'Traitement' && (
          <View style={styles.kpiContainer}>
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIcon, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="document-text" size={20} color="#10B981" />
              </View>
              <Text style={styles.kpiValue}>{ordonnances.length}</Text>
              <Text style={styles.kpiLabel}>Total</Text>
            </View>
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIcon, { backgroundColor: '#FFFBEB' }]}>
                <Ionicons name="time" size={20} color="#F59E0B" />
              </View>
              <Text style={styles.kpiValue}>{ordonnances.filter(o => o.statut !== 'archived').length}</Text>
              <Text style={styles.kpiLabel}>En cours</Text>
            </View>
          </View>
        )}

        {/* Tab Filters */}
        <View style={styles.tabsContainer}>
          {['Toutes', 'En cours', 'Archivées', 'Traitement'].map(tab => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab as any)}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
            </Pressable>
          ))}
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

          {/* Active Treatments Section (Schedule View) */}
          {activeTab === 'Traitement' && (
            <View style={{ marginTop: 10, paddingBottom: 10 }}>
              {loading ? (
                <Text style={{ textAlign: 'center', marginTop: 40, color: '#64748B' }}>Chargement...</Text>
              ) : traitements.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="medical-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyText}>Aucun traitement actif.{"\n"}Activez une ordonnance pour commencer.</Text>
                </View>
              ) : (
                <>
                  {/* Day Picker */}
                  <View style={[styles.sectionHeader, { marginBottom: 8 }]}>
                    <Text style={styles.sectionTitleHeader}>Programme de Traitement</Text>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 12 }}>
                    {getFirstTreatmentDays().map((day, i) => {
                      const isSelected = isSameDay(day, selectedDay);
                      const isToday = isSameDay(day, new Date());
                      return (
                        <Pressable
                          key={i}
                          onPress={() => setSelectedDay(day)}
                          style={[
                            styles.dayPill,
                            isSelected && styles.dayPillSelected,
                            isToday && !isSelected && styles.dayPillToday
                          ]}
                        >
                          <Text style={[styles.dayLabel, isSelected && { color: '#FFF' }]}>
                            {day.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}
                          </Text>
                          <Text style={[styles.dayNum, isSelected && { color: '#FFF' }]}>
                            {day.getDate()}
                          </Text>
                          {isToday && !isSelected && <View style={styles.todayDot} />}
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  {/* Medications for selected day by period */}
                  {['Matin', 'Midi', 'Soir'].map(period => {
                    const filtered = traitements.filter(t => {
                      const start = t.date_debut ? new Date(t.date_debut) : new Date();
                      const end = new Date(start);
                      end.setDate(start.getDate() + (t.duree_jours || 7) - 1);
                      const inRange = selectedDay >= start && selectedDay <= end;
                      const hasPeriod = (t.rappels || []).some(r => getPeriod(r) === period);
                      return inRange && hasPeriod;
                    });
                    if (filtered.length === 0) return null;

                    return (
                      <View key={period} style={styles.section}>
                        <Text style={styles.sectionTitle}>{period}</Text>
                        {filtered.map(t => {
                          const doseKey = `${t.id}-${period}-${selectedDay.toDateString()}`;
                          const taken = takenKeys.has(doseKey);
                          return (
                            <Pressable
                              key={`${t.id}-${period}`}
                              onPress={() => navigation.navigate('SuiviTraitement', { id: t.id, nom: t.nom_medicament, detail: t.dosage })}
                              style={[styles.medCard, taken && { opacity: 0.7 }]}
                            >
                              <View style={styles.medTimeBox}>
                                <Text style={styles.medTime}>{(t.rappels || []).find(r => getPeriod(r) === period)}</Text>
                              </View>
                              <View style={{ flex: 1, marginLeft: 16 }}>
                                <Text style={[styles.medName, taken && { textDecorationLine: 'line-through', color: '#94A3B8' }]}>{t.nom_medicament}</Text>
                                <Text style={styles.medDose}>{t.dosage}</Text>
                              </View>
                              <Pressable
                                onPress={(e) => { e.stopPropagation(); if (!taken) toggleTaken(t.id, period, selectedDay); }}
                                style={[styles.checkBox, taken && styles.checkBoxActive]}
                              >
                                {taken && <Ionicons name="checkmark" size={16} color="#FFF" />}
                              </Pressable>
                            </Pressable>
                          );
                        })}
                      </View>
                    );
                  })}
                </>
              )}
            </View>
          )}

          {activeTab !== 'Traitement' && (
            <View style={{ paddingHorizontal: 24 }}>
              <Text style={[styles.sectionTitleHeader, { marginBottom: 12 }]}>Historique des Ordonnances</Text>
              {loading ? (
                <Text style={{ textAlign: 'center', marginTop: 40, color: '#64748B' }}>Chargement...</Text>
              ) : filtered.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="folder-open-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyText}>Aucune ordonnance trouvée</Text>
                </View>
              ) : (
                filtered.map(item => {
                  const status = getStatusInfo(item.statut);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => navigation.navigate('DetailOrdonnance', { id: item.id })}
                      style={styles.card}
                    >
                      <View style={styles.cardLeft}>
                        <View style={styles.docIcon}>
                          <Ionicons name="document-text" size={24} color="#039790" />
                        </View>
                      </View>
                      <View style={styles.cardBody}>
                        <Text style={styles.cardTitle}>Ordonnance #{item.code_ordonnance || item.id}</Text>
                        <Text style={styles.cardSub}>Dr. {item.medecin || 'Inconnu'}</Text>
                        <Text style={styles.cardDate}>{new Date(item.date_creation).toLocaleDateString('fr-FR')}</Text>
                      </View>
                      <View style={styles.cardRight}>
                        <View style={[styles.badge, { backgroundColor: status.bg }]}>
                          <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#CBD5E1" style={{ marginTop: 8 }} />
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default OrdonnancesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 10, marginBottom: 10 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

  kpiContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 24,
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    alignItems: 'center',
  },
  kpiIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  kpiValue: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  kpiLabel: { fontSize: 12, color: '#64748B', fontWeight: '500' },

  tabsContainer: { flexDirection: 'row', paddingHorizontal: 24, marginBottom: 20, gap: 10 },
  tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#F1F5F9' },
  tabActive: { backgroundColor: '#0F172A' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#FFF' },

  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    alignItems: 'center',
  },
  cardLeft: { marginRight: 16 },
  docIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  cardSub: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  cardDate: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  cardRight: { alignItems: 'flex-end' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '700' },

  emptyState: { alignItems: 'center', marginTop: 40, marginBottom: 40 },
  emptyText: { marginTop: 16, color: '#94A3B8', fontSize: 16, fontWeight: '600' },

  treatmentsSection: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginBottom: 16 },
  sectionTitleHeader: { fontSize: 18, fontWeight: '800', color: '#0F172A' },

  section: { paddingHorizontal: 24, marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#64748B', marginBottom: 12, textTransform: 'uppercase' },

  medCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  medTimeBox: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  medTime: { fontSize: 12, fontWeight: '700', color: '#475569' },
  medName: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  medDose: { fontSize: 13, color: '#64748B' },

  checkBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },

  dayPill: { width: 48, height: 68, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1F5F9', marginRight: 8, position: 'relative' },
  dayPillSelected: { backgroundColor: '#0F172A', borderColor: '#0F172A', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  dayPillToday: { borderColor: '#039790' },
  dayLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 4 },
  dayNum: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
  todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#039790', position: 'absolute', bottom: 6 },
});
