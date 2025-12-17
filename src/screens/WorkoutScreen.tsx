import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

const WorkoutScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Push Day</Text>
          <Text style={styles.headerTime}>42:15</Text>
        </View>
        <View style={{ width: 30 }}></View>
      </View>

      {/* Rest Timer */}
      <View style={styles.restCard}>
        <Text style={styles.restTitle}>Rest Time</Text>
        <Text style={styles.restTimer}>1:23</Text>
        <Text style={styles.restNext}>Next: Incline Dumbbell Press</Text>
      </View>

      {/* Current Exercise */}
      <View style={styles.exerciseCard}>
        <View style={styles.exerciseHeader}>
          <View>
            <Text style={styles.exerciseName}>Bench Press</Text>
            <Text style={styles.exerciseType}>Chest • Compound</Text>
          </View>
          <View style={styles.exerciseInfo}>
            <Text style={styles.exerciseSet}>Set 3/4</Text>
            <Text style={styles.exerciseWeight}>185 lbs</Text>
          </View>
        </View>

        <View style={styles.inputsContainer}>
          {/* Weight */}
          <View style={styles.inputBlock}>
            <Text style={styles.inputLabel}>Weight</Text>
            <View style={styles.inputRow}>
              <TouchableOpacity style={styles.circleButton}>
                <Text style={styles.circleButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.inputValue}>185</Text>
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
          <Text style={styles.completeText}>Complete Set</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.skipButton}>
          <Text style={styles.skipText}>Skip Exercise</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.endButton}>
          <Text style={styles.endText}>End Workout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default WorkoutScreen;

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
    alignItems: 'center',
    marginBottom: 20,
  },
  backArrow: {
    fontSize: 24,
    color: '#000',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  headerTime: {
    color: '#6B7280',
    fontSize: 14,
  },
  restCard: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  restTitle: {
    color: '#FFF',
    fontSize: 14,
  },
  restTimer: {
    color: '#FFF',
    fontSize: 32,
    fontWeight: 'bold',
  },
  restNext: {
    color: '#CDE3FF',
    fontSize: 12,
  },
  exerciseCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  exerciseName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  exerciseType: {
    color: '#6B7280',
    fontSize: 14,
  },
  exerciseInfo: {
    alignItems: 'flex-end',
  },
  exerciseSet: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  exerciseWeight: {
    fontSize: 12,
    color: '#6B7280',
  },
  inputsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  inputBlock: {
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleButton: {
    backgroundColor: '#E5E7EB',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleButtonText: {
    fontSize: 20,
    color: '#374151',
  },
  inputValue: {
    fontSize: 22,
    fontWeight: 'bold',
    marginHorizontal: 10,
    color: '#000',
  },
  completeButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  completeText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  skipButton: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 14,
    marginRight: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  skipText: {
    color: '#000',
    fontWeight: '600',
  },
  endButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    paddingVertical: 14,
    marginLeft: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  endText: {
    color: '#FFF',
    fontWeight: '600',
  },
});
