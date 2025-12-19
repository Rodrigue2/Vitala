// src/screens/VaccinScreen.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<RootStackParamList, 'Vaccin'>;

interface VaccineRecord {
  id: number;
  name: string;
  description: string;
  doses: VaccineDose[];
  nextDose?: Date;
  isComplete: boolean;
  importance: 'high' | 'medium' | 'low';
}

interface VaccineDose {
  id: number;
  date: Date;
  location: string;
  doctor: string;
  batch?: string;
  reaction?: string;
  isCompleted: boolean;
  dueDate?: Date;
}

const VaccinScreen = ({ navigation }: Props) => {
  const [selectedTab, setSelectedTab] = useState<'completed' | 'upcoming' | 'overdue'>('completed');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedVaccine, setSelectedVaccine] = useState<VaccineRecord | null>(null);

  // Données exemples de vaccins
  const vaccineRecords: VaccineRecord[] = [
    {
      id: 1,
      name: 'COVID-19 (Pfizer)',
      description: 'Vaccin contre la COVID-19',
      doses: [
        {
          id: 1,
          date: new Date('2024-03-15'),
          location: 'Centre de Santé Plateau',
          doctor: 'Dr. Kouame',
          batch: 'PF001234',
          reaction: 'Aucune réaction',
          isCompleted: true,
        },
        {
          id: 2,
          date: new Date('2024-04-19'),
          location: 'Centre de Santé Plateau',
          doctor: 'Dr. Kouame',
          batch: 'PF001267',
          reaction: 'Légère douleur au bras',
          isCompleted: true,
        },
      ],
      isComplete: true,
      importance: 'high',
    },
    {
      id: 2,
      name: 'Hépatite B',
      description: 'Vaccin contre l\'hépatite B',
      doses: [
        {
          id: 3,
          date: new Date('2024-01-10'),
          location: 'Hôpital Général',
          doctor: 'Dr. Diabaté',
          batch: 'HB002145',
          isCompleted: true,
        },
        {
          id: 4,
          date: new Date('2024-02-14'),
          location: 'Hôpital Général',
          doctor: 'Dr. Diabaté',
          batch: 'HB002178',
          isCompleted: true,
        },
      ],
      nextDose: new Date('2024-12-10'),
      isComplete: false,
      importance: 'high',
    },
    {
      id: 3,
      name: 'Tétanos',
      description: 'Vaccin antitétanique',
      doses: [
        {
          id: 5,
          date: new Date('2023-08-20'),
          location: 'Clinique Sainte Marie',
          doctor: 'Dr. N\'Guessan',
          isCompleted: true,
        },
      ],
      nextDose: new Date('2025-01-15'),
      isComplete: false,
      importance: 'medium',
    },
  ];

  // Vaccins en attente (à faire)
  const upcomingVaccines = vaccineRecords.filter(v => !v.isComplete && v.nextDose && v.nextDose > new Date());

  // Vaccins en retard
  const overdueVaccines = vaccineRecords.filter(v => !v.isComplete && v.nextDose && v.nextDose < new Date());

  // Vaccins complétés
  const completedVaccines = vaccineRecords.filter(v => v.isComplete);

  const getImportanceColor = (importance: string) => {
    switch (importance) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getImportanceLabel = (importance: string) => {
    switch (importance) {
      case 'high': return 'Priorité haute';
      case 'medium': return 'Priorité moyenne';
      case 'low': return 'Priorité faible';
      default: return '';
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getDaysUntil = (date: Date) => {
    const diffTime = date.getTime() - new Date().getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `En retard de ${Math.abs(diffDays)} jour${Math.abs(diffDays) > 1 ? 's' : ''}`;
    } else if (diffDays === 0) {
      return 'Aujourd\'hui';
    } else if (diffDays === 1) {
      return 'Demain';
    } else {
      return `Dans ${diffDays} jours`;
    }
  };

  const renderVaccineCard = (vaccine: VaccineRecord) => (
    <Pressable
      key={vaccine.id}
      style={styles.vaccineCard}
      onPress={() => setSelectedVaccine(vaccine)}
    >
      <View style={styles.vaccineHeader}>
        <View style={styles.vaccineIconContainer}>
          <Ionicons
            name="medical-outline"
            size={24}
            color={getImportanceColor(vaccine.importance)}
          />
        </View>
        <View style={styles.vaccineInfo}>
          <Text style={styles.vaccineName}>{vaccine.name}</Text>
          <Text style={styles.vaccineDescription}>{vaccine.description}</Text>
          {vaccine.nextDose && !vaccine.isComplete && (
            <Text style={[
              styles.vaccineNextDose,
              { color: vaccine.nextDose < new Date() ? '#EF4444' : '#039790' }
            ]}>
              {getDaysUntil(vaccine.nextDose)}
            </Text>
          )}
        </View>
        <View style={styles.vaccineStatus}>
          <View style={[
            styles.importanceBadge,
            { backgroundColor: getImportanceColor(vaccine.importance) + '20' }
          ]}>
            <Text style={[
              styles.importanceText,
              { color: getImportanceColor(vaccine.importance) }
            ]}>
              {getImportanceLabel(vaccine.importance)}
            </Text>
          </View>
          {vaccine.isComplete && (
            <View style={styles.completeBadge}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={styles.completeText}>Complet</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.vaccineProgress}>
        <Text style={styles.doseCount}>
          {vaccine.doses.filter(d => d.isCompleted).length} dose{vaccine.doses.filter(d => d.isCompleted).length > 1 ? 's' : ''} reçue{vaccine.doses.filter(d => d.isCompleted).length > 1 ? 's' : ''}
        </Text>
        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
      </View>
    </Pressable>
  );

  const renderTabContent = () => {
    let vaccines: VaccineRecord[] = [];
    let emptyMessage = '';

    switch (selectedTab) {
      case 'completed':
        vaccines = completedVaccines;
        emptyMessage = 'Aucun vaccin complété';
        break;
      case 'upcoming':
        vaccines = upcomingVaccines;
        emptyMessage = 'Aucun vaccin programmé';
        break;
      case 'overdue':
        vaccines = overdueVaccines;
        emptyMessage = 'Aucun vaccin en retard';
        break;
    }

    if (vaccines.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="medical-outline" size={64} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>{emptyMessage}</Text>
          <Text style={styles.emptySubtitle}>
            Ajoutez vos vaccinations pour un meilleur suivi de votre santé
          </Text>
        </View>
      );
    }

    return vaccines.map(renderVaccineCard);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>Carnet de Vaccination</Text>
          <Text style={styles.subtitle}>Suivi de vos vaccinations</Text>
        </View>
        <Pressable
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={24} color="#039790" />
        </Pressable>
      </View>

      {/* Statistics Cards */}
      <View style={styles.statsContainer}>
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.statCard}
        >
          <Ionicons name="checkmark-circle-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>{completedVaccines.length}</Text>
          <Text style={styles.statLabel}>Complets</Text>
        </LinearGradient>

        <LinearGradient
          colors={['#F59E0B', '#D97706']}
          style={styles.statCard}
        >
          <Ionicons name="time-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>{upcomingVaccines.length}</Text>
          <Text style={styles.statLabel}>À venir</Text>
        </LinearGradient>

        <LinearGradient
          colors={['#EF4444', '#DC2626']}
          style={styles.statCard}
        >
          <Ionicons name="alert-circle-outline" size={32} color="#fff" />
          <Text style={styles.statNumber}>{overdueVaccines.length}</Text>
          <Text style={styles.statLabel}>En retard</Text>
        </LinearGradient>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <Pressable
          style={[styles.tab, selectedTab === 'completed' && styles.activeTab]}
          onPress={() => setSelectedTab('completed')}
        >
          <Text style={[styles.tabText, selectedTab === 'completed' && styles.activeTabText]}>
            Complets
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, selectedTab === 'upcoming' && styles.activeTab]}
          onPress={() => setSelectedTab('upcoming')}
        >
          <Text style={[styles.tabText, selectedTab === 'upcoming' && styles.activeTabText]}>
            À venir
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, selectedTab === 'overdue' && styles.activeTab]}
          onPress={() => setSelectedTab('overdue')}
        >
          <Text style={[styles.tabText, selectedTab === 'overdue' && styles.activeTabText]}>
            En retard
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {renderTabContent()}
      </ScrollView>

      {/* Floating Action Button */}
      <Pressable
        style={styles.fab}
        onPress={() => setShowAddModal(true)}
      >
        <LinearGradient
          colors={['#039790', '#02665E']}
          style={styles.fabGradient}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </LinearGradient>
      </Pressable>

      {/* Vaccine Detail Modal */}
      <Modal
        visible={selectedVaccine !== null}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        {selectedVaccine && (
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setSelectedVaccine(null)}>
                <Ionicons name="close" size={24} color="#000" />
              </Pressable>
              <Text style={styles.modalTitle}>{selectedVaccine.name}</Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.vaccineDetailHeader}>
                <View style={[
                  styles.vaccineDetailIcon,
                  { backgroundColor: getImportanceColor(selectedVaccine.importance) + '20' }
                ]}>
                  <Ionicons
                    name="medical"
                    size={40}
                    color={getImportanceColor(selectedVaccine.importance)}
                  />
                </View>
                <Text style={styles.vaccineDetailName}>{selectedVaccine.name}</Text>
                <Text style={styles.vaccineDetailDescription}>{selectedVaccine.description}</Text>
              </View>

              {/* Doses History */}
              <View style={styles.dosesSection}>
                <Text style={styles.sectionTitle}>Historique des doses</Text>
                {selectedVaccine.doses.map((dose, index) => (
                  <View key={dose.id} style={styles.doseCard}>
                    <View style={styles.doseHeader}>
                      <View style={styles.doseNumber}>
                        <Text style={styles.doseNumberText}>Dose {index + 1}</Text>
                      </View>
                      <View style={styles.doseStatus}>
                        <Ionicons
                          name={dose.isCompleted ? "checkmark-circle" : "time"}
                          size={20}
                          color={dose.isCompleted ? "#10B981" : "#F59E0B"}
                        />
                        <Text style={[
                          styles.doseStatusText,
                          { color: dose.isCompleted ? "#10B981" : "#F59E0B" }
                        ]}>
                          {dose.isCompleted ? "Reçue" : "Prévue"}
                        </Text>
                      </View>
                    </View>

                    {dose.isCompleted && (
                      <View style={styles.doseDetails}>
                        <View style={styles.doseDetailRow}>
                          <Ionicons name="calendar-outline" size={16} color="#6B7280" />
                          <Text style={styles.doseDetailText}>{formatDate(dose.date)}</Text>
                        </View>
                        <View style={styles.doseDetailRow}>
                          <Ionicons name="location-outline" size={16} color="#6B7280" />
                          <Text style={styles.doseDetailText}>{dose.location}</Text>
                        </View>
                        <View style={styles.doseDetailRow}>
                          <Ionicons name="person-outline" size={16} color="#6B7280" />
                          <Text style={styles.doseDetailText}>{dose.doctor}</Text>
                        </View>
                        {dose.batch && (
                          <View style={styles.doseDetailRow}>
                            <Ionicons name="barcode-outline" size={16} color="#6B7280" />
                            <Text style={styles.doseDetailText}>Lot: {dose.batch}</Text>
                          </View>
                        )}
                        {dose.reaction && (
                          <View style={styles.doseDetailRow}>
                            <Ionicons name="medical-outline" size={16} color="#6B7280" />
                            <Text style={styles.doseDetailText}>Réaction: {dose.reaction}</Text>
                          </View>
                        )}
                      </View>
                    )}

                    {dose.dueDate && !dose.isCompleted && (
                      <View style={styles.doseDetails}>
                        <View style={styles.doseDetailRow}>
                          <Ionicons name="calendar-outline" size={16} color="#F59E0B" />
                          <Text style={[styles.doseDetailText, { color: '#F59E0B' }]}>
                            Prévue pour le {formatDate(dose.dueDate)}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                ))}
              </View>

              {/* Next Dose */}
              {selectedVaccine.nextDose && !selectedVaccine.isComplete && (
                <View style={styles.nextDoseSection}>
                  <Text style={styles.sectionTitle}>Prochaine dose</Text>
                  <View style={[
                    styles.nextDoseCard,
                    { borderLeftColor: selectedVaccine.nextDose < new Date() ? '#EF4444' : '#039790' }
                  ]}>
                    <View style={styles.nextDoseHeader}>
                      <Ionicons
                        name={selectedVaccine.nextDose < new Date() ? "alert-circle" : "calendar"}
                        size={24}
                        color={selectedVaccine.nextDose < new Date() ? '#EF4444' : '#039790'}
                      />
                      <Text style={[
                        styles.nextDoseDate,
                        { color: selectedVaccine.nextDose < new Date() ? '#EF4444' : '#039790' }
                      ]}>
                        {formatDate(selectedVaccine.nextDose)}
                      </Text>
                    </View>
                    <Text style={styles.nextDoseStatus}>
                      {getDaysUntil(selectedVaccine.nextDose)}
                    </Text>
                  </View>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      {/* Add Vaccine Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={24} color="#000" />
            </Pressable>
            <Text style={styles.modalTitle}>Ajouter un vaccin</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.addVaccineContent}>
            <View style={styles.comingSoonCard}>
              <Ionicons name="construct-outline" size={64} color="#039790" />
              <Text style={styles.comingSoonTitle}>Fonctionnalité en développement</Text>
              <Text style={styles.comingSoonText}>
                La possibilité d'ajouter de nouveaux vaccins sera bientôt disponible.
                En attendant, vous pouvez consulter l'historique de vos vaccinations existantes.
              </Text>
              <Pressable
                style={styles.comingSoonButton}
                onPress={() => setShowAddModal(false)}
              >
                <LinearGradient
                  colors={['#039790', '#02665E']}
                  style={styles.comingSoonButtonGradient}
                >
                  <Text style={styles.comingSoonButtonText}>Compris</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#039790',
  },
  tabText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#039790',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  vaccineCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  vaccineHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  vaccineIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  vaccineInfo: {
    flex: 1,
  },
  vaccineName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  vaccineDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
  },
  vaccineNextDose: {
    fontSize: 12,
    fontWeight: '600',
  },
  vaccineStatus: {
    alignItems: 'flex-end',
    gap: 6,
  },
  importanceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  importanceText: {
    fontSize: 10,
    fontWeight: '600',
  },
  completeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completeText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  vaccineProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  doseCount: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    paddingHorizontal: 32,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    ...Platform.select({
      ios: {
        shadowColor: '#039790',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 4px 8px rgba(3, 151, 144, 0.3)',
      }
    }),
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
  },
  vaccineDetailHeader: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  vaccineDetailIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  vaccineDetailName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  vaccineDetailDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  dosesSection: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  doseCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  doseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  doseNumber: {
    backgroundColor: '#039790',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  doseNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  doseStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  doseStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  doseDetails: {
    gap: 8,
  },
  doseDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  doseDetailText: {
    fontSize: 14,
    color: '#374151',
  },
  nextDoseSection: {
    marginTop: 32,
    marginBottom: 32,
  },
  nextDoseCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
  },
  nextDoseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  nextDoseDate: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  nextDoseStatus: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 36,
  },
  addVaccineContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  comingSoonCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  comingSoonTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#039790',
    marginTop: 24,
    textAlign: 'center',
  },
  comingSoonText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 16,
  },
  comingSoonButton: {
    marginTop: 32,
    borderRadius: 12,
    overflow: 'hidden',
  },
  comingSoonButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  comingSoonButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default VaccinScreen;