import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { businessApi, expenseApi, expenseNameApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import KeyboardScreen from '../components/KeyboardScreen';
import SearchableSelect from '../components/SearchableSelect';
import DateField from '../components/DateField';
import FormInput from '../components/FormInput';
import ActionButton from '../components/ActionButton';
import LoadingView from '../components/LoadingView';
import { getErrorMessage, toApiDateString } from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function AddExpenseScreen({ navigation, route }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const editingExpense = route?.params?.expense || null;
  const isEditing = Boolean(editingExpense);

  const [businesses, setBusinesses] = useState([]);
  const [expenseNames, setExpenseNames] = useState([]);

  const [businessId, setBusinessId] = useState(
    editingExpense?.businessId?._id || editingExpense?.businessId || ''
  );
  const [date, setDate] = useState(
    editingExpense?.createdAt
      ? editingExpense.createdAt.slice(0, 10)
      : toApiDateString(new Date())
  );
  const [amount, setAmount] = useState(
    editingExpense ? String(editingExpense.amount) : ''
  );
  const [expenseNameId, setExpenseNameId] = useState(
    editingExpense?.expenseNameId || ''
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEditing) {
      navigation.setOptions({ title: 'Edit Expense' });
    }
  }, [navigation, isEditing]);

  const loadBusinesses = useCallback(async () => {
    try {
      const res = await businessApi.list();
      const list = res.businesses || [];
      setBusinesses(list);
      setBusinessId((prev) => {
        if (prev && list.some((b) => b._id === prev)) {
          return prev;
        }
        return list.length > 0 ? list[0]._id : '';
      });
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to load businesses'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadExpenseNames = useCallback(
    async (bizId) => {
      if (!bizId) {
        setExpenseNames([]);
        return;
      }
      try {
        const res = await expenseNameApi.list({ businessId: bizId });
        const list = res.expenseNames || [];
        setExpenseNames(list);
        setExpenseNameId((prev) =>
          prev && list.some((n) => n._id === prev) ? prev : ''
        );
      } catch (error) {
        showToast(getErrorMessage(error, 'Failed to load expense names'), 'error');
      }
    },
    [showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadBusinesses();
    }, [loadBusinesses])
  );

  useFocusEffect(
    useCallback(() => {
      if (businessId) {
        loadExpenseNames(businessId);
      }
    }, [businessId, loadExpenseNames])
  );

  const businessOptions = useMemo(
    () => businesses.map((b) => ({ label: b.name, value: b._id })),
    [businesses]
  );

  const expenseNameOptions = useMemo(
    () => expenseNames.map((n) => ({ label: n.name, value: n._id })),
    [expenseNames]
  );

  function handleBusinessChange(newBizId) {
    setBusinessId(newBizId);
    setExpenseNameId('');
  }

  async function handleSave() {
    if (!businessId) {
      showToast('Please select a business.', 'error');
      return;
    }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showToast('Please enter a valid positive amount.', 'error');
      return;
    }
    if (!expenseNameId) {
      showToast('Please select an expense name.', 'error');
      return;
    }
    if (!date) {
      showToast('Please select a date.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        businessId,
        amount: parsedAmount,
        expenseNameId,
        date,
      };

      if (isEditing) {
        await expenseApi.update(editingExpense._id, payload);
        showToast('Expense updated successfully.', 'success');
        navigation.goBack();
      } else {
        await expenseApi.create(payload);
        setAmount('');
        setExpenseNameId('');
        showToast('Expense saved successfully.', 'success');
      }
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to save expense'), 'error');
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
          onSelect={handleBusinessChange}
          searchable={false}
          iconName="briefcase-outline"
          itemIconName="business-outline"
        />

        <DateField label="Date" value={date} onChange={setDate} />

        <FormInput
          label="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          placeholder="e.g. 500"
          keyboardType="decimal-pad"
          iconName="cash-outline"
        />

        <SearchableSelect
          label="Expense Name"
          placeholder="Search and select expense name"
          items={expenseNameOptions}
          selectedValue={expenseNameId}
          onSelect={setExpenseNameId}
          searchable
          iconName="pricetags-outline"
          itemIconName="pricetag-outline"
        />

        <TouchableOpacity
          style={styles.manageLink}
          onPress={() => navigation.navigate('ExpenseNames', { businessId })}
        >
          <Icon name="add-circle-outline" size={16} color={colors.primaryAccent} />
          <Text style={styles.manageLinkText}>
            Add or Manage Expense Names
          </Text>
        </TouchableOpacity>

        <FormInput
          label="Added By"
          value={user?.name || ''}
          editable={false}
          iconName="person-outline"
        />

        <ActionButton
          title={isEditing ? 'Update Expense' : 'Save Expense'}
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
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: 14,
  },
  manageLinkText: {
    fontSize: 13,
    color: colors.primaryAccent,
    fontWeight: '600',
    marginLeft: 5,
  },
});
