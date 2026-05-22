import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme';
import {
  Fonts,
  formatTrainingDiaryDate,
  validateTrainingDiaryDraft,
  type TrainingDiaryAttempt,
  type TrainingDiaryDraft,
} from '../utils';
import CustomBottomComponent, { type CustomBottomSheetRef } from './CustomBottomComponent';

type Props = {
  bottomSheetRef: React.RefObject<CustomBottomSheetRef | null>;
  courseName?: string;
  editingAttempt?: TrainingDiaryAttempt | null;
  onSave: (draft: TrainingDiaryDraft, existingId?: string) => void | Promise<void>;
};

const toDateInput = (value?: string) => {
  const timestamp = value ? new Date(value).getTime() : Date.now();
  const date = new Date(Number.isFinite(timestamp) ? timestamp : Date.now());
  return date.toISOString().slice(0, 10);
};

const TrainingDiaryAttemptSheet = ({
  bottomSheetRef,
  courseName,
  editingAttempt,
  onSave,
}: Props) => {
  const initialDraft = useMemo<TrainingDiaryDraft>(
    () => ({
      attemptedAt: toDateInput(editingAttempt?.attemptedAt),
      actualTimeSeconds: editingAttempt ? String(editingAttempt.actualTimeSeconds) : '',
      faults: editingAttempt ? String(editingAttempt.faults) : '0',
      refusals: editingAttempt ? String(editingAttempt.refusals) : '0',
      notes: editingAttempt?.notes || '',
      improved: editingAttempt?.improved || '',
      nextWork: editingAttempt?.nextWork || '',
    }),
    [editingAttempt],
  );
  const [draft, setDraft] = useState<TrainingDiaryDraft>(initialDraft);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    setDraft(initialDraft);
    setErrorText('');
  }, [initialDraft]);

  const updateDraft = (key: keyof TrainingDiaryDraft, value: string) => {
    setDraft(current => ({ ...current, [key]: value }));
  };

  const handleSave = async () => {
    const validation = validateTrainingDiaryDraft(draft);
    if (!validation.valid) {
      setErrorText(validation.errors[0]);
      return;
    }

    try {
      await onSave(draft, editingAttempt?.id);
      bottomSheetRef.current?.close();
    } catch (error: any) {
      setErrorText(error?.message || 'Failed to save attempt.');
    }
  };

  const renderInput = (
    label: string,
    key: keyof TrainingDiaryDraft,
    placeholder: string,
    multiline = false,
    keyboardType: 'default' | 'numeric' = 'default',
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        testID={`training-diary-input-${String(key)}`}
        value={String(draft[key] ?? '')}
        onChangeText={value => updateDraft(key, value)}
        placeholder={placeholder}
        placeholderTextColor={Colors.neutral3}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[styles.input, multiline && styles.textArea]}
      />
    </View>
  );

  return (
    <CustomBottomComponent
      ref={bottomSheetRef}
      heightRatio={0.88}
      backgroundColor={Colors.secondary3}
      backdropColor={Colors.overlay}
      cornerRadiusDp={hp(2.8)}
      bottomOffsetDp={hp(9.4)}
    >
      <ScrollView
        testID="training-diary-attempt-sheet"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Icon name="journal" size={hp(2.5)} color={Colors.ink} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>Training Diary</Text>
            <Text numberOfLines={1} style={styles.title}>
              {editingAttempt ? 'Edit attempt' : 'Log attempt'}
            </Text>
            <Text numberOfLines={1} style={styles.subtitle}>
              {courseName || 'Course'} • {formatTrainingDiaryDate(draft.attemptedAt)}
            </Text>
          </View>
        </View>

        {renderInput('Attempt date', 'attemptedAt', 'YYYY-MM-DD')}

        <View style={styles.twoColumnRow}>
          <View style={styles.twoColumnItem}>
            {renderInput('Actual time', 'actualTimeSeconds', '72.4', false, 'numeric')}
          </View>
          <View style={styles.twoColumnItem}>
            {renderInput('Faults', 'faults', '0', false, 'numeric')}
          </View>
        </View>

        {renderInput('Refusals', 'refusals', '0', false, 'numeric')}
        {renderInput('Notes', 'notes', 'How did the round feel?', true)}
        {renderInput('What improved', 'improved', 'What got better this ride?', true)}
        {renderInput('Work on next', 'nextWork', 'What should happen next session?', true)}

        {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

        <TouchableOpacity
          testID="training-diary-save-attempt"
          activeOpacity={0.9}
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>
            {editingAttempt ? 'Save Attempt' : 'Log Attempt'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </CustomBottomComponent>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: wp(5),
    paddingBottom: hp(4),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.8),
    marginBottom: hp(2),
  },
  headerIcon: {
    width: hp(5),
    height: hp(5),
    borderRadius: hp(2.5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  headerText: {
    flex: 1,
    marginLeft: wp(3),
  },
  eyebrow: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.4),
    marginTop: hp(0.25),
  },
  subtitle: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.35),
    marginTop: hp(0.2),
  },
  inputGroup: {
    marginBottom: hp(1.2),
  },
  inputLabel: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
    marginBottom: hp(0.55),
  },
  input: {
    minHeight: hp(5.3),
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceDeep,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    color: Colors.neutral1,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.9),
    fontFamily: Fonts.regular,
    fontSize: hp(1.5),
  },
  textArea: {
    minHeight: hp(8.2),
    textAlignVertical: 'top',
  },
  twoColumnRow: {
    flexDirection: 'row',
  },
  twoColumnItem: {
    flex: 1,
    marginRight: wp(1.5),
  },
  errorText: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.4),
    marginTop: hp(0.2),
    marginBottom: hp(1),
  },
  saveButton: {
    height: hp(5.8),
    borderRadius: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    marginTop: hp(0.8),
  },
  saveButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.75),
  },
});

export default TrainingDiaryAttemptSheet;
