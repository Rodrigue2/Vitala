import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Animated,
  Alert,
  Switch,
  Platform,
  Modal,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BackgroundOrbs } from '../components/BackgroundOrbs';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<RootStackParamList, 'Plan'>;

const plans = [
  {
    id: 'basic',
    name: 'Essentiel',
    emoji: '🌱',
    priceMonthly: '9.90 €',
    priceSixMonths: '54.00 €',
    priceYearly: '99.00 €',
    features: ['Accès standard', 'Support Email', '1 Profil'],
    color: '#F0FDFA',
    accentColor: '#039790',
    popular: false,
  },
  {
    id: 'premium',
    name: 'Vitalia Pro',
    emoji: '💎',
    priceMonthly: '19.90 €',
    priceSixMonths: '108.00 €',
    priceYearly: '199.00 €',
    features: ['Tout de Essentiel', 'Support Prioritaire', 'Multi-profils', 'Analyses IA illimitées'],
    color: '#FFFBEB',
    accentColor: '#F59E0B',
    popular: true,
  },
  {
    id: 'elite',
    name: 'Elite',
    emoji: '🚀',
    priceMonthly: '49.90 €',
    priceSixMonths: '270.00 €',
    priceYearly: '490.00 €',
    features: ['Tout de Pro', 'Coach dédié 24/7', 'Bilan mensuel visio', 'Accès anticipé'],
    color: '#FEF2F2',
    accentColor: '#EF4444',
    popular: false,
  },
];

