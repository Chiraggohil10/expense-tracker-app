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
import { reportApi } from '../api/endpoints';
import { useToast } from '../context/ToastContext';
import ActionButton from './ActionButton';
import { formatDisplayDate, getErrorMessage } from '../utils/formatters';
import { generateExpensePdf } from '../utils/pdfReport';
import { colors } from '../utils/theme';

/**
 * Bottom sheet to configure split participants and generate/share Expense + Settlement PDF.
 */
export default function ExportPdfSheet({
  visible,
  onClose,
  filters = {},
  search = '',
  businesses = [],
  usersList = [],
}) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [exportMode, setExportMode] = useState(null);

  useEffect(() => {
    if (visible) {
      if (filters.userId) {
        setSelectedUserIds([filters.userId]);
      } else {
        setSelectedUserIds(usersList.map((u) => u._id));
      }
    }
  }, [visible, filters.userId, usersList]);

  function toggleUser(uid) {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  }

  function buildFilterDescription() {
    const parts = [];
    if (filters.businessId) {
      const found = businesses.find((b) => b._id === filters.businessId);
      parts.push(`Business: ${found?.name || 'Selected'}`);
    } else {
      parts.push('Business: All');
    }

    if (filters.startDate || filters.endDate) {
      parts.push(
        `Date: ${formatDisplayDate(
          filters.startDate || filters.endDate
        )} to ${formatDisplayDate(filters.endDate || filters.startDate)}`
      );
    } else {
      parts.push('Date: All');
    }

    if (search && search.trim()) {
      parts.push(`Search: "${search.trim()}"`);
    }

    return parts.join('  |  ');
  }

  async function handleExport(mode) {
    if (selectedUserIds.length === 0 && usersList.length > 0) {
      showToast('Select at least 1 user for the PDF report.', 'error');
      return;
    }

    setExportMode(mode);
    try {
      const params = {};
      if (filters.businessId) {
        params.businessId = filters.businessId;
      }
      if (filters.userId) {
        params.userId = filters.userId;
      }
      if (filters.startDate) {
        params.startDate = filters.startDate;
      }
      if (filters.endDate) {
        params.endDate = filters.endDate;
      }
      if (search && search.trim()) {
        params.search = search.trim();
      }

      const res = await reportApi.pdfData(params);
      const expenses = res.expenses || [];
      if (expenses.length === 0) {
        showToast('No expenses found to generate PDF.', 'info');
        setExportMode(null);
        return;
      }

      const splitUsers = usersList.filter((u) =>
        selectedUserIds.includes(u._id)
      );

      await generateExpensePdf({
        expenses,
        splitUsers,
        filterSummary: buildFilterDescription(),
        mode,
      });

      onClose();
      showToast('PDF generated successfully.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to generate PDF'), 'error');
    } finally {
      setExportMode(null);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => !exportMode && onClose()}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropDismiss}
          onPress={() => !exportMode && onClose()}
        />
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
                name="document-text-outline"
                size={21}
                color={colors.primary}
                style={styles.headerIcon}
              />
              <Text style={styles.sheetTitle}>Generate Expense PDF</Text>
            </View>
            <TouchableOpacity
              onPress={() => !exportMode && onClose()}
              style={styles.closeBtn}
              hitSlop={8}
            >
              <Icon name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Included Scope</Text>
              <Text style={styles.infoText}>{buildFilterDescription()}</Text>
            </View>

            <Text style={styles.sectionLabel}>
              Split Settlement Among Users (Ketla Kone Levana)
            </Text>
            <Text style={styles.sectionSub}>
              Select users to calculate equal share and who pays whom in the PDF:
            </Text>

            <View style={styles.chipsWrap}>
              {usersList.map((u) => {
                const selected = selectedUserIds.includes(u._id);
                return (
                  <TouchableOpacity
                    key={u._id}
                    style={[styles.userChip, selected && styles.userChipActive]}
                    onPress={() => toggleUser(u._id)}
                    activeOpacity={0.75}
                  >
                    <Icon
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={16}
                      color={selected ? '#FFFFFF' : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.userChipText,
                        selected && styles.userChipTextActive,
                      ]}
                    >
                      {u.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footerRow}>
            <ActionButton
              title="View PDF"
              variant="secondary"
              iconName="eye-outline"
              loading={exportMode === 'view'}
              disabled={Boolean(exportMode)}
              onPress={() => handleExport('view')}
              style={styles.halfBtn}
            />
            <ActionButton
              title="Share PDF"
              iconName="share-social-outline"
              loading={exportMode === 'share'}
              disabled={Boolean(exportMode)}
              onPress={() => handleExport('share')}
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
  infoBox: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 3,
  },
  infoText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 3,
  },
  sectionSub: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginRight: 8,
    marginBottom: 8,
  },
  userChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  userChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 6,
  },
  userChipTextActive: {
    color: '#FFFFFF',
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
