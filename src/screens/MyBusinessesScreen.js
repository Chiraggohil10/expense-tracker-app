import React, { useCallback, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { businessApi } from '../api/endpoints';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import LoadingView from '../components/LoadingView';
import ActionButton from '../components/ActionButton';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDisplayDate, getErrorMessage } from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function MyBusinessesScreen({ navigation }) {
  const { refreshBusinesses } = useBusiness();
  const { showToast } = useToast();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadBusinesses = useCallback(async () => {
    try {
      const res = await businessApi.list();
      setBusinesses(res.businesses || []);
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to load businesses'), 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadBusinesses();
    }, [loadBusinesses])
  );

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await businessApi.remove(deleteTarget._id);
      showToast(`Deleted "${deleteTarget.name}"`, 'success');
      setDeleteTarget(null);
      refreshBusinesses();
      loadBusinesses();
    } catch (error) {
      setDeleteTarget(null);
      showToast(getErrorMessage(error, 'Cannot delete business'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  if (loading && !businesses.length) {
    return <LoadingView />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <ActionButton
          title="Add New Business"
          iconName="add-circle-outline"
          onPress={() => navigation.navigate('AddEditBusiness')}
        />
      </View>

      <FlatList
        data={businesses}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadBusinesses();
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Icon name="briefcase-outline" size={38} color={colors.textSecondary} />
            <Text style={styles.emptyText}>
              No businesses yet. Tap "Add New Business" to create one.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, cardShadow]}>
            <View style={styles.headerRow}>
              <View style={styles.titleRow}>
                <View style={styles.iconBadge}>
                  <Icon name="business" size={18} color={colors.primary} />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.bizName}>{item.name}</Text>
                  <Text style={styles.meta}>
                    Created {formatDisplayDate(item.createdAt)} • By{' '}
                    {item.ownerId?.name || 'User'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() =>
                  navigation.navigate('AddEditBusiness', { business: item })
                }
              >
                <Icon name="create-outline" size={16} color={colors.primaryAccent} />
                <Text style={styles.actionEdit}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => setDeleteTarget(item)}
              >
                <Icon name="trash-outline" size={16} color={colors.danger} />
                <Text style={styles.actionDelete}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Business"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"?`
            : ''
        }
        confirmText="Delete"
        variant="danger"
        iconName="trash-outline"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    padding: 16,
    paddingBottom: 8,
  },
  listContent: {
    padding: 16,
    paddingTop: 6,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  flexOne: {
    flex: 1,
  },
  bizName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 22,
  },
  actionEdit: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.primaryAccent,
    marginLeft: 5,
  },
  actionDelete: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.danger,
    marginLeft: 5,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 48,
    paddingHorizontal: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 10,
    fontSize: 14,
  },
});
