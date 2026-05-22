import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import {
  Fonts,
  formatTrainingDiaryDate,
  formatTrainingDiaryTime,
  getTrainingDiaryStats,
  type TrainingDiaryAttempt,
} from '../utils';

type Props = {
  attempts: TrainingDiaryAttempt[];
  onAddAttempt: () => void;
  onEditAttempt: (attempt: TrainingDiaryAttempt) => void;
  onDeleteAttempt: (attempt: TrainingDiaryAttempt) => void;
};

const TrendBars = ({
  values,
  tone,
}: {
  values: number[];
  tone: 'time' | 'faults';
}) => {
  if (!values.length) {
    return <View style={styles.emptyTrend} />;
  }

  const max = Math.max(...values, 1);

  return (
    <View style={styles.trendBars}>
      {values.map((value, index) => {
        const height = Math.max(18, Math.round((value / max) * 54));
        return (
          <View
            key={`${tone}-${index}-${value}`}
            testID={`training-diary-trend-${tone}-${index}`}
            style={[
              styles.trendBar,
              tone === 'faults' && styles.trendBarFaults,
              { height },
            ]}
          />
        );
      })}
    </View>
  );
};

const StatTile = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: string;
}) => (
  <View style={styles.statTile}>
    <View style={styles.statIcon}>
      <Icon name={icon} size={hp(1.8)} color={Colors.ink} />
    </View>
    <Text numberOfLines={1} style={styles.statValue}>{value}</Text>
    <Text numberOfLines={1} style={styles.statLabel}>{label}</Text>
  </View>
);

