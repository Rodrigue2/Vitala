import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    Platform,
    Animated,
    ImageBackground,
    Pressable,
    Modal,
    ActivityIndicator,
    Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Subscription' | 'Plan'>;
const { width } = Dimensions.get('window');

const PLANS = [
    {
        id: 'essentiel',
        title: 'Vitalia Essentiel',
        monthlyPrice: 2000,
        sixMonthPrice: 5000,
        color: '#3B82F6',
        icon: 'shield-checkmark',
        features: [
            'Accès à la protection Vitalia',
            'Alertes santé personnalisées',
            'Orientation médicale'
        ]
    },
    {
        id: 'famille',
        title: 'Vitalia Famille',
        subtitle: 'Jusqu\'à 5 personnes',
        monthlyPrice: 5000,
        sixMonthPrice: 18000,
        color: '#039790',
        icon: 'people',
        isPopular: true,
        features: [
            'Tout le pack Vitalia Essentiel',
            'Téléconsultation (2 gratuites / mois)',
            'Rapport médical trimestriel'
        ]
    },
    {
        id: 'premium',
        title: 'Vitalia Premium',
        subtitle: 'Sérénité Totale',
        monthlyPrice: 10000,
        sixMonthPrice: 50000,
        color: '#8B5CF6',
        icon: 'star',
        features: [
            'Tout le pack Vitalia Famille',
            'Téléconsultation (5 gratuites / mois)',
            'Visite médicale annuelle gratuite',
            'Accompagnement personnalisé',
            'Ligne médicale dédiée',
            'Rapport médical trimestriel'
        ]
    }
];

