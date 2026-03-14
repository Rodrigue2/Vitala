import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, Dimensions, Modal, TouchableOpacity } from 'react-native';
import AnimatedPressable from '../components/AnimatedPressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

type Props = NativeStackScreenProps<RootStackParamList, 'Consultation'>;

const cards = [
  { key: 'generaliste', title: 'Médecine générale', icon: 'medkit', color: '#3B82F6', bg: '#EFF6FF' },
  { key: 'gynecologue', title: 'Gynécologie-obstétrique', icon: 'woman', color: '#EC4899', bg: '#FDF2F8' },
  { key: 'pediatrie', title: 'Pédiatrie', icon: 'happy', color: '#F59E0B', bg: '#FFFBEB' },
  { key: 'dentiste', title: 'Dentiste', icon: 'brush', color: '#039790', bg: '#F0FDFA' },
  { key: 'cardiologue', title: 'Cardiologie', icon: 'heart', color: '#EF4444', bg: '#FEF2F2' },
  { key: 'dermatologie', title: 'Dermatologie', icon: 'body', color: '#6366F1', bg: '#EEF2FF' },
] as const;

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 16) / 2; // 24px padding on sides, 16px gap

const otherSpecialties = [
  { key: 'nutritionniste', title: 'Nutrition', icon: 'nutrition-outline' },
  { key: 'psychologue', title: 'Psychologie', icon: 'chatbubbles-outline' },
  { key: 'generaliste_autre', title: 'Médecine générale', icon: 'medkit-outline' },
  { key: 'ophtalmologie', title: 'Ophtalmologie', icon: 'eye-outline' },
  { key: 'orl', title: 'ORL (oto-rhino-laryngologie)', icon: 'ear-outline' },
  { key: 'gastro', title: 'Gastro-entérologie', icon: 'body-outline' },
  { key: 'neurologie', title: 'Neurologie', icon: 'hardware-chip-outline' },
  { key: 'pneumologie', title: 'Pneumologie', icon: 'medical-outline' },
  { key: 'endocrinologie', title: 'Endocrinologie (diabète, hormones)', icon: 'water-outline' },
  { key: 'urologie', title: 'Urologie', icon: 'water-outline' },
  { key: 'rhumatologie', title: 'Rhumatologie', icon: 'body-outline' },
  { key: 'psychiatrie', title: 'Psychiatrie / psychologie', icon: 'chatbubbles-outline' },
  { key: 'interne', title: 'Médecine interne', icon: 'pulse-outline' },
  { key: 'nephrologie', title: 'Néphrologie (maladies des reins)', icon: 'water-outline' },
  { key: 'hematologie', title: 'Hématologie (maladies du sang)', icon: 'water-outline' },
  { key: 'oncologie', title: 'Oncologie (cancers)', icon: 'ribbon-outline' },
  { key: 'chirurgie', title: 'Chirurgie', icon: 'cut-outline' },
  { key: 'radiologie', title: 'Radiologie / imagerie médicale', icon: 'scan-outline' },
];

const ConsultationScreen = ({ navigation }: Props) => {
  const [modalVisible, setModalVisible] = useState(false);

  const onSelect = (key: string) => {
    setModalVisible(false); // Close modal if open
    navigation.navigate('ConsultationCategorie', { category: key as any });
  };

  const anims = useRef(
    cards.map(() => ({
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(20),
      scale: new Animated.Value(0.9),
    }))
  ).current;

  useEffect(() => {
    const seq = cards.map((_, idx) =>
      Animated.parallel([
        Animated.timing(anims[idx].opacity, { toValue: 1, duration: 400, delay: idx * 50, useNativeDriver: true }),
        Animated.timing(anims[idx].translateY, { toValue: 0, duration: 400, delay: idx * 50, useNativeDriver: true }),
        Animated.spring(anims[idx].scale, { toValue: 1, friction: 6, tension: 40, useNativeDriver: true }),
      ])
    );
    Animated.stagger(50, seq).start();
  }, [anims]);

  return (
    <View style={styles.container}>
      <BackgroundOrbs />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24, paddingTop: 10 }}>

          {/* Header */}
          <View style={styles.headerRow}>
            <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1E293B" />
            </Pressable>
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.title}>Consultation et RDV</Text>
              <Text style={styles.subtitle}>Choisissez une spécialité</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Spécialités</Text>
          </View>

          {/* Grid Layout */}
          <View style={styles.grid}>
            {cards.map((c, idx) => (
              <Animated.View
                key={c.key}
                style={{
                  width: CARD_WIDTH,
                  opacity: anims[idx].opacity,
                  transform: [{ translateY: anims[idx].translateY }, { scale: anims[idx].scale }],
                  marginBottom: 16,
                }}
              >
                <AnimatedPressable
                  onPress={() => onSelect(c.key)}
                  style={styles.gridCard}
                >
                  <View style={[styles.iconCircle, { backgroundColor: c.bg }]}>
                    <Ionicons name={c.icon as any} size={32} color={c.color} />
                  </View>
                  <Text style={styles.cardTitle}>{c.title}</Text>
                  <Text style={styles.cardSub}>Disponible</Text>
                </AnimatedPressable>
              </Animated.View>
            ))}
          </View>

          {/* Other Specialties Button */}
          <View style={{ paddingHorizontal: 24, marginTop: 8, marginBottom: 32 }}>
            <Pressable 
              style={styles.otherBtn}
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.otherBtnText}>Voir les autres spécialités</Text>
              <Ionicons name="chevron-down" size={20} color="#1E40AF" />
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Extended Specialties Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Autres spécialités</Text>
              <Pressable onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
              {otherSpecialties.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.modalItem}
                  onPress={() => onSelect(item.key)}
                >
                  <View style={styles.modalItemIcon}>
                    <Ionicons name={item.icon as any} size={24} color="#3B82F6" />
                  </View>
                  <Text style={styles.modalItemText}>{item.title}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ConsultationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },

  datePill: {
    width: 56,
    height: 70,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  datePillSelected: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
    shadowColor: '#0F172A',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  dateDay: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
    fontWeight: '600',
  },
  dateNum: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },

  sectionHeader: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  gridCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
    height: 160,
    justifyContent: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
    textAlign: 'center',
  },
  cardSub: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  otherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 8,
  },
  otherBtnText: {
    color: '#1E40AF',
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    maxHeight: height * 0.85, 
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  modalItemText: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '600',
  },
});
