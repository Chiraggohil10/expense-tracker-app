import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { businessApi, expenseNameApi } from '../api/endpoints';
import { useToast } from '../context/ToastContext';
import SearchableSelect from '../components/SearchableSelect';
import FormInput from '../components/FormInput';
import ActionButton from '../components/ActionButton';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingView from '../components/LoadingView';
import { getErrorMessage } from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function ExpenseNamesScreen({ route }) {
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const initialBusinessId = route?.params?.businessId || '';

  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState(initialBusinessId);
  const [expenseNames, setExpenseNames] = useState([]);
  const [newName, setNewName] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchingNames, setFetchingNames] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingItem, setEditingItem] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [updating, setUpdating] = useState(false);
  const [modalKbHeight, setModalKbHeight] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!editingItem) {
      setModalKbHeight(0);
      return undefined;
    }
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setModalKbHeight(e?.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setModalKbHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [editingItem]);

  const loadBusinesses = useCallback(async () => {
    try {
      const res = await businessApi.list();
      const list = res.businesses || [];
      setBusinesses(list);
      setSelectedBusinessId((prev) => {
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
      setFetchingNames(true);
      try {
        const res = await expenseNameApi.list({ businessId: bizId });
        setExpenseNames(res.expenseNames || []);
      } catch (error) {
        showToast(getErrorMessage(error, 'Failed to load expense names'), 'error');
      } finally {
        setFetchingNames(false);
      }
    },
    [showToast]
  );

  useFocusEffect(
    useCallback(() => {
      loadBusinesses();
    }, [loadBusinesses])
  );

  useEffect(() => {
    if (selectedBusinessId) {
      loadExpenseNames(selectedBusinessId);
    }
  }, [selectedBusinessId, loadExpenseNames]);

  const businessOptions = useMemo(
    () => businesses.map((b) => ({ label: b.name, value: b._id })),
    [businesses]
  );

  const filteredNames = useMemo(() => {
    if (!search.trim()) {
      return expenseNames;
    }
    const q = search.trim().toLowerCase();
    return expenseNames.filter((item) => item.name.toLowerCase().includes(q));
  }, [expenseNames, search]);

  async function handleAdd() {
    if (!selectedBusinessId) {
      showToast('Please create and select a business first.', 'error');
      return;
    }
    if (!newName.trim()) {
      showToast('Enter an expense name (e.g. Petrol, Food).', 'error');
      return;
    }

    setSaving(true);
    try {
      await expenseNameApi.create({
        name: newName.trim(),
        businessId: selectedBusinessId,
      });
      setNewName('');
      showToast('Expense name added.', 'success');
      await loadExpenseNames(selectedBusinessId);
    } catch (error) {
      showToast(getErrorMessage(error, 'Cannot add expense name'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit() {
    if (!editValue.trim() || !editingItem) {
      showToast('Expense name cannot be empty.', 'error');
      return;
    }
    setUpdating(true);
    try {
      await expenseNameApi.update(editingItem._id, { name: editValue.trim() });
      setEditingItem(null);
      setEditValue('');
      showToast('Expense name updated.', 'success');
      await loadExpenseNames(selectedBusinessId);
    } catch (error) {
      showToast(getErrorMessage(error, 'Update failed'), 'error');
    } finally {
      setUpdating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await expenseNameApi.remove(deleteTarget._id);
      showToast(`Deleted "${deleteTarget.name}"`, 'success');
      setDeleteTarget(null);
      await loadExpenseNames(selectedBusinessId);
    } catch (error) {
      setDeleteTarget(null);
      showToast(getErrorMessage(error, 'Cannot delete expense name'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingView />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={80}
    >
      <View style={styles.topCard}>
        <SearchableSelect
          label="Business"
          placeholder="Select a business"
          items={businessOptions}
          selectedValue={selectedBusinessId}
          onSelect={setSelectedBusinessId}
          searchable={false}
          iconName="briefcase-outline"
          itemIconName="business-outline"
        />

        <View style={styles.addRow}>
          <View style={styles.addInputWrap}>
            <FormInput
              label="New Expense Name"
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Petrol, Food, Rent"
              iconName="pricetag-outline"
            />
          </View>
          <ActionButton
            title="Add"
            iconName="add"
            onPress={handleAdd}
            loading={saving}
            style={styles.addBtn}
          />
        </View>

        <FormInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search expense names..."
          iconName="search-outline"
          style={styles.searchMargin}
        />
      </View>

      <View style={styles.listArea}>
        <FlatList
          data={filteredNames}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            !fetchingNames ? (
              <View style={styles.emptyBox}>
                <Icon name="pricetags-outline" size={34} color={colors.textSecondary} />
                <Text style={styles.emptyText}>
                  {selectedBusinessId
                    ? 'No expense names added for this business yet.'
                    : 'Create a business first to add expense names.'}
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={[styles.itemRow, cardShadow]}>
              <View style={styles.itemLeft}>
                <Icon
                  name="pricetag-outline"
                  size={16}
                  color={colors.primaryAccent}
                  style={styles.itemIcon}
                />
                <Text style={styles.itemName}>{item.name}</Text>
              </View>
              <View style={styles.itemActions}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => {
                    setEditingItem(item);
                    setEditValue(item.name);
                  }}
                >
                  <Icon name="create-outline" size={16} color={colors.primaryAccent} />
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => setDeleteTarget(item)}
                >
                  <Icon name="trash-outline" size={16} color={colors.danger} />
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
        {fetchingNames ? <LoadingView overlay /> : null}
      </View>

      <Modal
        visible={Boolean(editingItem)}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setEditingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalDismiss}
            onPress={() => setEditingItem(null)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                paddingBottom:
                  modalKbHeight > 0
                    ? modalKbHeight + 12
                    : Math.max(insets.bottom + 14, 22),
              },
            ]}
          >
            <View style={styles.handle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Expense Name</Text>
              <TouchableOpacity onPress={() => setEditingItem(null)}>
                <Icon name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <FormInput
              label="Expense Name"
              value={editValue}
              onChangeText={setEditValue}
              placeholder="Expense name"
              iconName="pricetag-outline"
            />
            <View style={styles.modalBtns}>
              <ActionButton
                title="Cancel"
                variant="secondary"
                onPress={() => setEditingItem(null)}
                style={styles.modalHalf}
              />
              <ActionButton
                title="Save"
                iconName="checkmark-outline"
                onPress={handleSaveEdit}
                loading={updating}
                style={styles.modalHalf}
              />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Expense Name"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? (Allowed only if not used in any expense.)`
            : ''
        }
        confirmText="Delete"
        variant="danger"
        iconName="trash-outline"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topCard: {
    backgroundColor: colors.surface,
    padding: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  addInputWrap: {
    flex: 1,
    marginRight: 8,
  },
  addBtn: {
    marginBottom: 14,
    paddingHorizontal: 16,
  },
  searchMargin: {
    marginBottom: 4,
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
  },
  itemRow: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.divider,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 10,
  },
  itemIcon: {
    marginRight: 8,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 14,
  },
  editText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryAccent,
    marginLeft: 4,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
    marginLeft: 4,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 36,
    paddingHorizontal: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 8,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  modalSheet: {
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
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  modalBtns: {
    flexDirection: 'row',
    marginTop: 4,
  },
  modalHalf: {
    flex: 1,
    marginHorizontal: 4,
  },
});
