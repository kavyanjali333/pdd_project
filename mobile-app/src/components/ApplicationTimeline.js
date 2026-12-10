import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export const TRACKING_STAGES = [
  'Draft',
  'Submitted',
  'Under Verification',
  'Documents Required',
  'Processing',
  'Completed',
];

export default function ApplicationTimeline({ currentStatus = 'Draft', history = [] }) {
  const currentIdx = TRACKING_STAGES.indexOf(currentStatus);

  return (
    <View style={styles.container}>
      <View style={styles.stagesGrid}>
        {TRACKING_STAGES.map((stage, idx) => {
          const isCompleted =
            idx < currentIdx || (currentStatus === 'Completed' && idx === currentIdx);
          const isCurrent = idx === currentIdx && currentStatus !== 'Completed';
          const isWarning = stage === 'Documents Required' && currentStatus === 'Documents Required';

          return (
            <View
              key={stage}
              style={[
                styles.stageCard,
                isWarning
                  ? styles.stageWarning
                  : isCompleted
                    ? styles.stageDone
                    : isCurrent
                      ? styles.stageCurrent
                      : styles.stagePending,
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: isWarning
                      ? '#D97706'
                      : isCompleted
                        ? '#059669'
                        : isCurrent
                          ? COLORS.sky600
                          : COLORS.slate200,
                  },
                ]}
              >
                {isWarning ? (
                  <Ionicons name="alert" size={13} color={COLORS.white} />
                ) : isCompleted ? (
                  <Ionicons name="checkmark" size={13} color={COLORS.white} />
                ) : isCurrent ? (
                  <Ionicons name="time-outline" size={13} color={COLORS.white} />
                ) : (
                  <Text style={styles.stepNum}>{idx + 1}</Text>
                )}
              </View>
              <Text style={styles.stageLabel}>{stage}</Text>
            </View>
          );
        })}
      </View>

      {history.length > 0 && (
        <View style={styles.historyBox}>
          <Text style={styles.historyTitle}>STATUS HISTORY & COORDINATOR NOTES</Text>
          {[...history].reverse().map((item, idx) => (
            <View key={idx} style={styles.historyRow}>
              <View style={styles.dot} />
              <View style={{ flex: 1 }}>
                <View style={styles.historyHeader}>
                  <Text style={styles.historyStatus}>{item.status}</Text>
                  <Text style={styles.historyDate}>
                    {item.changedAt ? new Date(item.changedAt).toLocaleDateString() : ''}
                  </Text>
                </View>
                {item.comment ? <Text style={styles.historyComment}>{item.comment}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  stagesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stageCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  stageDone: { backgroundColor: COLORS.emerald50, borderColor: '#A7F3D0' },
  stageCurrent: { backgroundColor: COLORS.sky50, borderColor: COLORS.sky400 },
  stageWarning: { backgroundColor: COLORS.amber50, borderColor: '#FCD34D' },
  stagePending: { backgroundColor: COLORS.slate50, borderColor: COLORS.slate200 },
  iconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: { fontSize: 11, fontWeight: '700', color: COLORS.slate700 },
  stageLabel: { fontSize: 12, fontWeight: '700', color: COLORS.navy900, flex: 1 },
  historyBox: {
    backgroundColor: COLORS.slate50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 12,
    gap: 10,
  },
  historyTitle: { fontSize: 10, fontWeight: '800', color: COLORS.slate500, letterSpacing: 0.6 },
  historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.sky600, marginTop: 5 },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyStatus: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  historyDate: { fontSize: 11, color: COLORS.slate500 },
  historyComment: { fontSize: 12, color: COLORS.slate700, marginTop: 2 },
});
