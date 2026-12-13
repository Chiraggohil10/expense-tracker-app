import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import ActionButton from './ActionButton';
import { cardShadow, colors } from '../utils/theme';

/**
 * Styled confirmation modal dialog replacing native Alert.alert confirmations.
 */
export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  iconName = 'trash-outline',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const isDanger = variant === 'danger';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => !loading && onCancel()}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => !loading && onCancel()}
        />
        <View style={[styles.card, cardShadow]}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: isDanger
                  ? colors.dangerLight
                  : colors.primaryLight,
              },
            ]}
          >
            <Icon
              name={iconName}
              size={28}
              color={isDanger ? colors.danger : colors.primary}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.btnRow}>
            <ActionButton
              title={cancelText}
              variant="secondary"
              disabled={loading}
              onPress={onCancel}
              style={styles.halfBtn}
            />
            <ActionButton
              title={confirmText}
              variant={isDanger ? 'danger' : 'primary'}
              loading={loading}
              onPress={onConfirm}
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
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  btnRow: {
    flexDirection: 'row',
    width: '100%',
  },
  halfBtn: {
    flex: 1,
    marginHorizontal: 5,
  },
});
