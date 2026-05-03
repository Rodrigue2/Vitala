import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useFocusEffect } from '@react-navigation/native';

import { getActiveDossierCode, getRendezVousByDossier, deleteRendezVous } from '../services/database';

type Props = NativeStackScreenProps<RootStackParamList, 'HistoriqueRendezVous'>;

export default function HistoriqueRendezVousScreen({ route, navigation }: Props) {
  const { items: propItems } = route.params;
  const [items, setItems] = React.useState<any[]>(propItems || []);
  const [loading, setLoading] = React.useState(!propItems);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const code = await getActiveDossierCode();
      if (code) {
        const data = await getRendezVousByDossier(code);
        const todayStr = new Date().toISOString().split('T')[0];
        const validAdapted = [];

        for (const d of data) {
           const timeStr = d.date_heure.includes('T') ? d.date_heure.split('T')[1]?.substring(0, 5) : d.date_heure.split(' ')[1]?.substring(0, 5);
           const dateStr = d.date_heure.includes('T') ? d.date_heure.split('T')[0] : d.date_heure.split(' ')[0];

           if (dateStr === todayStr && timeStr < "08:00") {
             // Supprimer les données de test
             await deleteRendezVous(d.id);
             continue;
           }

           validAdapted.push({
             id: d.id,
             date: d.date_heure,
             note: d.motif,
             clinique: d.nom_clinique || 'En ligne / Autre',
             type_consultation: d.type_consultation,
             modalite: d.modalite,
             nom_agent: d.nom_agent,
             prenom_agent: d.prenom_agent,
             statut: d.statut
           });
        }
        setItems(validAdapted);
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
  const pastSorted = React.useMemo(() => {
    const now = new Date().getTime();
    return items.slice().sort((a, b) => {
      const tA = +parse(a.date);
      const tB = +parse(b.date);
      const isAFuture = tA >= now - 60 * 60 * 1000;
      const isBFuture = tB >= now - 60 * 60 * 1000;
      
      if (isAFuture && !isBFuture) return -1;
      if (!isAFuture && isBFuture) return 1;
      if (isAFuture && isBFuture) return tA - tB;
      return tB - tA;
    });
  }, [items]);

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
            pastSorted.map((a) => {
              const dateObj = parse(a.date);
              const formattedTime = `${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;
              const formattedDate = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()}`;
              
              const isTeleconsultation = a.type_consultation === 'rdv_programme' && a.modalite === 'video';
              
              return (
                <Pressable 
                  key={a.id} 
                  style={[styles.listItem, { flexDirection: 'column', alignItems: 'stretch' }]} 
                  onPress={() => navigation.navigate('DetailRendezVous' as any, { 
                    id: a.id, date: a.date, note: a.note, clinique: a.clinique, 
                    type_consultation: a.type_consultation, modalite: a.modalite,
                    statut: a.statut
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="time-outline" size={24} color="#039790" style={{ marginRight: 12 }} />
                    <View style={{ flex: 1 }}>
                      {isTeleconsultation && a.nom_agent ? (
                        <Text style={styles.itemTitle}>Téléconsultation avec Dr {a.nom_agent} à {formattedTime}</Text>
                      ) : (
                        <Text style={styles.itemTitle}>{a.date}</Text>
                      )}
                      <Text style={styles.itemSub}>{formattedDate} • {a.note || a.clinique}</Text>
                    </View>
                    {!isTeleconsultation && <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />}
                  </View>
                  
                  {isTeleconsultation && (
                    <Pressable 
                      style={[
                        styles.commencerBtn, 
                        { marginTop: 12, marginLeft: 0, justifyContent: 'center' },
                        a.statut === 'annule' && { backgroundColor: '#9CA3AF' }
                      ]}
                      onPress={() => navigation.navigate('DetailRendezVous' as any, { 
                        id: a.id, date: a.date, note: a.note, clinique: a.clinique, 
                        type_consultation: a.type_consultation, modalite: a.modalite,
                        nom_agent: a.nom_agent, prenom_agent: a.prenom_agent,
                        statut: a.statut
                      })}
                    >
                      <Text style={styles.commencerText}>
                        {a.statut === 'annule' ? 'Annulé' : 'Voir détails et commencer'}
                      </Text>
                      {a.statut !== 'annule' && <Ionicons name="play" size={14} color="#FFF" style={{ marginLeft: 6 }} />}
                    </Pressable>
                  )}
                </Pressable>
              );
            })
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
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 4 },
  itemSub: { fontSize: 13, color: '#6B7280' },
  commencerBtn: {
    backgroundColor: '#039790',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8
  },
  commencerText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700'
  }
});
