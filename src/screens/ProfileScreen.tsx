import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPatientProfile, updateMedicalProfile } from '../services/database';
import { calculateIMC } from '../utils/growthMath';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

// Extracted sub-components to prevent re-renders losing focus
const InfoItem = ({ icon, label, value, color, isEditing, editData, setEditData, field, type = 'text', options = [] }: any) => {
    if (isEditing) {
        if (type === 'select') {
            return (
                <View style={styles.infoItem}>
                    <View style={[styles.infoIcon, { backgroundColor: color + '15' }]}>
                        <Ionicons name={icon} size={20} color={color} />
                    </View>
                    <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>{label}</Text>
                        <View style={styles.selectRow}>
                            {options.map((opt: string) => (
                                <TouchableOpacity
                                    key={opt}
                                    style={[
                                        styles.selectBtn,
                                        editData[field] === opt && { backgroundColor: color, borderColor: color }
                                    ]}
                                    onPress={() => setEditData({ ...editData, [field]: opt })}
                                >
                                    <Text style={[styles.selectBtnText, editData[field] === opt && { color: '#FFF' }]}>{opt}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            );
        }

        if (field === 'age') {
            // Extract D/M/Y from date_de_naissance or calculate from age
            const dob = editData.date_de_naissance || '';
            let d = '', m = '', y = '';
            if (dob.includes('-')) {
                const parts = dob.split('-');
                y = parts[0];
                m = parts[1];
                d = parts[2]?.split(' ')[0] || '';
            }

            const updateDob = (newD: string, newM: string, newY: string) => {
                const formattedD = newD.padStart(2, '0');
                const formattedM = newM.padStart(2, '0');
                const newDob = `${newY}-${formattedM}-${formattedD}`;
                setEditData({ ...editData, date_de_naissance: newDob, tempDay: newD, tempMonth: newM, tempYear: newY });
            };

            const currentD = editData.tempDay !== undefined ? editData.tempDay : d;
            const currentM = editData.tempMonth !== undefined ? editData.tempMonth : m;
            const currentY = editData.tempYear !== undefined ? editData.tempYear : y;

            return (
                <View style={styles.infoItem}>
                    <View style={[styles.infoIcon, { backgroundColor: color + '15' }]}>
                        <Ionicons name={icon} size={20} color={color} />
                    </View>
                    <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>{label} (JJ / MM / AAAA)</Text>
                        <View style={styles.dateInputRow}>
                            <TextInput
                                style={styles.dateInput}
                                value={currentD}
                                onChangeText={(val) => updateDob(val.slice(0, 2), currentM, currentY)}
                                placeholder="JJ"
                                keyboardType="numeric"
                                maxLength={2}
                            />
                            <Text style={styles.dateSeparator}>/</Text>
                            <TextInput
                                style={styles.dateInput}
                                value={currentM}
                                onChangeText={(val) => updateDob(currentD, val.slice(0, 2), currentY)}
                                placeholder="MM"
                                keyboardType="numeric"
                                maxLength={2}
                            />
                            <Text style={styles.dateSeparator}>/</Text>
                            <TextInput
                                style={[styles.dateInput, { width: 60 }]}
                                value={currentY}
                                onChangeText={(val) => updateDob(currentD, currentM, val.slice(0, 4))}
                                placeholder="AAAA"
                                keyboardType="numeric"
                                maxLength={4}
                            />
                        </View>
                    </View>
                </View>
            );
        }

        return (
            <View style={styles.infoItem}>
                <View style={[styles.infoIcon, { backgroundColor: color + '15' }]}>
                    <Ionicons name={icon} size={20} color={color} />
                </View>
                <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>{label}</Text>
                    <TextInput
                        style={styles.editInput}
                        value={editData[field]?.toString()}
                        onChangeText={(txt) => setEditData({ ...editData, [field]: txt })}
                        keyboardType={field === 'poids' || field === 'taille' || field === 'telephone' ? 'numeric' : 'default'}
                        autoFocus={false}
                    />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.infoItem}>
            <View style={[styles.infoIcon, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={20} color={color} />
            </View>
            <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value || 'Non renseigné'}</Text>
            </View>
        </View>
    );
};

const InfoSection = ({ title, children }: any) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionCard}>
            {children}
        </View>
    </View>
);

const Divider = () => <View style={styles.divider} />;

const calculateAgeFromDob = (dateString: string) => {
    if (!dateString) return null;
    const today = new Date();
    const birthDate = new Date(dateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
};

export default function ProfileScreen({ navigation }: Props) {
    const [profile, setProfile] = useState<any>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState<any>({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        let data = await getPatientProfile();

        if (!data) {
            // Fallback to AsyncStorage if SQLite fails or is empty
            const localData = await AsyncStorage.getItem('user_profile_local');
            if (localData) {
                data = JSON.parse(localData);
            }
        }

        if (data) {
            setProfile(data);
            setEditData(data);
        }
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const fieldMappings: any = {
                nom: 'nom',
                prenom: 'prenom',
                telephone: 'telephone',
                poids: 'poids',
                taille: 'taille',
                sexe: 'sexe',
                age: 'age',
                groupeSanguin: 'groupeSanguin',
                contact_ice_nom: 'contact_ice_nom',
                contact_ice_tel: 'contact_ice_tel',
            };

            // Special handling for birthdate and age
            if (editData.date_de_naissance && editData.date_de_naissance !== profile.date_de_naissance) {
                const newAge = calculateAgeFromDob(editData.date_de_naissance);
                if (newAge !== null) {
                    await updateMedicalProfile('date_de_naissance', editData.date_de_naissance);
                    await updateMedicalProfile('age', newAge);
                    editData.age = newAge;
                }
            }

            for (const [key, value] of Object.entries(editData)) {
                if (fieldMappings[key] && value !== profile[key] && key !== 'age' && !key.startsWith('temp')) {
                    await updateMedicalProfile(key, value);
                }
            }

            await AsyncStorage.setItem('user_profile_local', JSON.stringify(editData));
            setProfile(editData);
            setIsEditing(false);
            Alert.alert('Succès', 'Profil mis à jour avec succès');
        } catch (error) {
            Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
        } finally {
            setLoading(false);
        }
    };

    if (!profile) return null;

    const imcValue = (profile.poids > 0 && profile.taille > 0) ? calculateIMC(profile.poids, profile.taille) : 0;
    const getImcLabel = (val: number) => {
        if (val === 0) return 'Non calculé';
        if (val < 18.5) return 'Insuffisance pondérale';
        if (val < 25) return 'Poids normal';
        if (val < 30) return 'Surpoids';
        if (val < 35) return 'Obésité modérée';
        if (val < 40) return 'Obésité sévère';
        return 'Obésité morbide';
    };
    const imcColor = imcValue < 18.5 || imcValue >= 25 ? '#EF4444' : '#10B981';

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Mon Profil</Text>
                    <TouchableOpacity
                        onPress={() => isEditing ? handleSave() : setIsEditing(true)}
                        style={[styles.editButton, isEditing && styles.saveButton]}
                    >
                        <Text style={[styles.editButtonText, isEditing && styles.saveButtonText]}>
                            {loading ? '...' : (isEditing ? 'Enregistrer' : 'Modifier')}
                        </Text>
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.avatarContainer}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{profile.prenom?.[0]}{profile.nom?.[0]}</Text>
                        </View>
                        <Text style={styles.name}>{profile.prenom} {profile.nom}</Text>
                        <Text style={styles.idText}>ID: {profile.code_dossier}</Text>
                    </View>

                    <InfoSection title="Informations Personnelles">
                        <InfoItem
                            icon="person-outline" label="Prénom" value={profile.prenom} color="#039790"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="prenom"
                        />
                        <Divider />
                        <InfoItem
                            icon="person-outline" label="Nom" value={profile.nom} color="#039790"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="nom"
                        />
                        <Divider />
                        <InfoItem
                            icon="calendar-outline" label="Âge" value={profile.age ? `${profile.age} ans` : (profile.date_de_naissance ? `${calculateAgeFromDob(profile.date_de_naissance)} ans` : undefined)} color="#F59E0B"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="age"
                        />
                        <Divider />
                        <InfoItem
                            icon="call-outline" label="Téléphone" value={profile.telephone} color="#3B82F6"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="telephone"
                        />
                        <Divider />
                        <InfoItem
                            icon="transgender-outline" label="Sexe" value={profile.sexe === 'M' || profile.sexe === 'Masculin' ? 'Homme' : (profile.sexe === 'F' || profile.sexe === 'Féminin' ? 'Femme' : profile.sexe)} color="#8B5CF6"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="sexe"
                            type="select" options={['Homme', 'Femme']}
                        />
                    </InfoSection>

                    <InfoSection title="Données Médicales">
                        <InfoItem
                            icon="fitness-outline" label="Poids" value={`${profile.poids} kg`} color="#EF4444"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="poids"
                        />
                        <Divider />
                        <InfoItem
                            icon="resize-outline" label="Taille" value={`${profile.taille} cm`} color="#10B981"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="taille"
                        />
                        <Divider />
                        <InfoItem
                            icon="water-outline" label="Groupe Sanguin" value={profile.groupeSanguin} color="#F59E0B"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="groupeSanguin"
                            type="select" options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']}
                        />
                        <Divider />
                        <InfoItem
                            icon="medical-outline" label="IMC (Indice de Masse Corporelle)" 
                            value={imcValue > 0 ? `${imcValue.toFixed(1)} (${getImcLabel(imcValue)})` : 'Non calculé'} 
                            color={imcColor}
                            isEditing={false} // Always read-only
                        />
                    </InfoSection>

                    <InfoSection title="Contact d'Urgence">
                        <InfoItem
                            icon="heart-outline" label="Nom du contact" value={profile.contact_ice_nom} color="#EF4444"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="contact_ice_nom"
                        />
                        <Divider />
                        <InfoItem
                            icon="call-outline" label="Téléphone d'urgence" value={profile.contact_ice_tel} color="#EF4444"
                            isEditing={isEditing} editData={editData} setEditData={setEditData} field="contact_ice_tel"
                        />
                    </InfoSection>
                </ScrollView>
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
    backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    scrollContent: { padding: 20 },
    avatarContainer: { alignItems: 'center', marginBottom: 30 },
    avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#039790', justifyContent: 'center', alignItems: 'center', marginBottom: 15, elevation: 4, shadowColor: '#039790', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
    avatarText: { fontSize: 36, fontWeight: '800', color: '#FFFFFF' },
    name: { fontSize: 24, fontWeight: '900', color: '#1E293B' },
    idText: { fontSize: 14, color: '#64748B', marginTop: 5, fontWeight: '600' },
    section: { marginBottom: 25 },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#64748B', marginLeft: 10, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
    sectionCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 15, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
    infoItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
    infoIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    infoContent: { flex: 1, marginLeft: 15 },
    infoLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
    infoValue: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginTop: 2 },
    editInput: { fontSize: 16, fontWeight: '700', color: '#039790', marginTop: 2, padding: 0 },
    divider: { height: 1, backgroundColor: '#F1F5F9', marginLeft: 55 },
    editButton: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: '#FFFFFF', elevation: 2 },
    editButtonText: { color: '#039790', fontWeight: '800', fontSize: 14 },
    saveButton: { backgroundColor: '#039790' },
    saveButtonText: { color: '#FFFFFF' },
    selectRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 5 },
    selectBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0' },
    selectBtnText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
    dateInputRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
    dateInput: { 
        fontSize: 16, 
        fontWeight: '700', 
        color: '#039790', 
        borderBottomWidth: 1, 
        borderBottomColor: '#E2E8F0',
        width: 40,
        textAlign: 'center',
        paddingVertical: 2
    },
    dateSeparator: { marginHorizontal: 8, fontSize: 18, color: '#64748B', fontWeight: '500' },
});
