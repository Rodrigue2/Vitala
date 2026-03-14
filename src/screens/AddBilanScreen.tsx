import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BilansService, BilanPhysique, BILAN_SECTIONS } from '../services/BilansService';
import { RootStackParamList } from '../navigation/types';

export default function AddBilanScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<RouteProp<RootStackParamList, 'AddBilanScreen'>>();

    const [formData, setFormData] = useState<Partial<BilanPhysique>>(
        route.params?.initialData || {}
    );
    const [isSaving, setIsSaving] = useState(false);

    const handleInputChange = (key: keyof BilanPhysique, value: string) => {
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        try {
            console.log('--- STARTING MANUAL BILAN SAVE ---');
            setIsSaving(true);
            // Ensure we at least have some data
            if (Object.keys(formData).length === 0) {
                console.log('Validation failed: No data entered');
                Alert.alert('Information', 'Veuillez saisir au moins une valeur avant de sauvegarder.');
                setIsSaving(false);
                return;
            }

            // Add default metadata
            const newBilan: Partial<BilanPhysique> = {
                ...formData,
                statut: 'analysed', // Mark as completed since it's manual input
                ...(route.params?.imageUri ? { image_uri: route.params.imageUri } : {})
            };
            console.log('Payload being sent to SQLite:', newBilan);

            const id = await BilansService.saveBilan(newBilan);
            console.log('saveBilan returned ID:', id);

            if (id && id !== -1) {
                console.log('Proceeding to update dynamic fields for ID:', id);
                await BilansService.updateBilan(id, newBilan);
                console.log('updateBilan finished. Displaying success alert.');

                Alert.alert('Succès', 'Le bilan a été enregistré avec succès.', [
                    { text: 'OK', onPress: () => navigation.goBack() }
                ]);
            } else {
                console.error('Invalid ID returned from saveBilan, aborting.');
                Alert.alert('Erreur', 'Impossible de créer le bilan.');
            }
        } catch (error) {
            console.error('Error saving manual bilan:', error);
            Alert.alert('Erreur', 'Impossible de sauvegarder le bilan.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <View style={s.container}>
            <SafeAreaView style={{ flex: 1 }}>
                {/* Header */}
                <View style={s.headerRow}>
                    <Pressable onPress={() => navigation.goBack()} style={s.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </Pressable>
                    <Text style={s.headerTitle}>Saisie Manuelle</Text>
                    <Pressable onPress={handleSave} disabled={isSaving} style={s.saveBtn}>
                        <Text style={s.saveBtnText}>{isSaving ? 'Enregistrement...' : 'Enregistrer'}</Text>
                    </Pressable>
                </View>

                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
                >
                    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                        <View style={s.infoBox}>
                            <Ionicons name="information-circle" size={20} color="#039790" />
                            <Text style={s.infoText}>
                                Remplissez uniquement les champs pour lesquels vous avez des résultats. Laissez les autres vides.
                            </Text>
                        </View>

                        {/* General Info */}
                        <View style={s.section}>
                            <View style={s.sectionHeader}>
                                <Text style={s.sectionEmoji}>📋</Text>
                                <Text style={s.sectionTitle}>Informations Générales</Text>
                            </View>
                            <View style={s.inputGroup}>
                                <Text style={s.label}>Laboratoire</Text>
                                <TextInput
                                    style={s.input}
                                    placeholder="Nom du laboratoire"
                                    value={formData.laboratoire || ''}
                                    onChangeText={(val) => handleInputChange('laboratoire', val)}
                                />
                            </View>
                            <View style={s.inputGroup}>
                                <Text style={s.label}>Notes du Médecin</Text>
                                <TextInput
                                    style={[s.input, { height: 80, textAlignVertical: 'top' }]}
                                    placeholder="Commentaire clinique, résumé..."
                                    multiline
                                    value={formData.notes_ia || ''}
                                    onChangeText={(val) => handleInputChange('notes_ia', val)}
                                />
                            </View>
                        </View>

                        {/* Dynamic Sections from BilansService */}
                        {BILAN_SECTIONS.map((section) => (
                            <View key={section.key} style={s.section}>
                                <View style={s.sectionHeader}>
                                    <Text style={s.sectionEmoji}>{section.emoji}</Text>
                                    <Text style={s.sectionTitle}>{section.title}</Text>
                                </View>

                                {section.fields.map((field) => (
                                    <View key={field.key} style={s.inputGroup}>
                                        <Text style={s.label}>{field.label} {field.unit ? `(${field.unit})` : ''}</Text>

                                        {field.type === 'select' && field.options ? (
                                            <View style={s.optionsContainer}>
                                                {field.options.map(opt => (
                                                    <Pressable
                                                        key={opt}
                                                        style={[s.optionChip, formData[field.key as keyof BilanPhysique] === opt && s.optionChipActive]}
                                                        onPress={() => handleInputChange(field.key as keyof BilanPhysique, opt)}
                                                    >
                                                        <Text style={[s.optionText, formData[field.key as keyof BilanPhysique] === opt && s.optionTextActive]}>
                                                            {opt}
                                                        </Text>
                                                    </Pressable>
                                                ))}
                                            </View>
                                        ) : (
                                            <TextInput
                                                style={s.input}
                                                placeholder={field.label}
                                                keyboardType={field.unit ? "numeric" : "default"}
                                                value={(formData[field.key as keyof BilanPhysique] as string) || ''}
                                                onChangeText={(val) => handleInputChange(field.key as keyof BilanPhysique, val)}
                                            />
                                        )}
                                    </View>
                                ))}
                            </View>
                        ))}

                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
    saveBtn: { backgroundColor: '#039790', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
    saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },

    infoBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDFA', padding: 16, borderRadius: 12, marginBottom: 20, gap: 12 },
    infoText: { flex: 1, color: '#0F766E', fontSize: 14, lineHeight: 20 },

    section: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 },
    sectionEmoji: { fontSize: 20 },
    sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },

    inputGroup: { marginBottom: 16 },
    label: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 8 },
    input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#0F172A' },

    optionsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    optionChip: { backgroundColor: '#F1F5F9', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'transparent' },
    optionChipActive: { backgroundColor: '#F0FDFA', borderColor: '#039790' },
    optionText: { color: '#64748B', fontSize: 14, fontWeight: '600' },
    optionTextActive: { color: '#039790', fontWeight: '700' },
});
