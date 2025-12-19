import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

export default function TraitementScreen() {
  const navigation = useNavigation<any>();
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <Text style={[styles.title, { marginLeft: 8 }]}>Suivi des traitements</Text>
        </View>
        <Text style={styles.subtitle}>Vos médicaments, posologies et rappels</Text>

        {/* Liste style Pharmacie */}
        <Text style={styles.sectionTitle}>Mes traitements</Text>
        <View style={styles.listContainer}>
          {[{ id: 1, nom: 'Amoxicilline 500mg', detail: '2x/jour · 7 jours' }, { id: 2, nom: 'Vitamine D', detail: '1x/semaine' }, { id: 3, nom: 'Paracétamol 1g', detail: 'si douleur, max 3x/jour' }].map(item => (
            <Pressable
              key={item.id}
              style={styles.listItem}
              onPress={() => navigation.navigate('SuiviTraitement', { id: item.id, nom: item.nom, detail: item.detail })}
            >
              <Ionicons name="medkit-outline" size={24} color="#039790" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{item.nom}</Text>
                <Text style={styles.itemSub}>{item.detail}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24, paddingTop: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 4, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#111', marginBottom: 12, marginTop: 8 },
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
