import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

import { getActiveDossierCode, getRendezVousByDossier } from '../services/database';

type Props = NativeStackScreenProps<RootStackParamList, 'HistoriqueRendezVous'>;

export default function HistoriqueRendezVousScreen({ route, navigation }: Props) {
  const { items: propItems } = route.params;
  const [items, setItems] = React.useState<any[]>(propItems || []);
  const [loading, setLoading] = React.useState(!propItems);

  React.useEffect(() => {
    if (!propItems || propItems.length === 0) {
      loadData();
    }
  }, []);

  const loadData = async () => {
    try {
      const code = await getActiveDossierCode();
      if (code) {
        const data = await getRendezVousByDossier(code);
        const adapted = data.map((d: any) => ({
          id: d.id,
          date: d.date_heure,
          note: d.motif,
          clinique: d.nom_clinique || 'En ligne / Autre',
          type_consultation: d.type_consultation,
          modalite: d.modalite
        }));
        setItems(adapted);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const parse = (s: string) => {
    if (!s) return new Date();
    return new Date(s.replace(' ', 'T'));
  };
  const pastSorted = React.useMemo(() => items.slice().sort((a, b) => +parse(b.date) - +parse(a.date)), [items]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <Text style={[styles.title, { marginLeft: 8 }]}>Historique des rendez-vous</Text>
        </View>

        <View style={styles.listContainer}>
          {loading ? (
            <Text style={{ textAlign: 'center', padding: 20, color: '#6B7280' }}>Chargement...</Text>
          ) : pastSorted.length === 0 ? (
            <Text style={{ textAlign: 'center', padding: 20, color: '#6B7280' }}>Aucun rendez-vous trouvé.</Text>
          ) : (
            pastSorted.map((a) => (
              <Pressable key={a.id} style={styles.listItem} onPress={() => navigation.navigate('DetailRendezVous' as any, { id: a.id, date: a.date, note: a.note, clinique: a.clinique, type_consultation: a.type_consultation, modalite: a.modalite })}>
                <Ionicons name="time-outline" size={20} color="#6B7280" style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{a.date}</Text>
                  {!!a.note && <Text style={styles.itemSub}>{a.note}</Text>}
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </Pressable>
            ))
          )}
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
  listContainer: { backgroundColor: '#F9FAFB', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
      }
    }),
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  itemTitle: { fontSize: 16, fontWeight: '600', color: '#111' },
  itemSub: { fontSize: 13, color: '#6B7280' },
});
