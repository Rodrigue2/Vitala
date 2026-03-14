import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'DetailRendezVous'>;

export default function DetailRendezVousScreen({ route, navigation }: Props) {
  const { id, date, note, clinique, type_consultation, modalite } = route.params as any;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <Text style={[styles.title, { marginLeft: 8 }]}>Détail du rendez-vous</Text>
        </View>

        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="calendar-outline" size={22} color="#2563EB" />
            <Text style={[styles.itemTitle, { marginLeft: 10 }]}>{date}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Ionicons name="business-outline" size={20} color="#6B7280" />
            <Text style={[styles.itemSub, { marginLeft: 10 }]}>{clinique || "Non spécifiée"}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Ionicons name={modalite === 'video' ? 'videocam-outline' : 'people-outline'} size={20} color="#6B7280" />
            <Text style={[styles.itemSub, { marginLeft: 10, textTransform: 'capitalize' }]}>{modalite}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Ionicons name="chatbubbles-outline" size={20} color="#6B7280" />
            <Text style={[styles.itemSub, { marginLeft: 10 }]}>{type_consultation === 'appel_direct' ? 'Appel direct' : 'RDV programmé'}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Détails</Text>
          <Text style={styles.infoText}>{note || "Pas de note particulière pour ce rendez-vous."}</Text>
        </View>

        <View style={styles.actionsRow}>
          <Pressable style={[styles.actionBtn, { backgroundColor: '#E5E7EB' }]}>
            <Text style={[styles.actionText, { color: '#111' }]}>Modifier</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, { backgroundColor: '#EF4444' }]}>
            <Text style={[styles.actionText, { color: '#fff' }]}>Annuler</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24, paddingTop: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  title: { fontSize: 20, fontWeight: '900', color: '#0B2221', flexShrink: 1 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#EEF2F7', marginBottom: 12 },
  itemTitle: { fontSize: 16, fontWeight: '800', color: '#111' },
  itemSub: { fontSize: 13, color: '#6B7280' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0B2221', marginBottom: 8 },
  infoText: { fontSize: 14, color: '#374151', marginTop: 2 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  actionBtn: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, marginRight: 10 },
  actionText: { fontSize: 14, fontWeight: '800' },
});
