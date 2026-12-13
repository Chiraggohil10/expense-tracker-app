import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors } from '../utils/theme';
import { formatDisplayDate, toApiDateString, toPickerDate } from '../utils/formatters';

/**
 * Date picker field displaying DD-MM-YYYY with calendar icon and optional clear action.
 */
export default function DateField({
  label,
  value,
  onChange,
  placeholder = 'Select date',
  allowClear = false,
}) {
  const [showPicker, setShowPicker] = useState(false);
  const pickerValue = value ? toPickerDate(`${value}T00:00:00.000Z`) : new Date();

  function handleDateChange(_event, selectedDate) {
    if (Platform.OS !== 'ios') {
      setShowPicker(false);
    }
    if (selectedDate) {
      onChange(toApiDateString(selectedDate));
    }
  }

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            setShowPicker((prev) => (Platform.OS === 'ios' ? !prev : true))
          }
          activeOpacity={0.7}
        >
          <Icon
            name="calendar-outline"
            size={18}
            color={colors.primaryAccent}
            style={styles.icon}
          />
          <Text style={[styles.text, !value && styles.placeholder]} numberOfLines={1}>
            {value ? formatDisplayDate(value) : placeholder}
          </Text>
        </TouchableOpacity>
        {allowClear && value ? (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => onChange('')}
            activeOpacity={0.7}
          >
            <Icon name="close-circle" size={18} color={colors.danger} />
          </TouchableOpacity>
        ) : null}
      </View>

      {showPicker ? (
        <DateTimePicker
          value={pickerValue}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      ) : null}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  button: {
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
  icon: {
    marginRight: 8,
  },
  text: {
    flex: 1,
    fontSize: 14.5,
    color: colors.text,
  },
  placeholder: {
    color: colors.textSecondary,
  },
  clearBtn: {
    marginLeft: 8,
    padding: 10,
    backgroundColor: colors.dangerLight,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
