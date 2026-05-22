import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';

import CustomBottomComponent from './CustomBottomComponent';
import type { CustomBottomSheetRef } from './CustomBottomComponent';
import { Colors } from '../theme';
import { Fonts } from '../utils';
import { getOfflineSyncDisplayState } from '../utils/courseDashboard';

type Props = {
  bottomSheetRef: React.MutableRefObject<CustomBottomSheetRef | null>;
  pendingCount: number;
  failedCount: number;
  syncError: string | null;
  lastSuccessAt: string | null;
  isSyncing?: boolean;
  onSyncNow: () => void;
  onRetryFailed: () => void;
};

const OfflineSyncCenter = ({
  bottomSheetRef,
  pendingCount,
  failedCount,
  syncError,
  lastSuccessAt,
  isSyncing = false,
  onSyncNow,
  onRetryFailed,
}: Props) => {
  const displayState = useMemo(
    () =>
      getOfflineSyncDisplayState({
        pendingCount,
        deadLetterCount: failedCount,
        syncError,
        lastSuccessAt,
      }),
    [failedCount, lastSuccessAt, pendingCount, syncError],
  );

  const isAttentionState = displayState.tone === 'failed' || displayState.tone === 'pending';
  const shouldRetryFailed = failedCount > 0;

  const handlePrimaryAction = () => {
    if (shouldRetryFailed) {
      onRetryFailed();
      return;
    }

    onSyncNow();
  };

  const StatTile = ({
    label,
    value,
    icon,
    attention,
  }: {
    label: string;
    value: string | number;
    icon: string;
    attention?: boolean;
  }) => (
    <View style={[styles.statTile, attention && styles.statTileAttention]}>
      <View style={[styles.statIcon, attention && styles.statIconAttention]}>
        <Icon name={icon} size={hp(2)} color={attention ? Colors.ink : Colors.neutral1} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text numberOfLines={1} style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <CustomBottomComponent
      ref={bottomSheetRef}
      heightRatio={0.56}
      dismissOnBackdropPress
      enablePanDownToClose
      backgroundColor="transparent"
      bottomOffsetDp={hp(9.4)}>
      <View style={styles.sheetBody}>
        <View style={styles.headerRow}>
          <View style={[styles.statusOrb, isAttentionState && styles.statusOrbAttention]}>
            <Icon
              name={displayState.icon}
              size={hp(3.2)}
              color={isAttentionState ? Colors.ink : Colors.neutral1}
            />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.kicker}>Offline Sync Center</Text>
            <Text style={styles.title}>{displayState.label}</Text>
            <Text style={styles.subtitle}>{displayState.statusMessage}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatTile
            label="Pending"
            value={pendingCount}
            icon="cloud-upload-outline"
            attention={pendingCount > 0}
          />
          <StatTile
            label="Failed"
            value={failedCount}
            icon="alert-circle-outline"
            attention={failedCount > 0 || Boolean(syncError)}
          />
          <StatTile
            label="Status"
            value={lastSuccessAt ? 'Recent' : 'New'}
            icon="checkmark-circle-outline"
          />
        </View>

        <View style={styles.syncSummary}>
          <View>
            <Text style={styles.summaryLabel}>Last synced</Text>
            <Text style={styles.summaryValue}>{displayState.lastSyncedLabel}</Text>
          </View>
          <Icon name="sync-outline" size={hp(2.6)} color={Colors.accentDeep} />
        </View>

        <TouchableOpacity
          testID="offline-sync-primary-action"
          activeOpacity={0.88}
          disabled={isSyncing}
          style={[styles.primaryButton, isAttentionState && styles.primaryButtonAttention]}
          onPress={handlePrimaryAction}>
          <Icon
            name={shouldRetryFailed ? 'refresh-circle' : 'sync-circle'}
            size={hp(2.5)}
            color={isAttentionState ? Colors.ink : Colors.neutral1}
          />
          <Text style={[styles.primaryButtonText, !isAttentionState && styles.primaryButtonTextDark]}>
            {isSyncing ? 'Syncing...' : displayState.primaryActionLabel}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.82}
          style={styles.closeButton}
          onPress={() => bottomSheetRef.current?.close()}>
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </View>
    </CustomBottomComponent>
  );
};

const styles = StyleSheet.create({
  sheetBody: {
    flex: 1,
    marginTop: hp(1),
    borderTopLeftRadius: hp(3),
    borderTopRightRadius: hp(3),
    backgroundColor: Colors.surface,
    paddingHorizontal: wp(5),
    paddingTop: hp(2.4),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusOrb: {
    width: hp(7.2),
    height: hp(7.2),
    borderRadius: hp(3.6),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary3,
  },
  statusOrbAttention: {
    backgroundColor: Colors.accent,
  },
  headerText: {
    flex: 1,
    marginLeft: wp(3),
  },
  kicker: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.6),
    marginTop: hp(0.25),
  },
  subtitle: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.45),
    lineHeight: hp(2.1),
    marginTop: hp(0.4),
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: hp(2.4),
  },
  statTile: {
    flex: 1,
    minHeight: hp(11),
    borderRadius: hp(2),
    backgroundColor: Colors.surfaceMuted,
    padding: wp(2.6),
    marginRight: wp(2),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.06)',
  },
  statTileAttention: {
    backgroundColor: Colors.secondary2,
    borderColor: Colors.secondary2,
  },
  statIcon: {
    width: hp(3.6),
    height: hp(3.6),
    borderRadius: hp(1.8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary3,
  },
  statIconAttention: {
    backgroundColor: Colors.accent,
  },
  statValue: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.35),
    marginTop: hp(1),
  },
  statLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
  },
  syncSummary: {
    marginTop: hp(2),
    borderRadius: hp(2),
    padding: wp(3.5),
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.3),
  },
  summaryValue: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.75),
    marginTop: hp(0.35),
  },
  primaryButton: {
    height: hp(5.8),
    borderRadius: hp(2),
    backgroundColor: Colors.secondary3,
    marginTop: hp(2.1),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonAttention: {
    backgroundColor: Colors.accent,
  },
  primaryButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.75),
    marginLeft: wp(1),
  },
  primaryButtonTextDark: {
    color: Colors.neutral1,
  },
  closeButton: {
    height: hp(5),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: hp(0.8),
  },
  closeButtonText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.55),
  },
});

export default OfflineSyncCenter;
