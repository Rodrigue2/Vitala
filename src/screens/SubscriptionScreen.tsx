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
    Pressable
} from 'react-native';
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
    const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'semiannual'>('monthly');

    const renderPlanCard = (plan: typeof PLANS[0]) => {
        const price = billingPeriod === 'monthly' ? plan.monthlyPrice : plan.sixMonthPrice;
        const periodLabel = billingPeriod === 'monthly' ? '/ mois' : '/ 6 mois';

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

                <View style={styles.priceRow}>
                    <Text style={styles.priceValue}>{price.toLocaleString()}</Text>
                    <Text style={styles.priceCurrency}> CFA</Text>
                    <Text style={styles.pricePeriod}>{periodLabel}</Text>
                </View>

                {billingPeriod === 'semiannual' && (plan.id === 'essentiel' || plan.id === 'famille') && (
                    <Text style={styles.discountText}>(-40% par rapport au tarif mensuel)</Text>
                )}

                {billingPeriod === 'monthly' && (plan.id === 'essentiel' || plan.id === 'famille') && (
                    <Text style={styles.discountText}>(-40% en choisissant le pack 6 mois)</Text>
                )}

                <View style={styles.divider} />

                <View style={styles.featuresList}>
                    {plan.features.map((feature, index) => (
                        <View key={index} style={styles.featureItem}>
                            <Ionicons name="checkmark-circle" size={20} color={plan.color} />
                            <Text style={styles.featureText}>{feature}</Text>
                        </View>
                    ))}
                </View>

                <TouchableOpacity
                    style={[styles.chooseButton, { backgroundColor: plan.color }]}
                    activeOpacity={0.8}
                >
                    <Text style={styles.chooseButtonText}>Sélectionner ce plan</Text>
                </TouchableOpacity>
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

                    {/* Billing Toggle */}
                    <View style={styles.toggleContainer}>
                        <TouchableOpacity
                            style={[styles.toggleBtn, billingPeriod === 'monthly' && styles.toggleBtnActive]}
                            onPress={() => setBillingPeriod('monthly')}
                        >
                            <Text style={[styles.toggleText, billingPeriod === 'monthly' && styles.toggleTextActive]}>Mensuel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.toggleBtn, billingPeriod === 'semiannual' && styles.toggleBtnActive]}
                            onPress={() => setBillingPeriod('semiannual')}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={[styles.toggleText, billingPeriod === 'semiannual' && styles.toggleTextActive]}>6 mois</Text>
                                <View style={styles.promoBadge}>
                                    <Text style={styles.promoBadgeText}>PROMO</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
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

    toggleContainer: { flexDirection: 'row', backgroundColor: '#E2E8F0', borderRadius: 20, padding: 5, marginHorizontal: 60, marginBottom: 30 },
    toggleBtn: { flex: 1, height: 40, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    toggleBtnActive: { backgroundColor: '#FFFFFF', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    toggleText: { fontSize: 14, fontWeight: '700', color: '#64748B' },
    toggleTextActive: { color: '#0F172A' },
    promoBadge: { backgroundColor: '#F87171', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, marginLeft: 6 },
    promoBadgeText: { color: '#FFF', fontSize: 9, fontWeight: '900' },

    plansContainer: { paddingHorizontal: 20, gap: 24 },
    planCard: { backgroundColor: '#FFFFFF', borderRadius: 32, padding: 25, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.08, shadowRadius: 20, position: 'relative', overflow: 'hidden' },
    popularBadge: { position: 'absolute', top: 0, right: 0, paddingHorizontal: 15, paddingVertical: 8, borderBottomLeftRadius: 20 },
    popularBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
    planHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    iconBox: { width: 64, height: 64, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    planTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
    planSubtitle: { fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 },

    priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 20 },
    priceValue: { fontSize: 32, fontWeight: '900', color: '#0F172A' },
    priceCurrency: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    pricePeriod: { fontSize: 16, color: '#64748B', fontWeight: '600', marginLeft: 4 },
    discountText: { fontSize: 12, color: '#10B981', fontWeight: '700', marginTop: -15, marginBottom: 15 },

    divider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 20 },
    featuresList: { gap: 14, marginBottom: 30 },
    featureItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    featureText: { fontSize: 15, color: '#475569', fontWeight: '600', flex: 1 },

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
});

export default SubscriptionScreen;
