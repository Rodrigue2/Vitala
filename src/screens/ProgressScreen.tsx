import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

const ProgressScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none"><BackgroundOrbs /></View>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Progress</Text>
          <Text style={styles.subtitle}>Your fitness journey</Text>
        </View>
        <View style={styles.toggleContainer}>
          <TouchableOpacity style={styles.toggleActive}>
            <Text style={styles.toggleActiveText}>Week</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toggleInactive}>
            <Text style={styles.toggleInactiveText}>Month</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Weekly Overview */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardValue}>5/7</Text>
              <Text style={styles.cardLabel}>Workouts this week</Text>
            </View>
            <View style={styles.cardRight}>
              <Text style={styles.cardUp}>+2</Text>
              <Text style={styles.cardLabel}>vs last week</Text>
            </View>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: '71%' }]} />
          </View>
          <Text style={styles.progressText}>71% of weekly goal</Text>
        </View>

        {/* Key Metrics */}
        <Text style={styles.sectionTitle}>This Week</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>4.2h</Text>
            <Text style={styles.metricLabel}>Total Time</Text>
            <Text style={styles.metricChange}>+18%</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>142</Text>
            <Text style={styles.metricLabel}>Total Sets</Text>
            <Text style={styles.metricChange}>+12%</Text>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>52k</Text>
            <Text style={styles.metricLabel}>Volume (lbs)</Text>
            <Text style={styles.metricChange}>+8%</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>48m</Text>
            <Text style={styles.metricLabel}>Avg Duration</Text>
            <Text style={styles.metricChangeGray}>-2%</Text>
          </View>
        </View>

        {/* Recent PRs */}
        <Text style={styles.sectionTitle}>Recent PRs</Text>
        <View style={styles.prCard}>
          <Text style={styles.prTitle}>Bench Press</Text>
          <Text style={styles.prDate}>3 days ago</Text>
          <Text style={styles.prValue}>195 lbs (+10 lbs)</Text>
        </View>
        <View style={styles.prCard}>
          <Text style={styles.prTitle}>Squat</Text>
          <Text style={styles.prDate}>1 week ago</Text>
          <Text style={styles.prValue}>225 lbs (+15 lbs)</Text>
        </View>
        <View style={styles.prCard}>
          <Text style={styles.prTitle}>Deadlift</Text>
          <Text style={styles.prDate}>2 weeks ago</Text>
          <Text style={styles.prValue}>275 lbs (+20 lbs)</Text>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity onPress={() => navigation.navigate('Home')}>
          <Text style={styles.navItem}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Workout')}>
          <Text style={styles.navItem}>Workout</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Progress')}>
          <Text style={[styles.navItem, styles.navItemActive]}>Progress</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ProgressScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0F172A',
  },
  subtitle: {
    color: '#64748B',
    marginTop: 4,
    fontWeight: '500',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: '#0F172A',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 6,
  },
  toggleInactive: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  toggleActiveText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  toggleInactiveText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 24,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardLabel: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  cardUp: {
    fontSize: 18,
    color: '#10B981',
    fontWeight: 'bold',
  },
  progressBarBg: {
    width: '100%',
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
  },
  progressBarFill: {
    height: 8,
    backgroundColor: '#0F172A',
    borderRadius: 4,
  },
  progressText: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 8,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  metricLabel: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  metricChange: {
    color: '#10B981',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '700',
  },
  metricChangeGray: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  prCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  prTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  prDate: {
    color: '#94A3B8',
    marginTop: 2,
    fontSize: 13,
  },
  prValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 8,
    color: '#039790',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    height: 75,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 40,
  },
  navItem: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  navItemActive: {
    color: '#039790',
    fontWeight: '700',
  },
});
