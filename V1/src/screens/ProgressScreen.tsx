import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

const ProgressScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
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

      <ScrollView>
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
    backgroundColor: '#FFFFFF',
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
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    color: '#6B7280',
    marginTop: 4,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: '#007AFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 6,
  },
  toggleInactive: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  toggleActiveText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  toggleInactiveText: {
    color: '#6B7280',
    fontSize: 12,
  },
  card: {
    backgroundColor: '#F8F9FA',
    padding: 20,
    borderRadius: 16,
    marginBottom: 30,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  cardLabel: {
    color: '#6B7280',
    fontSize: 14,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  cardUp: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  progressBarBg: {
    width: '100%',
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
  },
  progressBarFill: {
    height: 6,
    backgroundColor: '#007AFF',
    borderRadius: 3,
  },
  progressText: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  metricLabel: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4,
  },
  metricChange: {
    color: '#007AFF',
    fontSize: 12,
    marginTop: 4,
  },
  metricChangeGray: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 4,
  },
  prCard: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  prTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  prDate: {
    color: '#6B7280',
    marginTop: 4,
  },
  prValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
    color: '#007AFF',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
  },
  navItem: {
    fontSize: 14,
    color: '#6B7280',
  },
  navItemActive: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
});
