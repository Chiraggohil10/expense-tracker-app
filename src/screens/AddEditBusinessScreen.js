import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { businessApi } from '../api/endpoints';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import KeyboardScreen from '../components/KeyboardScreen';
import FormInput from '../components/FormInput';
import ActionButton from '../components/ActionButton';
import { getErrorMessage } from '../utils/formatters';
import { cardShadow, colors } from '../utils/theme';

export default function AddEditBusinessScreen({ navigation, route }) {
  const { refreshBusinesses } = useBusiness();
  const { showToast } = useToast();
  const existingBusiness = route?.params?.business || null;
  const isEditing = Boolean(existingBusiness);

  const [name, setName] = useState(existingBusiness?.name || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Business' : 'Add Business',
    });
  }, [navigation, isEditing]);

  async function handleSave() {
    if (!name.trim()) {
      showToast('Business name is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await businessApi.update(existingBusiness._id, { name: name.trim() });
        showToast('Business updated successfully.', 'success');
      } else {
        await businessApi.create({ name: name.trim() });
        showToast('Business created successfully.', 'success');
      }
      await refreshBusinesses();
      navigation.goBack();
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to save business'), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardScreen>
      <View style={[styles.card, cardShadow]}>
        <View style={styles.headerRow}>
          <Icon name="briefcase-outline" size={20} color={colors.primary} />
          <Text style={styles.title}>
            {isEditing ? 'Update Business Name' : 'New Business'}
          </Text>
        </View>
        <Text style={styles.subtitle}>
          All registered users can view and record expenses under this business.
        </Text>

        <FormInput
          label="Business Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. My Business"
          iconName="business-outline"
        />

        <ActionButton
          title={isEditing ? 'Update Business' : 'Create Business'}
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
    padding: 18,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
  },
});
