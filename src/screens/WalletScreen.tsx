// src/screens/WalletScreen.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<RootStackParamList, 'Wallet'>;

const WalletScreen = ({ navigation }: Props) => {
  const transactions = [
    {
      id: 1,
      type: 'Dépôt',
      amount: 5000,
      date: '15 Oct 2025',
      icon: 'add-circle-outline',
      color: '#10B981',
    },
    {
      id: 2,
      type: 'Consultation',
      amount: -2000,
      date: '13 Oct 2025',
      icon: 'medkit-outline',
      color: '#EF4444',
    },
    {
      id: 3,
      type: 'Pharmacie',
      amount: -1200,
      date: '10 Oct 2025',
      icon: 'cart-outline',
      color: '#F59E0B',
    },
  ];

  // Calculer le solde à partir des transactions
  const balance = transactions.reduce((total, t) => total + t.amount, 0);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Crédit santé</Text>
          <Ionicons name="wallet-outline" size={30} color="#039790" />
        </View>

        {/* Solde principal */}
        <LinearGradient
          colors={['#039790', '#02665E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.balanceCard}
        >
          <Text style={[styles.balanceLabel, { color: '#fff' }]}>Solde disponible</Text>
          <Text style={[styles.balanceAmount, { color: '#fff' }]}>{balance} XOF</Text>

          <View style={styles.actionRow}>
            {/* Bouton Déposer avec dégradé */}
            <Pressable onPress={() => console.log('Déposer')} style={{ borderRadius: 10, overflow: 'hidden' }}>
              <LinearGradient
                colors={['#06b6d4', '#039790']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.actionBtn}
              >
                <Ionicons name="add-circle-outline" size={20} color="#fff" />
                <Text style={styles.actionText}>Déposer</Text>
              </LinearGradient>
            </Pressable>

            {/* Bouton Retirer (rouge uni) */}
            <Pressable
              style={[styles.actionBtn, { backgroundColor: '#EF4444' }]}
              onPress={() => console.log('Retirer')}
            >
              <Ionicons name="arrow-up-outline" size={20} color="#fff" />
              <Text style={styles.actionText}>Retirer</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Historique des transactions */}
        <Text style={styles.sectionTitle}>Transactions</Text>
        <View style={styles.transactionList}>
          {transactions.map((t) => (
            <View key={t.id} style={styles.transactionItem}>
              <View
                style={[styles.transactionIcon, { backgroundColor: `${t.color}20` }]}
              >
                <Ionicons name={t.icon as any} size={22} color={t.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.transactionType}>{t.type}</Text>
                <Text style={styles.transactionDate}>{t.date}</Text>
              </View>
              <Text
                style={[
                  styles.transactionAmount,
                  { color: t.amount > 0 ? '#10B981' : '#EF4444' },
                ]}
              >
                {t.amount > 0 ? `+${t.amount}` : `${t.amount}`}
              </Text>
            </View>
          ))}
        </View>

        {/* Transactions récentes (exemple) */}
        <View style={{ marginTop: 30 }}>
          <Text style={styles.sectionTitle}>Transactions récentes</Text>
          <View style={styles.transactionList}>
            {transactions.slice(0, 5).map((t) => (
              <View key={t.id + '-recent'} style={styles.transactionItem}>
                <View
                  style={[styles.transactionIcon, { backgroundColor: `${t.color}20` }]}
                >
                  <Ionicons name={t.icon as any} size={22} color={t.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.transactionType}>{t.type}</Text>
                  <Text style={styles.transactionDate}>{t.date}</Text>
                </View>
                <Text
                  style={[
                    styles.transactionAmount,
                    {
                      color: t.amount > 0 ? '#10B981' : '#EF4444',
                    },
                  ]}
                >
                  {t.amount > 0 ? `+${t.amount}` : `${t.amount}`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Nav */}
      <View style={styles.bottomNav}>
        <Pressable onPress={() => navigation.navigate('Home')} style={styles.navButton}>
          <Ionicons name="home-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Home</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Plan')} style={styles.navButton}>
          <Ionicons name="ribbon-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Plans</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Pharmacie')} style={styles.navButton}>
          <Ionicons name="medkit-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Pharma</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Wallet')} style={styles.navButton}>
          <Ionicons name="card-outline" size={20} color="#039790" />
          <Text style={[styles.navItem, { color: '#039790', fontWeight: 'bold' }]}>
            Wallet
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default WalletScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#000',
  },
  balanceCard: {
    backgroundColor: '#039790',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 30,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
      }
    }),
  },
  balanceLabel: {
    color: '#D1FAE5',
    fontSize: 16,
  },
  balanceAmount: {
    color: '#FFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 16,
  },
  actionBtn: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 16,
  },
  actionText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 12,
  },
  transactionList: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 10,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      },
      android: {
        elevation: 1,
      },
      web: {
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
      }
    }),
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionType: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#111',
  },
  transactionDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderColor: '#eef1f5ff',
    backgroundColor: '#FFF',
  },
  navButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItem: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
});
