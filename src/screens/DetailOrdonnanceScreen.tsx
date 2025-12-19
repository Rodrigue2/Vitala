import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

type Props = NativeStackScreenProps<RootStackParamList, 'DetailOrdonnance'>;

const fakeOrdonnance = {
  id: 123,
  date: '15 Oct 2025',
  medecin: {
    nom: 'Dr. Assamoi',
    specialite: 'Médecine générale',
    cabinet: 'Cabinet du Parc',
    adresse: '2Plateau, Rue des jardin',
    tel: '+225 0708131414',
  },
  patient: {
    nom: 'Mia Dally',
    age: 3,
    poids: '35 kg',
  },
  etat: 'reponse_recue',
  medicaments: [
    { id: 1, nom: 'Doliprane', dosage: '500 mg', posologie: '2 comp / jour', duree: '5 jours', instructions: 'Après repas', prix: 2500 },
    { id: 2, nom: 'Amoxicilline', dosage: '1 g', posologie: '3 fois / jour', duree: '7 jours', instructions: 'Avant repas', prix: 1240 },
    { id: 3, nom: 'Ibuprofène', dosage: '400 mg', posologie: '3 fois / jour', duree: '5 jours', instructions: 'Après repas', prix: 520 },
    { id: 4, nom: 'Paracétamol', dosage: '1 g', posologie: '1 comp / 6h', duree: '3 jours', instructions: 'Si douleur', prix: 400 },
  ],
  notes: "Reposer. Boire beaucoup d'eau. Revoir si fièvre > 38.5°C",
};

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

const DetailOrdonnanceScreen = ({ route }: Props) => {
  const { id } = route.params;
  const o = fakeOrdonnance;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.paper}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.clinicName}>CABINET DU PARC</Text>
              <Text style={styles.doctorName}>{o.medecin.nom}</Text>
              <Text style={styles.doctorMeta}>{o.medecin.specialite}</Text>
              <Text style={styles.doctorMetaSmall}>{o.medecin.adresse}</Text>
              <Text style={styles.doctorMetaSmall}>{o.medecin.tel}</Text>
            </View>

            <View style={styles.headerRight}>
              <View style={[styles.statePill, { backgroundColor: etatColor[o.etat as keyof typeof etatColor] }]}>
                <Text style={styles.stateText}>{etatLabel[o.etat as keyof typeof etatLabel]}</Text>
              </View>
              <Text style={styles.paperTitle}>ORDONNANCE</Text>
              <Text style={styles.metaDate}><Ionicons name="calendar-outline" size={14} color="#374151" /> {o.date}</Text>
            </View>
          </View>

          <View style={styles.patientRow}>
            <View>
              <Text style={styles.patientLabel}>Patient</Text>
              <Text style={styles.patientValue}>{o.patient.nom}</Text>
            </View>
            <View style={styles.patientRight}>
              <Text style={styles.patientLabel}>Âge / Poids</Text>
              <Text style={styles.patientValue}>{o.patient.age} ans · {o.patient.poids}</Text>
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
              <Text style={[styles.colName, styles.colPrix]}>Prix (XOF)</Text>
            </View>

            {o.medicaments.map((m) => (
              <View key={m.id} style={styles.tableRow}>
                <View style={[styles.cell, styles.colNom]}>
                  <Text style={styles.medName}>{m.nom}</Text>
                  {m.instructions ? <Text style={styles.medInstr}>{m.instructions}</Text> : null}
                </View>

                <View style={[styles.cell, styles.colDos]}>
                  <Text style={styles.medBold}>{m.dosage}</Text>
                  <Text style={styles.smallGrey}>{m.duree}</Text>
                </View>

                <View style={[styles.cell, styles.colPos]}>
                  <Text style={styles.medPos}>{m.posologie}</Text>
                </View>

                <View style={[styles.cell, styles.colPrix]}>
                  <Text style={styles.medBold}>{m.prix}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.footer}>
            <View style={styles.notesBox}>
              <Text style={styles.notesTitle}>Observations</Text>
              <Text style={styles.notesText}>{o.notes}</Text>
            </View>

            <View style={styles.signBox}>
              <View style={styles.signature}>
                <Text style={styles.signText}>Signature</Text>
                <View style={styles.signLine} />
                <Text style={styles.signDoctor}>{o.medecin.nom}</Text>
              </View>

              <View style={styles.stamp}>
                <Text style={styles.stampText}>CABINET</Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.legal}>Ce document est confidentiel. Conservation recommandée 6 mois.</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default DetailOrdonnanceScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EFEFF1' },
  container: { padding: 16, alignItems: 'center', paddingBottom: 60 },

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
  },
});
