// src/screens/DepositScreen.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Clipboard,
  Alert,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Deposit'>;

const DepositScreen = ({ navigation }: Props) => {
  const depositCode = 'WALLET-XYZ-20492'; // à générer dynamiquement si besoin
  const [amountStr, setAmountStr] = React.useState<string>('5000');
  const amountNumber = React.useMemo(() => {
    const n = parseFloat(amountStr.replace(/[^0-9.]/g, ''));
    if (isNaN(n) || n <= 0) return 0;
    return Math.floor(n);
  }, [amountStr]);

  // Moyens de dépôt en Côte d'Ivoire
  const METHODS = [
    { key: 'wave', label: 'Wave', color: '#1E90FF', supportsQR: true as const },
    { key: 'orange', label: 'Orange Money', color: '#FF7900', ussd: '*144#' },
    { key: 'mtn', label: 'MTN MoMo', color: '#FFCC00', ussd: '*133#' },
    { key: 'moov', label: 'Moov Money', color: '#00A79D', ussd: '*555#' },
  ];
  type MethodKey = typeof METHODS[number]['key'];
  const [selectedMethod, setSelectedMethod] = React.useState<MethodKey>('wave');

  const handleCopy = () => {
    Clipboard.setString(depositCode);
    Alert.alert('Copié', 'Le code a été copié dans le presse-papier.');
  };

  const handleSubmit = () => {
    if (!amountNumber) {
      Alert.alert('Montant manquant', 'Veuillez saisir un montant valide.');
      return;
    }
    const m = METHODS.find(x => x.key === selectedMethod)!;
    Alert.alert(
      'Demande de dépôt',
      `Méthode: ${m.label}\nMontant: ${amountNumber.toLocaleString('fr-FR')} F CFA\nRéférence: ${depositCode}`
    );
  };

  const handleCopyUSSD = (ussd: string) => {
    Clipboard.setString(ussd);
    Alert.alert('USSD copié', `${ussd} a été copié dans le presse-papier.`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header avec bouton retour (même style que ConsultationScreen) */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color="#111" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.title}>Déposer des fonds</Text>
          </View>
        </View>

        {/* Montant à déposer */}
        <View style={styles.amountWrap}>
          <Text style={styles.methodsLabel}>Montant (F CFA)</Text>
          <View style={styles.amountRow}>
            <Ionicons name="cash-outline" size={18} color="#6B7280" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.amountInput}
              keyboardType="numeric"
              value={amountStr}
              onChangeText={setAmountStr}
              placeholder="Ex: 5000"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </View>

        {/* Sélection du moyen de dépôt */}
        <View style={styles.methodsWrap}>
          <Text style={styles.methodsLabel}>Moyen de dépôt</Text>
          <View style={styles.methodsRow}>
            {METHODS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setSelectedMethod(m.key)}
                style={[
                  styles.methodChip,
                  { borderColor: selectedMethod === m.key ? m.color : '#E5E7EB' },
                ]}
              >
                <View style={[styles.methodDot, { backgroundColor: m.color }]} />
                <Text style={styles.methodText}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Zone centrale: QR (Wave) ou instructions USSD */}
        {selectedMethod === 'wave' ? (
          <View style={styles.qrCard}>
            <QRCode
              value={`${depositCode}|wave|amount=${amountNumber}`}
              size={200}
              color="#000000ff"
              backgroundColor="white"
            />
            <Text style={styles.qrLabel}>Scannez pour déposer via Wave</Text>
          </View>
        ) : (
          <View style={styles.infoBox}>
            {(() => {
              const m = METHODS.find(x => x.key === selectedMethod)!;
              return (
                <>
                  <View style={styles.ussdRow}>
                    <View style={[styles.ussdBadge, { borderColor: m.color }]}>
                      <Ionicons name="call-outline" size={16} color={m.color} style={{ marginRight: 6 }} />
                      <Text style={[styles.ussdText, { color: m.color }]}>{m.ussd}</Text>
                    </View>
                    <Pressable onPress={() => handleCopyUSSD(m.ussd!)} style={styles.copyUssdBtn}>
                      <Ionicons name="copy-outline" size={18} color="#039790" />
                      <Text style={styles.copyUssdText}>Copier</Text>
                    </Pressable>
                  </View>
                  <View style={styles.instructions}>
                    <Ionicons name="information-circle-outline" size={18} color="#6B7280" />
                    <Text style={styles.instructionsText}>
                      Ouvrez {m.label} puis saisissez un paiement de {amountNumber.toLocaleString('fr-FR')} F CFA avec la référence: {depositCode}.
                    </Text>
                  </View>
                </>
              );
            })()}
          </View>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.label}>Code à copier</Text>
          <View style={styles.codeRow}>
            <Text style={styles.codeText}>{depositCode}</Text>
            <Pressable onPress={handleCopy}>
              <Ionicons name="copy-outline" size={22} color="#039790" />
            </Pressable>
          </View>

          <View style={styles.instructions}>
            <Ionicons name="information-circle-outline" size={18} color="#6B7280" />
            <Text style={styles.instructionsText}>
              Utilisez ce QR code ou le code ci-dessus pour effectuer un dépôt sécurisé vers votre portefeuille.
            </Text>
          </View>
        </View>

        {/* Bouton de validation en bas */}
        <Pressable
          disabled={!amountNumber}
          onPress={handleSubmit}
          style={{ borderRadius: 16, overflow: 'hidden', opacity: amountNumber ? 1 : 0.6, marginTop: 8, marginBottom: 12 }}
        >
          <LinearGradient colors={["#238f89ff", "#034b42ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>Valider le dépôt</Text>
          </LinearGradient>
        </Pressable>

      </ScrollView>
    </SafeAreaView>
  );
};

export default DepositScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24, flexGrow: 1 },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  qrCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
      }
    }),
    marginBottom: 30,
  },
  qrLabel: {
    marginTop: 12,
    fontSize: 16,
    color: '#374151',
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
      }
    }),
    marginBottom: 20,
  },
  methodsWrap: {
    marginBottom: 16,
  },
  methodsLabel: { color: '#6B7280', fontSize: 14, fontWeight: '600', marginBottom: 8 },
  methodsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  methodChip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  methodDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  methodText: { color: '#374151', fontSize: 13, fontWeight: '600' },
  amountWrap: { marginBottom: 16 },
  amountRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  amountInput: { flex: 1, fontSize: 16, fontWeight: '700', color: '#111827' },
  ussdRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  ussdBadge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1 },
  ussdText: { fontSize: 13, fontWeight: '800' },
  copyUssdBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E6FFFB', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  copyUssdText: { color: '#039790', fontWeight: '800', marginLeft: 6 },
  label: {
    color: '#6B7280',
    fontSize: 14,
    marginBottom: 6,
    fontWeight: '600',
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  codeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  amount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#039790',
    marginTop: 4,
  },
  instructions: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    padding: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  instructionsText: {
    color: '#4B5563',
    marginLeft: 8,
    fontSize: 14,
    flex: 1,
  },
  ctaBtn: { paddingVertical: 16, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
