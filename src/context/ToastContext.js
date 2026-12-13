import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors } from '../utils/theme';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    bg: '#15803D',
    icon: 'checkmark-circle',
  },
  error: {
    bg: '#DC2626',
    icon: 'alert-circle',
  },
  info: {
    bg: '#1E3A8A',
    icon: 'information-circle',
  },
};

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -80,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [opacity, translateY]);

  const showToast = useCallback(
    (message, type = 'info', duration = 3000) => {
      if (!message) {
        return;
      }
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      setToast({ message, type });
      translateY.setValue(-80);
      opacity.setValue(0);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 5,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();

      timerRef.current = setTimeout(() => {
        hideToast();
      }, duration);
    },
    [hideToast, opacity, translateY]
  );

  const cfg = TOAST_STYLES[toast?.type] || TOAST_STYLES.info;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={[styles.overlay, { top: Math.max(insets.top + 8, 16) }]}
        >
          <Animated.View
            style={[
              styles.toastCard,
              { backgroundColor: cfg.bg, opacity, transform: [{ translateY }] },
            ]}
          >
            <Icon name={cfg.icon} size={20} color="#FFFFFF" style={styles.icon} />
            <Text style={styles.message} numberOfLines={3}>
              {toast.message}
            </Text>
            <TouchableOpacity onPress={hideToast} hitSlop={8}>
              <Icon name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9999,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    elevation: 6,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  icon: {
    marginRight: 10,
  },
  message: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
    marginRight: 8,
    lineHeight: 18,
  },
});
