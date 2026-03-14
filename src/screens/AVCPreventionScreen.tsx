import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function AVCPreventionScreen() {
    const navigation = useNavigation<any>();

    const renderFastItem = (letter: string, title: string, desc: string, icon: any) => (
        <View style={styles.fastItem}>
            <View style={styles.fastLetterContainer}>
                <Text style={styles.fastLetter}>{letter}</Text>
            </View>
            <View style={styles.fastTextContainer}>
                <Text style={styles.fastTitle}>{title}</Text>
                <Text style={styles.fastDesc}>{desc}</Text>
            </View>
            <Ionicons name={icon} size={32} color="#EF4444" />
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Header */}
                <View style={styles.header}>
                    <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#333" />
                    </Pressable>
                    <Text style={styles.headerTitle}>Prévenir l'AVC</Text>
                    <View style={{ width: 24 }} />
                </View>

                {/* Warning Hero */}
                <View style={styles.heroContainer}>
                    <LinearGradient
                        colors={['#EF4444', '#B91C1C']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroCard}
                    >
                        <View style={styles.heroContent}>
                            <Ionicons name="warning" size={40} color="#fff" />
                            <View style={{ marginLeft: 12 }}>
                                <Text style={styles.heroTitle}>Méthode F.A.S.T</Text>
                                <Text style={styles.heroSubtitle}>Agissez vite, chaque minute compte</Text>
                            </View>
                        </View>
                    </LinearGradient>
                </View>

                {/* FAST Steps */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Signes d'alerte immédiats</Text>
                    {renderFastItem('F', 'Face (Visage)', 'Demandez un sourire. Un côté tombe-t-il ?', 'person-outline')}
                    {renderFastItem('A', 'Arms (Bras)', 'Levez les deux bras. L\'un d\'eux redescend-il ?', 'body-outline')}
                    {renderFastItem('S', 'Speech (Parole)', 'Paroles bizarres ou impossibilité de parler ?', 'chatbubble-ellipses-outline')}
                    {renderFastItem('T', 'Time (Temps)', 'Appelez immédiatement les secours (15 ou 112).', 'alarm-outline')}
                </View>

                {/* Emergency Button */}
                <Pressable style={styles.emergencyBtn} onPress={() => {/* Call emergency */ }}>
                    <LinearGradient
                        colors={['#EF4444', '#DC2626']}
                        style={styles.emergencyGradient}
                    >
                        <Ionicons name="call" size={24} color="#fff" />
                        <Text style={styles.emergencyText}>APPELER LES SECOURS (15)</Text>
                    </LinearGradient>
                </Pressable>

                {/* Prevention Tips */}
                <View style={styles.tipsSection}>
                    <Text style={styles.sectionTitle}>Prévention au quotidien</Text>
                    <View style={styles.tipCard}>
                        <Ionicons name="heart" size={24} color="#EF4444" />
                        <Text style={styles.tipText}>Contrôlez votre tension artérielle régulièrement.</Text>
                    </View>
                    <View style={styles.tipCard}>
                        <Ionicons name="nutrition" size={24} color="#10B981" />
                        <Text style={styles.tipText}>Mangez moins salé et évitez le tabac.</Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FEF2F2' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
    backBtn: { padding: 8, borderRadius: 999, backgroundColor: '#fff' },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#1F2937' },
    heroContainer: { paddingHorizontal: 20, marginBottom: 24 },
    heroCard: { borderRadius: 24, padding: 24 },
    heroContent: { flexDirection: 'row', alignItems: 'center' },
    heroTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
    heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
    sectionContainer: { paddingHorizontal: 20, gap: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 8 },
    fastItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 20, gap: 16 },
    fastLetterContainer: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
    fastLetter: { fontSize: 24, fontWeight: '900', color: '#EF4444' },
    fastTextContainer: { flex: 1 },
    fastTitle: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
    fastDesc: { fontSize: 14, color: '#6B7280' },
    emergencyBtn: { margin: 20, borderRadius: 20, overflow: 'hidden', elevation: 5 },
    emergencyGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 },
    emergencyText: { color: '#fff', fontSize: 18, fontWeight: '900' },
    tipsSection: { paddingHorizontal: 20, marginTop: 10 },
    tipCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12, gap: 12 },
    tipText: { fontSize: 15, color: '#4B5563', flex: 1 },
});