const SubscriptionScreen = ({ navigation }: Props) => {
    const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'semiannual'>('semiannual');
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<any>(null);

    const handleSelectPlan = (plan: typeof PLANS[0], period: 'monthly' | 'semiannual') => {
        setBillingPeriod(period);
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
                Alert.alert('🎉 Félicitations !', `Votre plan ${selectedPlan?.title} est maintenant activé.`);
                navigation.navigate('Home');
            } catch (error) {
                console.error('Error saving subscription:', error);
                setIsProcessingPayment(false);
            }
        }, 2000);
    };

    const renderPlanCard = (plan: typeof PLANS[0]) => {
        return (
            <View key={plan.id} style={styles.planCard}>
                {plan.isPopular && (
                    <View style={[styles.popularBadge, { backgroundColor: plan.color }]}>
                        <Text style={styles.popularBadgeText}>RECOMMANDÉ</Text>
                    </View>
                )}

                <View style={styles.planHeader}>
                    <View style={[styles.iconBox, { backgroundColor: plan.color + '15' }]}>
                        <Ionicons name={plan.icon as any} size={32} color={plan.color} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 15 }}>
                        <Text style={styles.planTitle}>{plan.title}</Text>
                        {plan.subtitle && <Text style={styles.planSubtitle}>{plan.subtitle}</Text>}
                    </View>
                </View>

                {/* Dual Pricing Options */}
                <View style={styles.dualPricingContainer}>
                    {/* Monthly Option */}
                    <TouchableOpacity
                        style={styles.priceOption}
                        onPress={() => handleSelectPlan(plan, 'monthly')}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.optionLabel}>PACK MENSUEL</Text>
                        <View style={styles.optionPriceRow}>
                            <Text style={styles.optionPriceValue}>{plan.monthlyPrice.toLocaleString()}</Text>
                            <Text style={styles.optionPriceCurrency}> CFA</Text>
                        </View>
                        <Text style={styles.optionPricePeriod}>/ mois</Text>
                    </TouchableOpacity>

                    {/* 6-Month Promo Option */}
                    <TouchableOpacity
                        style={[styles.priceOption, styles.priceOptionPromo]}
                        onPress={() => handleSelectPlan(plan, 'semiannual')}
                        activeOpacity={0.7}
                    >
                        <View style={styles.promoLabelRow}>
                            <Text style={[styles.optionLabel, { color: '#B45309' }]}>PACK 6 MOIS</Text>
                            <View style={styles.miniPromoBadge}><Text style={styles.miniPromoBadgeText}>PROMO</Text></View>
                        </View>
                        <View style={styles.optionPriceRow}>
                            <Text style={[styles.optionPriceValue, { color: '#B45309' }]}>{plan.sixMonthPrice.toLocaleString()}</Text>
                            <Text style={[styles.optionPriceCurrency, { color: '#B45309' }]}> CFA</Text>
                        </View>
                        <Text style={styles.optionPricePeriod}>/ 6 mois</Text>
                        <Text style={styles.promoBreakdownText}>
                            (soit {Math.ceil(plan.sixMonthPrice / 6).toLocaleString()} CFA/mois)
                        </Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                <View style={styles.featuresList}>
                    {plan.features.map((feature, index) => (
                        <View key={index} style={styles.featureItem}>
                            <Ionicons name="checkmark-circle" size={20} color={plan.color} />
                            <Text style={styles.featureText}>{feature}</Text>
                        </View>
                    ))}
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Plans Vitalia</Text>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.introSection}>
                        <Text style={styles.introTitle}>Choisissez votre niveau de protection</Text>
                        <Text style={styles.introSubtext}>Des solutions adaptées pour vous et votre famille</Text>
                    </View>


                    <View style={styles.plansContainer}>
                        {PLANS.map(renderPlanCard)}
                    </View>

                    <View style={styles.disclaimerContainer}>
                        <Text style={styles.disclaimerText}>
                            Les tarifs sont exprimés en Francs CFA. La résiliation est possible à tout moment depuis vos paramètres.
                        </Text>
                    </View>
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
                                    (billingPeriod === 'monthly' ? selectedPlan.monthlyPrice : selectedPlan.sixMonthPrice).toLocaleString() + ' CFA'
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

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
    backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    scrollContent: { paddingBottom: 40 },
    introSection: { paddingHorizontal: 25, marginTop: 20, marginBottom: 30, alignItems: 'center' },
    introTitle: { fontSize: 26, fontWeight: '900', color: '#0F172A', textAlign: 'center', lineHeight: 34 },
    introSubtext: { fontSize: 16, color: '#64748B', textAlign: 'center', marginTop: 10, fontWeight: '500' },

    // Dual Pricing
    dualPricingContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    priceOption: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        padding: 12,
        borderWidth: 1.5,
        borderColor: '#E2E8F0',
        alignItems: 'center',
    },
    priceOptionPromo: {
        backgroundColor: '#FFFBEB',
        borderColor: '#F59E0B',
    },
    optionLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: '#64748B',
        marginBottom: 4,
        letterSpacing: 0.5,
    },
    promoLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 2,
    },
    miniPromoBadge: {
        backgroundColor: '#F87171',
        paddingHorizontal: 4,
        paddingVertical: 1,
        borderRadius: 4,
    },
    miniPromoBadgeText: {
        color: '#FFF',
        fontSize: 7,
        fontWeight: '900',
    },
    optionPriceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    optionPriceValue: {
        fontSize: 18,
        fontWeight: '900',
        color: '#1E293B',
    },
    optionPriceCurrency: {
        fontSize: 10,
        fontWeight: '800',
        color: '#1E293B',
    },
    optionPricePeriod: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
    },
    promoBreakdownText: {
        fontSize: 9,
        color: '#D97706',
        fontWeight: '700',
        marginTop: 4,
        textAlign: 'center',
    },

    plansContainer: { paddingHorizontal: 20, gap: 24 },
    planCard: { backgroundColor: '#FFFFFF', borderRadius: 32, padding: 25, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.08, shadowRadius: 20, position: 'relative', overflow: 'hidden' },
    popularBadge: { position: 'absolute', top: 0, right: 0, paddingHorizontal: 15, paddingVertical: 8, borderBottomLeftRadius: 20 },
    popularBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
    planHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    iconBox: { width: 64, height: 64, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    planTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
    planSubtitle: { fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 },

    divider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 20 },
    featuresList: { gap: 14, marginBottom: 10 },
    featureItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    featureText: { fontSize: 13, color: '#475569', fontWeight: '600', flex: 1 },

    chooseButton: { height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
    chooseButtonText: { color: '#FFF', fontSize: 17, fontWeight: '800' },

    disclaimerContainer: { paddingHorizontal: 40, marginTop: 30 },
    disclaimerText: { fontSize: 12, color: '#94A3B8', textAlign: 'center', lineHeight: 18, fontWeight: '500' },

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
        paddingHorizontal: 40,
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

export default SubscriptionScreen;
