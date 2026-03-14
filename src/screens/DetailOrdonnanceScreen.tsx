import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, Pressable } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PharmacyService, Ordonnance, OrdonnanceDetail } from '../services/PharmacyService';
import { getPatientProfile, saveTraitement, updateOrdonnanceStatus } from '../services/database';

type Props = NativeStackScreenProps<RootStackParamList, 'DetailOrdonnance'>;



const etatColor = {
  en_attente: '#FBBF24',
  demande_envoyee: '#3B82F6',
  reponse_recue: '#10B981',
} as const;

const etatLabel = {
  en_attente: 'En attente',
  demande_envoyee: 'Envoyée',
  reponse_recue: 'Réponse reçue',
} as const;

const DetailOrdonnanceScreen = ({ route, navigation }: Props) => {
  const { id } = route.params;
  const [ordonnance, setOrdonnance] = React.useState<Ordonnance | null>(null);
  const [details, setDetails] = React.useState<OrdonnanceDetail[]>([]);
  const [patient, setPatient] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [isActivating, setIsActivating] = React.useState(false);

  const handleActivateTraitement = async () => {
    if (!ordonnance) return;
    setIsActivating(true);
    try {
      for (const med of details) {
        let frequence = 1;
        let rappels = ['08:00'];

        const posStr = (med.posologie || '').toLowerCase();
        if (posStr.includes('matin') && posStr.includes('soir') && posStr.includes('midi')) {
          frequence = 3;
          rappels = ['08:00', '13:00', '20:00'];
        } else if (posStr.includes('matin') && posStr.includes('soir')) {
          frequence = 2;
          rappels = ['08:00', '20:00'];
        } else if (posStr.includes('2')) {
          frequence = 2;
          rappels = ['08:00', '20:00'];
        } else if (posStr.includes('3')) {
          frequence = 3;
          rappels = ['08:00', '13:00', '20:00'];
        } else if (posStr.includes('soir')) {
          frequence = 1;
          rappels = ['20:00'];
        }

        await saveTraitement({
          nom_medicament: med.nom_medicament,
          dosage: med.dosage,
          frequence_journaliere: frequence,
          rappels,
          notes: `Durée: ${med.duree || 'Non spécifiée'}. ${med.instructions || ''}`
        });
      }

      await updateOrdonnanceStatus(ordonnance.id, 'en_cours');

      // Update local state temporarily before redirect
      setOrdonnance({ ...ordonnance, statut: 'en_cours' } as Ordonnance);

      navigation.navigate('Traitement' as any); // Navigate to treatment screen
    } catch (error) {
      console.error('Error activating treatment:', error);
    } finally {
      setIsActivating(false);
    }
  };


  React.useEffect(() => {
    const fetchOrdonnance = async () => {
      setLoading(true);
      try {
        const ordId = typeof id === 'string' ? parseInt(id, 10) : id;
        const o = await PharmacyService.getOrdonnanceById(ordId);
        if (o) {
          setOrdonnance(o);
          const d = await PharmacyService.getOrdonnanceDetails(o.code_ordonnance);
          setDetails(d);
        }

        const p = await getPatientProfile();
        setPatient(p);
      } catch (error) {
        console.error('Error fetching data in DetailOrdonnance:', error);
      }
      setLoading(false);
    };
    fetchOrdonnance();
  }, [id]);

  if (loading) {
    return (
      <View style={[styles.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Chargement de l'ordonnance...</Text>
      </View>
    );
  }

  if (!ordonnance) {
    return (
      <View style={[styles.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ marginBottom: 20, fontSize: 16, color: '#64748B' }}>Ordonnance introuvable.</Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{ padding: 12, backgroundColor: '#0F172A', borderRadius: 10 }}
        >
          <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Retour</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.customHeader}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </Pressable>
        <Text style={styles.headerTitle}>Détails Ordonnance</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.paper}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.clinicName}>STRUCTURE MÉDICALE</Text>
              <Text style={styles.doctorName}>Dr. {ordonnance.medecin}</Text>
              <Text style={styles.doctorMeta}>Médecine spécialisée</Text>
            </View>

            <View style={styles.headerRight}>
              <View style={[styles.statePill, { backgroundColor: etatColor[ordonnance.statut as keyof typeof etatColor] || '#64748B' }]}>
                <Text style={styles.stateText}>{etatLabel[ordonnance.statut as keyof typeof etatLabel] || ordonnance.statut}</Text>
              </View>
              <Text style={styles.paperTitle}>ORDONNANCE</Text>
              <Text style={styles.metaDate}><Ionicons name="calendar-outline" size={14} color="#374151" /> {new Date(ordonnance.date_creation).toLocaleDateString()}</Text>
            </View>
          </View>

          <View style={styles.patientRow}>
            <View>
              <Text style={styles.patientLabel}>Patient</Text>
              <Text style={styles.patientValue}>{(patient?.prenom || patient?.nom) ? `${patient.prenom || ''} ${patient.nom || ''}` : 'Non renseigné'}</Text>
            </View>
            <View style={styles.patientRight}>
              <Text style={styles.patientLabel}>Âge / Sexe</Text>
              <Text style={styles.patientValue}>{patient?.age || '--'} ans · {patient?.sexe || '--'}</Text>
            </View>
          </View>

          <View style={styles.perfLine}>
            {Array.from({ length: 30 }).map((_, i) => (
              <View key={i} style={styles.perfDot} />
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Médicaments prescrits</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.colName, styles.colNom]}>Médicament</Text>
              <Text style={[styles.colName, styles.colDos]}>Dosage</Text>
              <Text style={[styles.colName, styles.colPos]}>Posologie</Text>
              <Text style={[styles.colName, styles.colPrix]}>P.U (XOF)</Text>
            </View>

            {details.map((m) => (
              <View key={m.id} style={styles.tableRow}>
                <View style={[styles.cell, styles.colNom]}>
                  <Text style={styles.medName}>{m.nom_medicament}</Text>
                  {m.instructions ? <Text style={styles.medInstr}>{m.instructions}</Text> : null}
                </View>

                <View style={[styles.cell, styles.colDos]}>
                  <Text style={styles.medBold}>{m.dosage || '--'}</Text>
                  <Text style={styles.smallGrey}>{m.duree || '--'}</Text>
                </View>

                <View style={[styles.cell, styles.colPos]}>
                  <Text style={styles.medPos}>{m.posologie || 'Non spécifiée'}</Text>
                </View>

                <View style={[styles.cell, styles.colPrix]}>
                  <Text style={styles.medBold}>{m.prix ? `${m.prix} XOF` : '-'}</Text>
                </View>
              </View>
            ))}
            {details.length === 0 && (
              <Text style={{ textAlign: 'center', marginVertical: 20, color: '#64748B' }}>Aucun médicament listé.</Text>
            )}
          </View>

          <View style={styles.footer}>
            <View style={styles.notesBox}>
              <Text style={styles.notesTitle}>Observations</Text>
              <Text style={styles.notesText}>{ordonnance.statut === 'en_cours' || ordonnance.statut === 'active' ? 'Suivre le traitement strictement selon la posologie indiquée.' : 'Traitement archivé.'}</Text>
            </View>

            <View style={styles.signBox}>
              <View style={styles.signature}>
                <Text style={styles.signText}>Signature</Text>
                <View style={styles.signLine} />
                <Text style={styles.signDoctor}>Dr. {ordonnance.medecin}</Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.legal}>Ce document est confidentiel. Conservation recommandée 6 mois.</Text>

        {ordonnance.statut !== 'en_cours' && ordonnance.statut !== 'termine' && (
          <Pressable
            onPress={handleActivateTraitement}
            style={({ pressed }) => [
              styles.activateBtn,
              pressed && { opacity: 0.8 },
              isActivating && { opacity: 0.5 }
            ]}
            disabled={isActivating || details.length === 0}
          >
            <Ionicons name="play-circle" size={24} color="#FFF" />
            <Text style={styles.activateBtnText}>{isActivating ? 'Activation en cours...' : 'Activer le traitement'}</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default DetailOrdonnanceScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EFEFF1' },
  container: { padding: 16, alignItems: 'center', paddingBottom: 60 },

  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    backgroundColor: '#EFEFF1',
    paddingBottom: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },

  paper: {
    width: '100%',
    maxWidth: 760,
    backgroundColor: '#FFFDF9',
    borderRadius: 10,
    padding: 18,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 12 },
      android: { elevation: 3 },
      web: { boxShadow: '0 6px 12px rgba(0, 0, 0, 0.08)' },
    }),
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },

  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  headerLeft: { flex: 1 },
  clinicName: { fontSize: 12, fontWeight: '700', color: '#0F172A', letterSpacing: 1.2 },
  doctorName: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 4 },
  doctorMeta: { fontSize: 12, color: '#374151' },
  doctorMetaSmall: { fontSize: 11, color: '#6B7280' },

  headerRight: { alignItems: 'flex-end', justifyContent: 'flex-start', marginLeft: 8 },
  paperTitle: { fontSize: 18, fontWeight: '800', color: '#0B1220', marginTop: 6 },
  metaDate: { fontSize: 12, color: '#374151', marginTop: 6 },

  statePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    marginBottom: 6,
  },
  stateText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  patientRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 12 },
  patientLabel: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  patientValue: { fontSize: 14, color: '#111827', fontWeight: '700' },
  patientRight: { alignItems: 'flex-end' },

  perfLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    justifyContent: 'space-between',
  },
  perfDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 3,
  },

  section: { marginTop: 6 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0B1220', marginBottom: 8 },

  tableHeader: { flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderColor: '#F3F4F6' },
  colName: { color: '#6B7280', fontWeight: '700', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#F8FAFC' },

  cell: { justifyContent: 'center' },
  colNom: { flex: 2 },
  colDos: { flex: 1 },
  colPos: { flex: 1.4 },
  colPrix: { flex: 0.7, alignItems: 'flex-end' },

  medName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  medInstr: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  medBold: { fontSize: 14, fontWeight: '800', color: '#0B1220' },
  medPos: { fontSize: 13, color: '#111827' },
  smallGrey: { fontSize: 12, color: '#6B7280' },

  footer: { flexDirection: 'row', marginTop: 12, alignItems: 'flex-start' },
  notesBox: { flex: 1.6, backgroundColor: '#FAFAFB', padding: 12, borderRadius: 6, borderWidth: 1, borderColor: '#E5E7EB' },
  notesTitle: { fontWeight: '700', fontSize: 14, marginBottom: 6, color: '#0B1220' },
  notesText: { fontSize: 13, color: '#374151' },

  signBox: { flex: 1, alignItems: 'center', justifyContent: 'space-between' },
  signature: { alignItems: 'center' },
  signText: { fontSize: 12, fontWeight: '700', color: '#6B7280', marginBottom: 6 },
  signLine: { width: 120, height: 1, backgroundColor: '#9CA3AF', marginBottom: 6 },
  signDoctor: { fontSize: 12, fontWeight: '600', color: '#111827' },

  stamp: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderColor: '#0F172A',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampText: { fontWeight: '900', fontSize: 10, color: '#0F172A', letterSpacing: 0.6 },

  legal: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 20,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 20,
  },
  activateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#039790',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 10,
    marginHorizontal: 16,
    shadowColor: '#039790',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  activateBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
});

