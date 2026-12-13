import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors } from '../utils/theme';

/**
 * Clean Bottom Sheet searchable dropdown selector with icons and blink-free keyboard handling.
 */
export default function SearchableSelect({
  label,
  placeholder = 'Select an option',
  items = [],
  selectedValue,
  onSelect,
  searchable = true,
  allowAllOption = false,
  allLabel = 'All',
  disabled = false,
  iconName = 'list-outline',
  itemIconName = 'pricetag-outline',
  compact = false,
}) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return undefined;
    }

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e?.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const selectedItem = useMemo(
    () => items.find((item) => item.value === selectedValue),
    [items, selectedValue]
  );

  const filteredItems = useMemo(() => {
    const base = allowAllOption ? [{ label: allLabel, value: '' }, ...items] : items;
    if (!search.trim()) {
      return base;
    }
    const q = search.trim().toLowerCase();
    return base.filter((item) => item.label.toLowerCase().includes(q));
  }, [items, search, allowAllOption, allLabel]);

  const displayText = selectedItem
    ? selectedItem.label
    : allowAllOption && !selectedValue
    ? allLabel
    : placeholder;

  function closeSheet() {
    Keyboard.dismiss();
    setVisible(false);
    setSearch('');
    setKeyboardHeight(0);
  }

  function handlePick(value) {
    closeSheet();
    onSelect(value);
  }

  const bottomPad =
    keyboardHeight > 0
      ? keyboardHeight + 12
      : Math.max(insets.bottom + 14, 22);

  return (
    <View style={compact ? styles.compactWrapper : styles.wrapper}>
      {label && !compact ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity
        style={[
          compact ? styles.compactTrigger : styles.trigger,
          disabled && styles.disabled,
        ]}
        onPress={() => !disabled && setVisible(true)}
        activeOpacity={0.7}
      >
        <Icon
          name={iconName}
          size={compact ? 15 : 18}
          color={compact ? colors.primary : colors.primaryAccent}
          style={compact ? styles.compactTriggerIcon : styles.triggerIcon}
        />
        <Text
          style={[
            compact ? styles.compactTriggerText : styles.triggerText,
            !selectedItem && !allowAllOption && styles.placeholderText,
          ]}
          numberOfLines={1}
        >
          {displayText}
        </Text>
        <Icon
          name="chevron-down"
          size={compact ? 15 : 18}
          color={compact ? colors.primary : colors.textSecondary}
        />
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeSheet}
      >
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropDismiss} onPress={closeSheet} />
          <View style={[styles.sheetCard, { paddingBottom: bottomPad }]}>
            <View style={styles.handle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <Icon
                  name={iconName}
                  size={20}
                  color={colors.primary}
                  style={styles.headerIcon}
                />
                <Text style={styles.sheetTitle}>{label || 'Select Option'}</Text>
              </View>
              <TouchableOpacity
                onPress={closeSheet}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <Icon name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {searchable ? (
              <View style={styles.searchBox}>
                <Icon
                  name="search-outline"
                  size={18}
                  color={colors.textSecondary}
                  style={styles.searchIcon}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search options..."
                  placeholderTextColor={colors.textSecondary}
                  value={search}
                  onChangeText={setSearch}
                  autoCorrect={false}
                />
                {search ? (
                  <TouchableOpacity onPress={() => setSearch('')} hitSlop={6}>
                    <Icon name="close-circle" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            <FlatList
              data={filteredItems}
              keyExtractor={(item, idx) => `${item.value}-${idx}`}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.list}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Icon name="search-outline" size={28} color={colors.textSecondary} />
                  <Text style={styles.emptyText}>No matching options found</Text>
                </View>
              }
              renderItem={({ item }) => {
                const isSelected = item.value === selectedValue;
                return (
                  <TouchableOpacity
                    style={[styles.optionRow, isSelected && styles.optionSelected]}
                    onPress={() => handlePick(item.value)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.optionLeft}>
                      <Icon
                        name={item.value === '' ? 'apps-outline' : itemIconName}
                        size={18}
                        color={isSelected ? colors.primary : colors.textSecondary}
                        style={styles.optionIcon}
                      />
                      <Text
                        style={[
                          styles.optionText,
                          isSelected && styles.optionTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Icon
                        name="checkmark-circle"
                        size={20}
                        color={colors.primary}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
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
  compactWrapper: {
    marginBottom: 0,
    maxWidth: 165,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  compactTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  compactTriggerIcon: {
    marginRight: 5,
  },
  compactTriggerText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primary,
    marginRight: 4,
    flexShrink: 1,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  disabled: {
    backgroundColor: '#E2E8F0',
  },
  triggerIcon: {
    marginRight: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    marginRight: 6,
  },
  placeholderText: {
    color: colors.textSecondary,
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
    maxHeight: '80%',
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
  sheetTitleRow: {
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    minHeight: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
  list: {
    maxHeight: 320,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  optionSelected: {
    backgroundColor: colors.primaryLight,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  optionIcon: {
    marginRight: 10,
  },
  optionText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  optionTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 8,
    fontSize: 14,
  },
});
