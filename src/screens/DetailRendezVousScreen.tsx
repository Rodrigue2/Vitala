import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { updateRendezVousStatus, updateRendezVousDate } from '../services/database';

type Props = NativeStackScreenProps<RootStackParamList, 'DetailRendezVous'>;

export default function DetailRendezVousScreen({ route, navigation }: Props) {
  const { id, date, note, clinique, type_consultation, modalite, nom_agent, prenom_agent, statut } = route.params as any;
  const isTeleconsultation = type_consultation === 'rdv_programme' && modalite === 'video';

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempDate, setTempDate] = useState(new Date());

  const getHoursDifference = () => {
    const rdvDate = new Date(date.replace(' ', 'T'));
    const now = new Date();
    return (rdvDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  };

  const handleAnnuler = () => {
    const diff = getHoursDifference();
    if (diff < 36) {
      Alert.alert("Annulation impossible", "Vous ne pouvez pas annuler un rendez-vous moins de 36 heures avant l'heure prévue.");
      return;
    }

    Alert.alert(
      "Confirmer l'annulation",
      "Êtes-vous sûr de vouloir annuler ce rendez-vous ?",
      [
        { text: "Non", style: "cancel" },
        { 
          text: "Oui, annuler", 
          style: "destructive",
          onPress: async () => {
             await updateRendezVousStatus(id, 'annule');
             Alert.alert(
               "RDV Annulé", 
               "Votre rendez-vous a été annulé. Votre paiement vous sera remboursé sur votre compte d'origine sous 24h.", 
               [{ text: "OK", onPress: () => navigation.goBack() }]
             );
          }
        }
      ]
    );
  };

  const handleModifier = () => {
    const diff = getHoursDifference();
    if (diff < 6) {
      Alert.alert("Modification impossible", "Vous ne pouvez pas modifier un rendez-vous moins de 6 heures avant l'heure prévue.");
      return;
    }
    
    setTempDate(new Date(date.replace(' ', 'T')));
    setShowDatePicker(true);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      setTempDate(selectedDate);
      setTimeout(() => setShowTimePicker(true), 100);
    }
  };

  const onTimeChange = async (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (event.type === 'set' && selectedTime) {
      const finalDate = new Date(tempDate);
      finalDate.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);

      if (finalDate.getTime() < new Date().getTime()) {
        Alert.alert("Erreur", "Veuillez choisir une heure valide dans le futur.");
        return;
      }

      const datePart = finalDate.toISOString().split('T')[0];
      const timePart = finalDate.toTimeString().substring(0, 5);
      const newFormatted = `${datePart} ${timePart}:00`;

      await updateRendezVousDate(id, newFormatted);
      Alert.alert("Succès", "Votre rendez-vous a été reporté.", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    }
  };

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
          {statut === 'annule' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, backgroundColor: '#FEE2E2', padding: 8, borderRadius: 8 }}>
              <Ionicons name="close-circle" size={20} color="#EF4444" />
              <Text style={{ marginLeft: 8, color: '#EF4444', fontWeight: 'bold' }}>Rendez-vous annulé</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Détails</Text>
          <Text style={styles.infoText}>{note || "Pas de note particulière pour ce rendez-vous."}</Text>
        </View>

        {statut !== 'annule' && (
          <View style={styles.actionsRow}>
            <Pressable style={[styles.actionBtn, { backgroundColor: '#E5E7EB' }]} onPress={handleModifier}>
              <Text style={[styles.actionText, { color: '#111' }]}>Modifier</Text>
            </Pressable>
            <Pressable style={[styles.actionBtn, { backgroundColor: '#EF4444', marginRight: 0 }]} onPress={handleAnnuler}>
              <Text style={[styles.actionText, { color: '#fff' }]}>Annuler</Text>
            </Pressable>
          </View>
        )}

        {isTeleconsultation && statut !== 'annule' && (
          <Pressable 
            style={[styles.commencerBtn]}
            onPress={() => {
              const dateObj = new Date(date.replace(' ', 'T'));
              const formattedTime = date ? `${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}` : 'Maintenant';
              navigation.navigate('ConsultationCall', { category: 'generaliste' as any, hour: formattedTime, dateKey: date, doctor: { nom: nom_agent || 'Docteur', prenom: prenom_agent || '', specialite: clinique || 'Généraliste' } });
            }}
          >
            <Text style={styles.commencerBtnText}>Commencer</Text>
            <Ionicons name="play" size={16} color="#FFF" style={{ marginLeft: 6 }} />
          </Pressable>
        )}
      </ScrollView>

      {showDatePicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="default"
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

      {showTimePicker && (
        <DateTimePicker
          value={tempDate}
          mode="time"
          display="default"
          onChange={onTimeChange}
        />
      )}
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
  commencerBtn: {
    backgroundColor: '#039790',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20
  },
  commencerBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800'
  }
});
