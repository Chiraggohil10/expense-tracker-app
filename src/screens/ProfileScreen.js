import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ActionButton from '../components/ActionButton';
import ConfirmDialog from '../components/ConfirmDialog';
import { cardShadow, colors } from '../utils/theme';

export default function ProfileScreen() {
  const { user, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setConfirmVisible(false);
      showToast('Logged out successfully', 'info');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.avatarCard, cardShadow]}>
        <View style={styles.avatarCircle}>
          <Icon name="person" size={34} color={colors.primary} />
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <View style={[styles.roleBadge, isAdmin && styles.adminBadge]}>
          <Icon
            name={isAdmin ? 'shield-checkmark' : 'briefcase'}
            size={13}
            color={isAdmin ? colors.warning : colors.primary}
          />
          <Text style={[styles.roleText, isAdmin && styles.adminRoleText]}>
            {isAdmin ? 'Master Admin' : 'Business Member'}
          </Text>
        </View>
      </View>

      <View style={[styles.card, cardShadow]}>
        <Text style={styles.cardTitle}>Account Information</Text>
        <View style={styles.infoRow}>
          <View style={styles.labelRow}>
            <Icon name="person-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.label}>Full Name</Text>
          </View>
          <Text style={styles.value}>{user?.name}</Text>
        </View>
        <View style={styles.infoRow}>
          <View style={styles.labelRow}>
            <Icon name="mail-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.label}>Email</Text>
          </View>
          <Text style={styles.value}>{user?.email}</Text>
        </View>
        <View style={[styles.infoRow, styles.lastRow]}>
          <View style={styles.labelRow}>
            <Icon name="key-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.label}>Access Level</Text>
          </View>
          <Text style={styles.value}>
            {isAdmin ? 'Master Admin' : 'Standard User'}
          </Text>
        </View>
      </View>

      <ActionButton
        title="Logout"
        variant="danger"
        iconName="log-out-outline"
        onPress={() => setConfirmVisible(true)}
      />

      <ConfirmDialog
        visible={confirmVisible}
        title="Logout"
        message="Are you sure you want to log out of your account?"
        confirmText="Logout"
        variant="danger"
        iconName="log-out-outline"
        loading={loggingOut}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={handleConfirmLogout}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
  },
  avatarCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  userName: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.text,
  },
  userEmail: {
    fontSize: 13.5,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 10,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  adminBadge: {
    backgroundColor: colors.warningLight,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginLeft: 5,
  },
  adminRoleText: {
    color: colors.warning,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  lastRow: {
    paddingBottom: 2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: 13.5,
    color: colors.textSecondary,
    marginLeft: 8,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
});
