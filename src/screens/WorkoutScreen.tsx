import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundOrbs } from '../components/BackgroundOrbs';

const WorkoutScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
      <BackgroundOrbs />

      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backArrow}>←</Text>
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Push Day</Text>
              <Text style={styles.headerTime}>42:15</Text>
            </View>
            <View style={{ width: 40 }}></View>
          </View>

          {/* Rest Timer */}
          <View style={styles.restCard}>
            <Text style={styles.restTitle}>Repos</Text>
            <Text style={styles.restTimer}>1:23</Text>
            <Text style={styles.restNext}>Suivant: Incline Dumbbell Press</Text>
          </View>

          {/* Current Exercise */}
          <View style={styles.exerciseCard}>
            <View style={styles.exerciseHeader}>
              <View>
                <Text style={styles.exerciseName}>Bench Press</Text>
                <Text style={styles.exerciseType}>Pectoraux • Polyarticulaire</Text>
              </View>
              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseSet}>Série 3/4</Text>
                <Text style={styles.exerciseWeight}>84 kg</Text>
              </View>
            </View>

            <View style={styles.inputsContainer}>
              {/* Weight */}
              <View style={styles.inputBlock}>
                <Text style={styles.inputLabel}>Poids (kg)</Text>
                <View style={styles.inputRow}>
                  <TouchableOpacity style={styles.circleButton}>
                    <Text style={styles.circleButtonText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.inputValue}>84</Text>
                  <TouchableOpacity style={styles.circleButton}>
                    <Text style={styles.circleButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Reps */}
              <View style={styles.inputBlock}>
                <Text style={styles.inputLabel}>Reps</Text>
                <View style={styles.inputRow}>
                  <TouchableOpacity style={styles.circleButton}>
                    <Text style={styles.circleButtonText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.inputValue}>8</Text>
                  <TouchableOpacity style={styles.circleButton}>
                    <Text style={styles.circleButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <TouchableOpacity style={styles.completeButton}>
              <Text style={styles.completeText}>Valider la série</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.skipButton}>
              <Text style={styles.skipText}>Passer</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.endButton}>
              <Text style={styles.endText}>Terminer</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default WorkoutScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backArrow: {
    fontSize: 20,
    color: '#0F172A',
    fontWeight: 'bold',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerTime: {
    color: '#64748B',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  restCard: {
    backgroundColor: '#0F172A',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  restTitle: {
    color: '#94A3B8',
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700',
  },
  restTimer: {
    color: '#FFF',
    fontSize: 48,
    fontWeight: '900',
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  restNext: {
    color: '#CBD5E1',
    fontSize: 13,
    opacity: 0.8,
  },
  exerciseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  exerciseName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  exerciseType: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 4,
  },
  exerciseInfo: {
    alignItems: 'flex-end',
  },
  exerciseSet: {
    fontSize: 16,
    fontWeight: '700',
    color: '#039790',
  },
  exerciseWeight: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  inputsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  inputBlock: {
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 30,
    padding: 4,
  },
  circleButton: {
    backgroundColor: '#FFFFFF',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  circleButtonText: {
    fontSize: 20,
    color: '#1E293B',
    fontWeight: '600',
  },
  inputValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginHorizontal: 16,
    color: '#0F172A',
    minWidth: 40,
    textAlign: 'center',
  },
  completeButton: {
    backgroundColor: '#039790',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#039790',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  completeText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
    gap: 16,
  },
  skipButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  skipText: {
    color: '#475569',
    fontWeight: '700',
  },
  endButton: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  endText: {
    color: '#EF4444',
    fontWeight: '700',
  },
});
