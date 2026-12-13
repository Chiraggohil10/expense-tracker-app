import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { authApi, businessApi, incomeApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import KeyboardScreen from '../components/KeyboardScreen';
import SearchableSelect from '../components/SearchableSelect';
import DateField from '../components/DateField';
import FormInput from '../components/FormInput';
import ActionButton from '../components/ActionButton';
import LoadingView from '../components/LoadingView';
import {
  formatCurrency,
  getErrorMessage,
  toApiDateString,
} from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

const ALLOCATION_MODES = [
  { key: 'AUTO', label: 'Auto Clear & Split' },
  { key: 'SINGLE', label: 'One User' },
  { key: 'PENDING', label: 'Decide Later' },
];

function normalizeInitialMode(rawType) {
  if (rawType === 'SINGLE' || rawType === 'PENDING' || rawType === 'AUTO') {
    return rawType;
  }
  return 'AUTO';
}

export default function AddIncomeScreen({ navigation, route }) {
  const { user } = useAuth();
  const { selectedBusinessId } = useBusiness();
  const { showToast } = useToast();

  const editingIncome = route?.params?.income || null;
  const isEditing = Boolean(editingIncome);
  const isCreator = !isEditing || editingIncome?.addedBy?._id === user?._id;

  const [businesses, setBusinesses] = useState([]);
  const [usersList, setUsersList] = useState([]);

  const [businessId, setBusinessId] = useState(
    editingIncome?.businessId?._id || editingIncome?.businessId || ''
  );
  const [date, setDate] = useState(
    editingIncome?.createdAt
      ? editingIncome.createdAt.slice(0, 10)
      : toApiDateString(new Date())
  );
  const [amount, setAmount] = useState(
    editingIncome ? String(editingIncome.amount) : ''
  );
  const [note, setNote] = useState(
    editingIncome && editingIncome.note !== 'Income' ? editingIncome.note : ''
  );

  const [allocationType, setAllocationType] = useState(() =>
    normalizeInitialMode(editingIncome?.allocationType)
  );
  const [singleUserId, setSingleUserId] = useState(
    editingIncome?.allocationType === 'SINGLE'
      ? editingIncome.allocations?.[0]?.userId || ''
      : ''
  );

  const [previewData, setPreviewData] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEditing) {
      navigation.setOptions({
        title: isCreator ? 'Edit Income' : 'Assign Income',
      });
    }
  }, [navigation, isEditing, isCreator]);

  const loadData = useCallback(async () => {
    try {
      const [bizRes, usersRes] = await Promise.all([
        businessApi.list(),
        authApi.users(),
      ]);
      const bizList = bizRes.businesses || [];
      const uList = usersRes.users || [];

      setBusinesses(bizList);
      setUsersList(uList);

      setBusinessId((prev) => {
        if (prev && bizList.some((b) => b._id === prev)) {
          return prev;
        }
        if (
          !isEditing &&
          selectedBusinessId &&
          bizList.some((b) => b._id === selectedBusinessId)
        ) {
          return selectedBusinessId;
        }
        return bizList.length > 0 ? bizList[0]._id : '';
      });

      setSingleUserId((prev) => {
        if (prev && uList.some((u) => u._id === prev)) {
          return prev;
        }
        return user?._id || (uList[0]?._id ?? '');
      });
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to load form data'), 'error');
    } finally {
      setLoading(false);
    }
  }, [isEditing, selectedBusinessId, user?._id, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const parsedAmount = Number(amount) || 0;

  useEffect(() => {
    if (!businessId) {
      setPreviewData(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const res = await incomeApi.preview({
          businessId,
          amount: parsedAmount > 0 ? parsedAmount : 0,
          excludeIncomeId: editingIncome?._id,
        });
        if (!cancelled) {
          setPreviewData(res);
        }
      } catch (_err) {
        if (!cancelled) {
          setPreviewData(null);
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [businessId, parsedAmount, editingIncome?._id]);

  const businessOptions = useMemo(
    () => businesses.map((b) => ({ label: b.name, value: b._id })),
    [businesses]
  );

  const userOptions = useMemo(() => {
    const limits = previewData?.userLimits || [];
    if (limits.length > 0) {
      return limits.map((u) => ({
        label: `${u.userName} (Max: ${formatCurrency(u.maxReceivable)})`,
        value: u.userId,
      }));
    }
    return usersList.map((u) => ({ label: u.name, value: u._id }));
  }, [previewData?.userLimits, usersList]);

  const selectedLimit = useMemo(() => {
    if (allocationType !== 'SINGLE' || !singleUserId) {
      return null;
    }
    return (
      (previewData?.userLimits || []).find((u) => u.userId === singleUserId) ||
      null
    );
  }, [allocationType, singleUserId, previewData?.userLimits]);

  const singleExceedsLimit = Boolean(
    selectedLimit &&
      parsedAmount > 0 &&
      parsedAmount > selectedLimit.maxReceivable + 0.01
  );

  async function handleSave() {
    if (!businessId) {
      showToast('Please select a business.', 'error');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showToast('Please enter a valid positive amount.', 'error');
      return;
    }

    let allocations = [];
    if (allocationType === 'SINGLE') {
      if (!singleUserId) {
        showToast('Select which user takes this income.', 'error');
        return;
      }
      if (singleExceedsLimit) {
        showToast(
          `${selectedLimit.userName} can receive at most ${formatCurrency(
            selectedLimit.maxReceivable
          )}. Use Auto Clear & Split instead.`,
          'error'
        );
        return;
      }
      allocations = [{ userId: singleUserId }];
    }

    setSaving(true);
    try {
      const payload = {
        businessId,
        amount: parsedAmount,
        note: note.trim() || 'Income',
        date,
        allocationType,
        allocations,
      };

      if (isEditing) {
        await incomeApi.update(editingIncome._id, payload);
        showToast('Income updated successfully.', 'success');
        navigation.goBack();
      } else {
        await incomeApi.create(payload);
        setAmount('');
        setNote('');
        setAllocationType('AUTO');
        showToast('Income saved successfully.', 'success');
      }
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to save income'), 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingView />;
  }

  return (
    <KeyboardScreen>
      <View style={[styles.card, cardShadow]}>
        <SearchableSelect
          label="Business"
          placeholder="Select business"
          items={businessOptions}
          selectedValue={businessId}
          onSelect={setBusinessId}
          searchable={false}
          disabled={!isCreator}
          iconName="briefcase-outline"
          itemIconName="business-outline"
        />

        {isCreator ? (
          <DateField label="Date" value={date} onChange={setDate} />
        ) : (
          <FormInput
            label="Date"
            value={date}
            editable={false}
            iconName="calendar-outline"
          />
        )}

        <FormInput
          label="Income Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          placeholder="e.g. 1000"
          keyboardType="decimal-pad"
          editable={isCreator}
          iconName="cash-outline"
        />

        <FormInput
          label="Source / Note (Optional)"
          value={note}
          onChangeText={setNote}
          placeholder="e.g. Online client payment"
          editable={isCreator}
          iconName="document-text-outline"
        />

        <Text style={styles.sectionLabel}>Who Takes This Income?</Text>
        <View style={styles.modeGrid}>
          {ALLOCATION_MODES.map((m) => {
            const active = allocationType === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                style={[styles.modeChip, active && styles.modeChipActive]}
                onPress={() => setAllocationType(m.key)}
                activeOpacity={0.75}
              >
                <Text style={[styles.modeText, active && styles.modeTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {allocationType === 'AUTO' ? (
          <View style={styles.splitBox}>
            <View style={styles.splitHeader}>
              <View style={styles.splitTitleRow}>
                <Icon
                  name="git-branch-outline"
                  size={16}
                  color={colors.primary}
                />
                <Text style={styles.splitTitle}>
                  Investment-First & Equal Profit Split
                </Text>
              </View>
              {previewLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : null}
            </View>
            <Text style={styles.splitDesc}>
              Pending investments are cleared proportionally first. Remaining
              profit is divided equally among partners.
            </Text>

            {parsedAmount > 0 && previewData?.autoAllocations?.length ? (
              <View style={styles.previewList}>
                {previewData.autoAllocations.map((alloc) => {
                  const parts = [];
                  if (alloc.investmentPart > 0) {
                    parts.push(`Inv ${formatCurrency(alloc.investmentPart)}`);
                  }
                  if (alloc.profitPart > 0) {
                    parts.push(`Profit ${formatCurrency(alloc.profitPart)}`);
                  }
                  return (
                    <View key={alloc.userId} style={styles.previewRow}>
                      <View style={styles.flexOne}>
                        <Text style={styles.previewName}>{alloc.userName}</Text>
                        {parts.length ? (
                          <Text style={styles.previewSub}>
                            {parts.join(' + ')}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.previewAmount}>
                        {formatCurrency(alloc.amount)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}

        {allocationType === 'SINGLE' ? (
          <View>
            <SearchableSelect
              label="Select Receiver"
              placeholder="Select user"
              items={userOptions}
              selectedValue={singleUserId}
              onSelect={setSingleUserId}
              searchable={false}
              iconName="person-outline"
              itemIconName="person-circle-outline"
            />
            {singleExceedsLimit ? (
              <View style={styles.errorBanner}>
                <Icon
                  name="alert-circle-outline"
                  size={17}
                  color={colors.danger}
                />
                <Text style={styles.errorBannerText}>
                  {selectedLimit.userName} can receive at most{' '}
                  {formatCurrency(selectedLimit.maxReceivable)}. Choose Auto Clear
                  & Split so nobody takes extra.
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {allocationType === 'PENDING' ? (
          <View style={styles.infoBanner}>
            <Icon name="time-outline" size={17} color={colors.warning} />
            <Text style={styles.infoBannerText}>
              Saved as Pending — decide later who takes this income.
            </Text>
          </View>
        ) : null}

        <FormInput
          label="Added By"
          value={
            isEditing
              ? editingIncome?.addedBy?.name || user?.name || ''
              : user?.name || ''
          }
          editable={false}
          iconName="person-outline"
        />

        <ActionButton
          title={isEditing ? 'Update Income' : 'Save Income'}
          iconName="checkmark-circle-outline"
          onPress={handleSave}
          loading={saving}
        />
      </View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  flexOne: {
    flex: 1,
    paddingRight: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  modeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginRight: 7,
    marginBottom: 7,
  },
  modeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningLight,
    borderRadius: 8,
    padding: 11,
    marginBottom: 14,
  },
  infoBannerText: {
    fontSize: 12.5,
    color: colors.warning,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: 8,
    padding: 11,
    marginBottom: 14,
  },
  errorBannerText: {
    fontSize: 12.5,
    color: colors.danger,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  splitBox: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  splitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  splitTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  splitTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 6,
  },
  splitDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  previewList: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 8,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  previewName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  previewSub: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  previewAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.success,
  },
});
