import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Easing,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { PharmacyService, Ordonnance } from '../services/PharmacyService';
import { useFocusEffect } from '@react-navigation/native';

// Types
type EtatOrdonnance = 'en_attente' | 'demande_envoyee' | 'reponse_recue' | 'active' | 'archived';

// Labels et couleurs
const etatLabel: Record<EtatOrdonnance, string> = {
  en_attente: 'En attente',
  demande_envoyee: 'Envoyée',
  reponse_recue: 'Réponse reçue',
  active: 'Active',
  archived: 'Archivée',
};

const etatColor: Record<EtatOrdonnance, string> = {
  en_attente: '#FBBF24',
  demande_envoyee: '#3B82F6',
  reponse_recue: '#10B981',
  active: '#10B981',
  archived: '#9CA3AF',
};

const OrdonnancesScreen = () => {
  const navigation = useNavigation<any>();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [ordonnances, setOrdonnances] = useState<Ordonnance[]>([]);
  const [loading, setLoading] = useState(true);

  // KPIs
  const total = ordonnances.length;
  // TODO: Add real logic for 'enAttente' vs 'traitees' once we join with detail_demande
  // For now, assume 'active' means 'en_attente' logic for demo
  const enAttente = ordonnances.filter((o) => o.statut === 'active').length;
  const traitees = ordonnances.filter((o) => o.statut === 'archived').length;

  const loadOrdonnances = async () => {
    setLoading(true);
    const data = await PharmacyService.getAllOrdonnances();
    setOrdonnances(data);
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      loadOrdonnances();
    }, [])
  );

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, []);

  const renderListItem = (item: Ordonnance) => {
    const formattedDate = new Date(item.date_creation).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    const statut = item.statut as EtatOrdonnance;

    return (
      <Pressable
        key={item.id}
        onPress={() => navigation.navigate('DetailOrdonnance', { id: item.id })}
        style={({ pressed }) => [
          styles.listItem,
          pressed && { opacity: 0.9 },
        ]}
      >
        <Ionicons name="document-text-outline" size={24} color={etatColor[statut] || '#666'} style={{ marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.itemTitle}>Ordonnance #{item?.code_ordonnance || item.id}</Text>
          <Text style={styles.itemSub}>{item.medecin} · {formattedDate}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: etatColor[statut] || '#ccc' }]}>
          <Text style={styles.statusText}>{etatLabel[statut] || statut}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" style={{ marginLeft: 8 }} />
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <Text style={[styles.title, { marginLeft: 8 }]}>Mes ordonnances</Text>
        </View>

      </Animated.View>

      <View style={styles.kpiRow}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total</Text>
          <Text style={styles.kpiValue}>{total}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>En attente</Text>
          <Text style={[styles.kpiValue, { color: '#FBBF24' }]}>{enAttente}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Traitées</Text>
          <Text style={[styles.kpiValue, { color: '#10B981' }]}>{traitees}</Text>
        </View>
      </View>

      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>Mes ordonnances ({ordonnances.length})</Text>
          <View style={styles.listContainer}>
            {loading ? (
              <View style={{ padding: 20, alignItems: 'center' }}><Text>Chargement...</Text></View>
            ) : (
              ordonnances.length > 0 ? ordonnances.map(renderListItem) : <Text style={{ padding: 20, textAlign: 'center', color: '#666' }}>Aucune ordonnance trouvée.</Text>
            )}
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
};

export default OrdonnancesScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F7',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0B2221',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
  },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#039790',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#026c60',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 5,
      },
      web: {
        boxShadow: '0 4px 10px rgba(2, 108, 96, 0.3)',
      }
    }),
  },
  newButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
      }
    }),
  },
  kpiLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 6,
    fontWeight: '500',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0B2221',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 12,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  listContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 24,
  },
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
    borderColor: '#E5E7EB',
  },
  itemTitle: { fontSize: 16, fontWeight: '600', color: '#111' },
  itemSub: { fontSize: 13, color: '#6B7280' },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  statusText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
