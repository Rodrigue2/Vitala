import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Animated,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Plan'>;

const plans = [
  {
    id: 'basic',
    name: 'Basic',
    emoji: '💎',
    price: '9,99 €',
    features: ['Accès limité', 'Support Email'],
    color: '#D0E8FF',
    textColor: '#004A9F',
  },
  {
    id: 'premium',
    name: 'Premium',
    emoji: '🚀',
    price: '19,99 €',
    features: ['Tout de Basic', 'Support prioritaire'],
    color: '#FFE4B5',
    textColor: '#A66000',
  },
  {
    id: 'pro',
    name: 'Pro',
    emoji: '🔥',
    price: '29,99 €',
    features: ['Tout de Premium', 'Accès complet', 'Mises à jour VIP'],
    color: '#FFB3B3',
    textColor: '#7A0000',
  },
];

const PlanCard = ({ plan, onSubscribe }: { plan: typeof plans[0]; onSubscribe: (name: string) => void }) => {
  const [scale] = useState(new Animated.Value(1));

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.95,
      useNativeDriver: true,
      friction: 3,
      tension: 40,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 3,
      tension: 40,
    }).start();
  };

  return (
    <Animated.View style={[styles.card, { backgroundColor: plan.color, transform: [{ scale }] }]}>
      <Text style={[styles.planEmoji]}>{plan.emoji}</Text>
      <Text style={[styles.planName, { color: plan.textColor }]}>{plan.name}</Text>
      <Text style={[styles.planPrice, { color: plan.textColor }]}>{plan.price} / mois</Text>
      <View style={styles.featuresList}>
        {plan.features.map((feature, idx) => (
          <View key={idx} style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color={plan.textColor} />
            <Text style={[styles.featureText, { color: plan.textColor }]}>{feature}</Text>
          </View>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
            styles.subscribeButton,
            { backgroundColor: pressed ? plan.textColor : 'transparent' },
        ]}
        onPress={() => alert(`Abonné à ${plan.name}`)}
        >
        {({ pressed }) => (
            <Text
            style={[
                styles.subscribeButtonText,
                { color: pressed ? '#fff' : plan.textColor },
            ]}
            >
            S’abonner
            </Text>
        )}
        </Pressable>

    </Animated.View>
  );
};

const PlanScreen = ({ navigation }: Props) => {
  const handleSubscribe = (planName: string) => {
    Alert.alert('Abonnement', `Vous avez choisi le plan ${planName} ! 🎉`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        <Text style={styles.title}>Choisissez votre abonnement</Text>

        {plans.map(plan => (
          <PlanCard key={plan.id} plan={plan} onSubscribe={handleSubscribe} />
        ))}
      </ScrollView>

      {/* Bottom Navigation */}
  <View style={styles.bottomNav}>
        <Pressable onPress={() => navigation.navigate('Home')} style={styles.navButton}>
          <Ionicons name="home-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Home</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Plan')} style={styles.navButton}>
          <Ionicons name="ribbon-outline" size={20} color="#039790" />
          <Text style={[styles.navItem, { color: '#039790', fontWeight: 'bold' }]}>Plan</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Pharmacie')} style={styles.navButton}>
          <Ionicons name="medkit-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Pharma</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Wallet')} style={styles.navButton}>
          <Ionicons name="card-outline" size={20} color="#6B7280" />
          <Text style={styles.navItem}>Wallet</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default PlanScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111',
    textAlign: 'center',
    marginBottom: 32,
  },
  card: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.15)',
    elevation: 8,
  },
  planEmoji: {
    fontSize: 48,
    textAlign: 'center',
    marginBottom: 16,
  },
  planName: {
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  featuresList: {
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  subscribeButton: {
    borderWidth: 2,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribeButtonText: {
    fontWeight: '800',
    fontSize: 18,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderColor: '#eef1f5ff',
    backgroundColor: '#fff',
  },
  navButton: {
    alignItems: 'center',
  },
  navItem: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
});
