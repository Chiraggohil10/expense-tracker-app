import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import ActionButton from './ActionButton';
import { formatDisplayDate, toApiDateString } from '../utils/formatters';
import { colors } from '../utils/theme';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function buildMonthDays(year, month) {
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push({
      day: d,
      dateStr: `${year}-${mm}-${dd}`,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

/**
 * Interactive Date Range Picker Bottom Sheet with quick presets and calendar selection.
 */
export default function DateRangeField({
  label = 'Date Range',
  startDate,
  endDate,
  onChange,
}) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [draftStart, setDraftStart] = useState(startDate || '');
  const [draftEnd, setDraftEnd] = useState(endDate || '');

  function openSheet() {
    const baseDate = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
    if (!Number.isNaN(baseDate.getTime())) {
      setViewYear(baseDate.getFullYear());
      setViewMonth(baseDate.getMonth());
    }
    setDraftStart(startDate || '');
    setDraftEnd(endDate || '');
    setVisible(true);
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleDayPress(dateStr) {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(dateStr);
      setDraftEnd('');
      return;
    }

    if (dateStr < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(dateStr);
    } else {
      setDraftEnd(dateStr);
    }
  }

  function applyPreset(preset) {
    const today = new Date();
    const todayStr = toApiDateString(today);

    if (preset === 'today') {
      setDraftStart(todayStr);
      setDraftEnd(todayStr);
    } else if (preset === 'week') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      setDraftStart(toApiDateString(start));
      setDraftEnd(todayStr);
    } else if (preset === 'month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      setDraftStart(toApiDateString(start));
      setDraftEnd(todayStr);
    } else if (preset === 'lastMonth') {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      setDraftStart(toApiDateString(start));
      setDraftEnd(toApiDateString(end));
    } else if (preset === 'clear') {
      setDraftStart('');
      setDraftEnd('');
    }
  }

  function handleConfirm() {
    const finalStart = draftStart;
    const finalEnd = draftEnd || draftStart;
    onChange({ startDate: finalStart, endDate: finalEnd });
    setVisible(false);
  }

  const cells = useMemo(
    () => buildMonthDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const hasValue = Boolean(startDate || endDate);
  const displayText = hasValue
    ? `${formatDisplayDate(startDate || endDate)}  →  ${formatDisplayDate(
        endDate || startDate
      )}`
    : 'Select Date Range';

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={styles.triggerRow}>
        <TouchableOpacity
          style={styles.trigger}
          onPress={openSheet}
          activeOpacity={0.7}
        >
          <Icon
            name="calendar-outline"
            size={18}
            color={colors.primaryAccent}
            style={styles.triggerIcon}
          />
          <Text
            style={[styles.triggerText, !hasValue && styles.placeholderText]}
            numberOfLines={1}
          >
            {displayText}
          </Text>
          <Icon name="chevron-down" size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        {hasValue ? (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => onChange({ startDate: '', endDate: '' })}
            activeOpacity={0.7}
          >
            <Icon name="close-circle" size={19} color={colors.danger} />
          </TouchableOpacity>
        ) : null}
      </View>

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={styles.backdropDismiss}
            onPress={() => setVisible(false)}
          />
          <View
            style={[
              styles.sheetCard,
              { paddingBottom: Math.max(insets.bottom + 14, 20) },
            ]}
          >
            <View style={styles.handle} />

            <View style={styles.sheetHeader}>
              <View style={styles.titleRow}>
                <Icon
                  name="calendar-outline"
                  size={20}
                  color={colors.primary}
                  style={styles.headerIcon}
                />
                <Text style={styles.sheetTitle}>Select Date Range</Text>
              </View>
              <TouchableOpacity
                onPress={() => setVisible(false)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <Icon name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.presetRow}>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('today')}
              >
                <Text style={styles.presetText}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('week')}
              >
                <Text style={styles.presetText}>Last 7 Days</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('month')}
              >
                <Text style={styles.presetText}>This Month</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('lastMonth')}
              >
                <Text style={styles.presetText}>Last Month</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.previewBox}>
              <View style={styles.previewHalf}>
                <Text style={styles.previewLabel}>From</Text>
                <Text style={styles.previewValue}>
                  {draftStart ? formatDisplayDate(draftStart) : 'Tap start date'}
                </Text>
              </View>
              <Icon name="arrow-forward" size={16} color={colors.primary} />
              <View style={[styles.previewHalf, styles.previewRight]}>
                <Text style={styles.previewLabel}>To</Text>
                <Text style={styles.previewValue}>
                  {draftEnd
                    ? formatDisplayDate(draftEnd)
                    : draftStart
                    ? formatDisplayDate(draftStart)
                    : 'Tap end date'}
                </Text>
              </View>
            </View>

            <View style={styles.monthBar}>
              <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
                <Icon name="chevron-back" size={20} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
                <Icon name="chevron-forward" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={styles.weekDayText}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {cells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }

                const isStart = draftStart === cell.dateStr;
                const isEnd = draftEnd === cell.dateStr;
                const inRange =
                  draftStart &&
                  draftEnd &&
                  cell.dateStr > draftStart &&
                  cell.dateStr < draftEnd;
                const isSelected = isStart || isEnd;

                return (
                  <TouchableOpacity
                    key={cell.dateStr}
                    style={[
                      styles.dayCell,
                      inRange && styles.dayInRange,
                      isSelected && styles.daySelected,
                    ]}
                    onPress={() => handleDayPress(cell.dateStr)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        inRange && styles.dayInRangeText,
                        isSelected && styles.daySelectedText,
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.footerRow}>
              <ActionButton
                title="Clear"
                variant="secondary"
                onPress={() => applyPreset('clear')}
                style={styles.halfBtn}
              />
              <ActionButton
                title="Apply Range"
                iconName="checkmark-outline"
                onPress={handleConfirm}
                style={styles.halfBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  triggerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  triggerIcon: {
    marginRight: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 14.5,
    color: colors.text,
    fontWeight: '500',
    marginRight: 6,
  },
  placeholderText: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  clearBtn: {
    marginLeft: 8,
    padding: 10,
    backgroundColor: colors.dangerLight,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
    marginBottom: 12,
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
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  presetChip: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
    marginBottom: 6,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  previewHalf: {
    flex: 1,
  },
  previewRight: {
    alignItems: 'flex-end',
  },
  previewLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  previewValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  monthBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  navBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekDayText: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  dayCell: {
    width: '14.285%',
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 1,
  },
  dayInRange: {
    backgroundColor: colors.primaryLight,
  },
  daySelected: {
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  dayText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: colors.text,
  },
  dayInRangeText: {
    color: colors.primary,
    fontWeight: '600',
  },
  daySelectedText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  halfBtn: {
    flex: 1,
    marginHorizontal: 4,
  },
});