const PlanCard = ({ plan, billingCycle, onSubscribe }: { plan: typeof plans[0]; billingCycle: 'monthly' | 'sixMonths' | 'yearly'; onSubscribe: (name: string) => void }) => {
  const [scale] = useState(new Animated.Value(1));

  const getPrice = () => {
    if (billingCycle === 'yearly') return plan.priceYearly;
    if (billingCycle === 'sixMonths') return plan.priceSixMonths;
    return plan.priceMonthly;
  };

  const getPeriod = () => {
    if (billingCycle === 'yearly') return 'an';
    if (billingCycle === 'sixMonths') return '6 mois';
    return 'mois';
  };

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      friction: 3,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 3,
    }).start();
  };

  return (
    <Pressable
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onPress={() => onSubscribe(plan.name)}
      style={{ marginBottom: 20 }}
    >
      <Animated.View style={[
        styles.card,
        plan.popular && styles.cardPopular,
        { transform: [{ scale }] }
      ]}>
        {plan.popular && (
          <View style={styles.badgePopular}>
            <Text style={styles.badgePopularText}>LE PLUS POPULAIRE</Text>
          </View>
        )}

        <View style={[styles.cardHeader, { backgroundColor: plan.color }]}>
          <Text style={styles.planEmoji}>{plan.emoji}</Text>
          <View>
            <Text style={[styles.planName, { color: plan.accentColor }]}>{plan.name}</Text>
            <Text style={styles.planPrice}>
              {getPrice()}
              <Text style={styles.planPeriod}>/{getPeriod()}</Text>
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          {plan.features.map((feature, idx) => (
            <View key={idx} style={styles.featureItem}>
              <View style={[styles.checkCircle, { backgroundColor: plan.accentColor + '15' }]}>
                <Ionicons name="checkmark" size={14} color={plan.accentColor} />
              </View>
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}

          <View style={[styles.subscribeBtn, { backgroundColor: plan.accentColor }]}>
            <Text style={styles.subscribeBtnText}>Choisir {plan.name}</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFF" />
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

const PlanScreen = ({ navigation }: Props) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'sixMonths' | 'yearly'>('sixMonths');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);

  const handleSubscribe = (planName: string) => {
    const plan = plans.find(p => p.name === planName);
    setSelectedPlan(plan);
    setShowPaymentModal(true);
  };

  const finalizeSubscription = async () => {
    setIsProcessingPayment(true);
    // Simulate payment processing
    setTimeout(async () => {
      try {
        await AsyncStorage.setItem('vitala_plan_activated', 'true');
        await AsyncStorage.setItem('vitala_selected_plan', selectedPlan?.id || 'basic');
        setIsProcessingPayment(false);
        setShowPaymentModal(false);
        Alert.alert('🎉 Félicitations !', `Votre plan ${selectedPlan?.name} est maintenant activé.`);
        navigation.navigate('Home');
      } catch (error) {
        console.error('Error saving subscription:', error);
        setIsProcessingPayment(false);
      }
    }, 2000);
  };

  return (
    <View style={styles.container}>
      {/* Dynamic Background */}
      <BackgroundOrbs />

      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 120, paddingTop: 20 }} showsVerticalScrollIndicator={false}>

          <View style={styles.header}>
            <Text style={styles.preTitle}>PASSEZ AU NIVEAU SUPÉRIEUR</Text>
            <Text style={styles.title}>Débloquez Vitalia <Text style={{ color: '#039790' }}>Premium</Text></Text>
            <Text style={styles.subtitle}>Profitez d'une expérience de santé complète sans limites.</Text>
          </View>

          {/* Toggle Monthly/6-Months/Yearly */}
          <View style={styles.cycleSelector}>
            <Pressable 
              onPress={() => setBillingCycle('sixMonths')}
              style={[styles.cycleBtn, billingCycle === 'sixMonths' && styles.cycleBtnActive]}
            >
              <Text style={[styles.cycleBtnText, billingCycle === 'sixMonths' && styles.cycleBtnTextActive]}>6 Mois</Text>
              <View style={styles.cycleBadge}><Text style={styles.cycleBadgeText}>SAVE</Text></View>
            </Pressable>

            <Pressable 
              onPress={() => setBillingCycle('monthly')}
              style={[styles.cycleBtn, billingCycle === 'monthly' && styles.cycleBtnActive]}
            >
              <Text style={[styles.cycleBtnText, billingCycle === 'monthly' && styles.cycleBtnTextActive]}>1 Mois</Text>
            </Pressable>
            
            <Pressable 
              onPress={() => setBillingCycle('yearly')}
              style={[styles.cycleBtn, billingCycle === 'yearly' && styles.cycleBtnActive]}
            >
              <Text style={[styles.cycleBtnText, billingCycle === 'yearly' && styles.cycleBtnTextActive]}>1 An</Text>
              <View style={[styles.cycleBadge, { backgroundColor: '#F59E0B' }]}><Text style={styles.cycleBadgeText}>-20%</Text></View>
            </Pressable>
          </View>

          <View style={{ paddingHorizontal: 20 }}>
            {plans.map(plan => (
              <PlanCard
                key={plan.id}
                plan={plan}
                billingCycle={billingCycle}
                onSubscribe={handleSubscribe}
              />
            ))}
          </View>

          <Text style={styles.footerNote}>
            Annulable à tout moment. Termes et conditions appliqués.
          </Text>

        </ScrollView>

        {/* Payment Modal */}
        <Modal
          visible={showPaymentModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => !isProcessingPayment && setShowPaymentModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.paymentModalContent}>
              <View style={styles.paymentModalHeader}>
                <Text style={styles.paymentModalTitle}>Moyen de paiement</Text>
                <Pressable onPress={() => !isProcessingPayment && setShowPaymentModal(false)} style={styles.closeModalBtn}>
                  <Ionicons name="close" size={24} color="#64748B" />
                </Pressable>
              </View>
              
              <Text style={styles.paymentAmountTitle}>Montant à payer</Text>
              <Text style={styles.paymentAmount}>
                {selectedPlan ? (
                  billingCycle === 'yearly' ? selectedPlan.priceYearly : 
                  billingCycle === 'sixMonths' ? selectedPlan.priceSixMonths : 
                  selectedPlan.priceMonthly
                ) : '--'}
              </Text>

              {isProcessingPayment ? (
                <View style={styles.processingPayment}>
                  <ActivityIndicator size="large" color="#039790" />
                  <Text style={styles.processingText}>Paiement en cours...</Text>
                </View>
              ) : (
                <View style={styles.paymentOptionsGrid}>
                  {[
                    { id: 'wave', name: 'Wave', color: '#1B4DFF', icon: 'cash-outline' },
                    { id: 'orange', name: 'Orange Money', color: '#FF7900', icon: 'cash-outline' },
                    { id: 'momo', name: 'MTN MoMo', color: '#FFCC00', icon: 'cash-outline' },
                    { id: 'moov', name: 'Moov Money', color: '#005D99', icon: 'cash-outline' },
                    { id: 'visa', name: 'Carte Visa', color: '#1A1F71', icon: 'card-outline' },
                  ].map((option) => (
                    <Pressable
                      key={option.id}
                      style={[styles.paymentOption, { borderColor: option.color }]}
                      onPress={finalizeSubscription}
                    >
                      <View style={[styles.paymentIconWrap, { backgroundColor: option.color + '22' }]}>
                        <Ionicons name={option.icon as any} size={24} color={option.color} />
                      </View>
                      <Text style={[styles.paymentOptionText, { color: option.color }]}>{option.name}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>
        </Modal>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <Pressable onPress={() => navigation.navigate('Home')} style={styles.navButton}>
            <Ionicons name="home-outline" size={20} color="#6B7280" />
            <Text style={styles.navItem}>Home</Text>
          </Pressable>

          <Pressable onPress={() => navigation.navigate('Plan')} style={styles.navButton}>
            <Ionicons name="ribbon-outline" size={20} color="#039790" />
            <Text style={[styles.navItem, { color: '#039790', fontWeight: 'bold' }]}>Plan</Text>
          </Pressable>

          <Pressable onPress={() => navigation.navigate('Pharmacie')} style={styles.navButton}>
            <Ionicons name="medkit-outline" size={20} color="#6B7280" />
            <Text style={styles.navItem}>Pharma</Text>
          </Pressable>

          <Pressable onPress={() => navigation.navigate('Pass')} style={styles.navButton}>
            <Ionicons name="qr-code-outline" size={20} color="#6B7280" />
            <Text style={styles.navItem}>Pass</Text>
          </Pressable>
        </View>

      </SafeAreaView>
    </View>
  );
};

export default PlanScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 30,
  },
  preTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },
  cycleSelector: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    padding: 6,
    marginHorizontal: 20,
    marginBottom: 30,
    justifyContent: 'space-between',
  },
  cycleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 14,
    position: 'relative',
  },
  cycleBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cycleBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  cycleBtnTextActive: {
    color: '#1E293B',
  },
  cycleBadge: {
    position: 'absolute',
    top: -8,
    right: 5,
    backgroundColor: '#039790',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  cycleBadgeText: {
    color: '#FFF',
    fontSize: 8,
    fontWeight: '900',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12 },
      android: { elevation: 3 }
    }),
  },
  cardPopular: {
    borderColor: '#F59E0B',
    borderWidth: 2,
    transform: [{ scale: 1.02 }], // Slight scale up for popular
  },
  badgePopular: {
    backgroundColor: '#F59E0B',
    paddingVertical: 4,
    alignItems: 'center',
  },
  badgePopularText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  cardHeader: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  planEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  planName: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  planPrice: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1E293B',
  },
  planPeriod: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  cardBody: {
    padding: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  subscribeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 10,
  },
  subscribeBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
    marginRight: 8,
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 20,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    height: 75,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 30,
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItem: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  // Payment Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  paymentModalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40 },
  paymentModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  paymentModalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  closeModalBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  paymentAmountTitle: { fontSize: 14, color: '#64748B', textAlign: 'center', fontWeight: '600' },
  paymentAmount: { fontSize: 28, color: '#034b42', textAlign: 'center', fontWeight: '900', marginVertical: 8, marginBottom: 24 },
  paymentOptionsGrid: { gap: 12 },
  paymentOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1.5, backgroundColor: '#FAFAFA' },
  paymentIconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  paymentOptionText: { fontSize: 16, fontWeight: '700' },
  processingPayment: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  processingText: { marginTop: 16, fontSize: 16, color: '#039790', fontWeight: '600' },
});