const TrainingDiaryPanel = ({
  attempts,
  onAddAttempt,
  onEditAttempt,
  onDeleteAttempt,
}: Props) => {
  const stats = useMemo(() => getTrainingDiaryStats(attempts), [attempts]);
  const latest = stats.latestAttempt;

  return (
    <View testID="training-diary-panel" style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>Training Diary</Text>
          <Text style={styles.title}>Ride attempts</Text>
        </View>
        <TouchableOpacity
          testID="training-diary-log-attempt"
          activeOpacity={0.86}
          style={styles.addButton}
          onPress={onAddAttempt}
        >
          <Icon name="add-circle" size={hp(2)} color={Colors.ink} />
          <Text style={styles.addButtonText}>Log Attempt</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <StatTile label="Attempts" value={stats.totalAttempts} icon="repeat-outline" />
        <StatTile label="Best time" value={formatTrainingDiaryTime(stats.bestTimeSeconds)} icon="timer-outline" />
        <StatTile
          label="Latest faults"
          value={latest ? `${latest.faults}/${latest.refusals}` : '0/0'}
          icon="flag-outline"
        />
        <StatTile
          label="Latest date"
          value={latest ? formatTrainingDiaryDate(latest.attemptedAt) : 'No date'}
          icon="calendar-outline"
        />
      </View>

      {attempts.length > 1 ? (
        <View style={styles.trendSection}>
          <View style={styles.trendCard}>
            <Text style={styles.trendTitle}>Time trend</Text>
            <TrendBars values={stats.timeTrend} tone="time" />
          </View>
          <View style={styles.trendCard}>
            <Text style={styles.trendTitle}>Fault trend</Text>
            <TrendBars values={stats.faultTrend} tone="faults" />
          </View>
        </View>
      ) : null}

      {attempts.length === 0 ? (
        <View testID="training-diary-empty" style={styles.emptyState}>
          <Icon name="journal-outline" size={hp(3.6)} color={Colors.accentDeep} />
          <Text style={styles.emptyTitle}>No attempts logged yet.</Text>
          <Text style={styles.emptyCopy}>
            Record time, faults, refusals, notes, improvements, and next work after each ride.
          </Text>
        </View>
      ) : (
        attempts.map(attempt => (
          <View key={attempt.id} testID={`training-diary-attempt-${attempt.id}`} style={styles.attemptCard}>
            <View style={styles.attemptHeader}>
              <View>
                <Text style={styles.attemptDate}>{formatTrainingDiaryDate(attempt.attemptedAt)}</Text>
                <Text style={styles.attemptMeta}>
                  {formatTrainingDiaryTime(attempt.actualTimeSeconds)} • {attempt.faults} faults • {attempt.refusals} refusals
                </Text>
              </View>
              <View style={styles.attemptActions}>
                <TouchableOpacity
                  testID={`training-diary-edit-${attempt.id}`}
                  style={styles.actionButton}
                  onPress={() => onEditAttempt(attempt)}
                >
                  <Icon name="create-outline" size={hp(1.7)} color={Colors.ink} />
                </TouchableOpacity>
                <TouchableOpacity
                  testID={`training-diary-delete-${attempt.id}`}
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={() => onDeleteAttempt(attempt)}
                >
                  <Icon name="trash-outline" size={hp(1.7)} color={Colors.neutral1} />
                </TouchableOpacity>
              </View>
            </View>
            {attempt.notes ? <Text style={styles.noteText}>{attempt.notes}</Text> : null}
            {attempt.improved ? (
              <View style={styles.reflectionRow}>
                <Text style={styles.reflectionLabel}>Improved</Text>
                <Text style={styles.reflectionText}>{attempt.improved}</Text>
              </View>
            ) : null}
            {attempt.nextWork ? (
              <View style={styles.reflectionRow}>
                <Text style={styles.reflectionLabel}>Next</Text>
                <Text style={styles.reflectionText}>{attempt.nextWork}</Text>
              </View>
            ) : null}
          </View>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: hp(2.4),
    marginTop: hp(2),
    padding: wp(3.5),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(1.4),
  },
  eyebrow: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.6),
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(4.2),
    marginTop: hp(0.2),
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.accent,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.8),
  },
  addButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: wp(2.8),
    marginLeft: wp(0.8),
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statTile: {
    width: '48.5%',
    borderRadius: hp(1.8),
    backgroundColor: Colors.surfaceMuted,
    padding: wp(2.5),
    marginBottom: hp(1),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.06)',
  },
  statIcon: {
    width: hp(3.4),
    height: hp(3.4),
    borderRadius: hp(1.7),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary2,
  },
  statValue: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
    marginTop: hp(0.8),
  },
  statLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
  },
  trendSection: {
    flexDirection: 'row',
    marginBottom: hp(1),
  },
  trendCard: {
    flex: 1,
    borderRadius: hp(1.7),
    backgroundColor: Colors.surfaceMuted,
    padding: wp(2.4),
    marginRight: wp(1.5),
  },
  trendTitle: {
    color: Colors.inkMuted,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginBottom: hp(0.8),
  },
  trendBars: {
    height: hp(7),
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  trendBar: {
    width: wp(2.8),
    borderRadius: hp(0.65),
    backgroundColor: Colors.accent,
    marginRight: wp(1),
  },
  trendBarFaults: {
    backgroundColor: Colors.warning,
  },
  emptyTrend: {
    height: hp(7),
  },
  emptyState: {
    alignItems: 'center',
    borderRadius: hp(2),
    backgroundColor: Colors.surfaceMuted,
    paddingVertical: hp(2.2),
    paddingHorizontal: wp(4),
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.8),
    marginTop: hp(0.8),
  },
  emptyCopy: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    lineHeight: hp(2),
    textAlign: 'center',
    marginTop: hp(0.5),
  },
  attemptCard: {
    borderRadius: hp(1.8),
    backgroundColor: Colors.surfaceMuted,
    padding: wp(3),
    marginTop: hp(1),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.06)',
  },
  attemptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  attemptDate: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.7),
  },
  attemptMeta: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginTop: hp(0.25),
  },
  attemptActions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: hp(3.4),
    height: hp(3.4),
    borderRadius: hp(1.7),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary2,
    marginLeft: wp(1),
  },
  deleteButton: {
    backgroundColor: Colors.danger,
  },
  noteText: {
    color: Colors.ink,
    fontFamily: Fonts.regular,
    fontSize: hp(1.45),
    lineHeight: hp(2.15),
    marginTop: hp(1),
  },
  reflectionRow: {
    marginTop: hp(0.9),
  },
  reflectionLabel: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    textTransform: 'uppercase',
  },
  reflectionText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.4),
    lineHeight: hp(2),
    marginTop: hp(0.2),
  },
});

export default TrainingDiaryPanel;
