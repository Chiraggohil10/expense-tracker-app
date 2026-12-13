import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import SearchableSelect from './SearchableSelect';
import DateRangeField from './DateRangeField';
import ActionButton from './ActionButton';
import { colors } from '../utils/theme';

/**
 * Full-edge Filter Bottom Sheet used across Expense History, Business Summary, and Audit History.
 */
export default function FilterBottomSheet({
  visible,
  onClose,
  title = 'Filter Records',
  businessOptions,
  userOptions,
  actionOptions,
  actionLabel = 'Action Type',
  values,
  onApply,
  onReset,
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(values);

  useEffect(() => {
    if (visible) {
      setDraft(values);
    }
  }, [visible, values]);

  function handleApply() {
    onApply(draft);
    onClose();
  }

  function handleReset() {
    onReset();
    onClose();
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropDismiss} onPress={onClose} />
        <View
          style={[
            styles.sheetCard,
            { paddingBottom: Math.max(insets.bottom + 14, 22) },
          ]}
        >
          <View style={styles.handle} />

          <View style={styles.sheetHeader}>
            <View style={styles.titleRow}>
              <Icon
                name="options-outline"
                size={20}
                color={colors.primary}
                style={styles.headerIcon}
              />
              <Text style={styles.sheetTitle}>{title}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <Icon name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {businessOptions ? (
              <SearchableSelect
                label="Business"
                items={businessOptions}
                selectedValue={draft.businessId || ''}
                onSelect={(val) =>
                  setDraft((prev) => ({ ...prev, businessId: val }))
                }
                allowAllOption
                allLabel="All Businesses"
                iconName="briefcase-outline"
                itemIconName="business-outline"
              />
            ) : null}

            {userOptions ? (
              <SearchableSelect
                label="User"
                items={userOptions}
                selectedValue={draft.userId || ''}
                onSelect={(val) => setDraft((prev) => ({ ...prev, userId: val }))}
                allowAllOption
                allLabel="All Users"
                iconName="person-outline"
                itemIconName="person-circle-outline"
              />
            ) : null}

            {actionOptions ? (
              <View style={styles.chipsBlock}>
                <Text style={styles.chipsLabel}>{actionLabel}</Text>
                <View style={styles.chipsRow}>
                  {actionOptions.map((opt) => {
                    const active = (draft.action || '') === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.value || 'ALL'}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() =>
                          setDraft((prev) => ({ ...prev, action: opt.value }))
                        }
                      >
                        <Text
                          style={[styles.chipText, active && styles.chipTextActive]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <DateRangeField
              label="Date Range"
              startDate={draft.startDate || ''}
              endDate={draft.endDate || ''}
              onChange={({ startDate, endDate }) =>
                setDraft((prev) => ({ ...prev, startDate, endDate }))
              }
            />
          </ScrollView>

          <View style={styles.footerRow}>
            <ActionButton
              title="Reset"
              variant="secondary"
              iconName="refresh-outline"
              onPress={handleReset}
              style={styles.halfBtn}
            />
            <ActionButton
              title="Apply Filters"
              iconName="checkmark-outline"
              onPress={handleApply}
              style={styles.halfBtn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    marginRight: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  closeBtn: {
    padding: 4,
    backgroundColor: colors.background,
    borderRadius: 16,
  },
  chipsBlock: {
    marginBottom: 14,
  },
  chipsLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginRight: 8,
    marginBottom: 6,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  halfBtn: {
    flex: 1,
    marginHorizontal: 4,
  },
});
