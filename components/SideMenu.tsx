import { useEffect, useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Animated, Pressable, Dimensions } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Colors } from '../constants/colors';

const MENU_ITEMS = [
  { path: '/' as const, label: '홈' },
  { path: '/cats' as const, label: '우리 고양이' },
  { path: '/records' as const, label: '오늘의 기록' },
  { path: '/appointments' as const, label: '일정' },
  { path: '/stats' as const, label: '통계' },
  { path: '/settings' as const, label: '설정' },
];

const DRAWER_WIDTH = 260;

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function SideMenu({ visible, onClose }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 0, duration: 240, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 240, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -DRAWER_WIDTH, duration: 200, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  function navigate(path: string) {
    onClose();
    router.navigate(path as any);
  }

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/' || pathname === '/index';
    return pathname.startsWith(path);
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}>
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerTitle}>고양이 일기</Text>
        </View>
        {MENU_ITEMS.map((item) => {
          const active = isActive(item.path);
          return (
            <TouchableOpacity
              key={item.path}
              style={[styles.item, active && styles.activeItem]}
              onPress={() => navigate(item.path)}
              activeOpacity={0.7}
            >
              <Text style={[styles.itemText, active && styles.activeItemText]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 4, height: 0 },
    elevation: 8,
  },
  drawerHeader: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingLeft: 16,
    paddingRight: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 8,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  item: {
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 16,
    borderRadius: 10,
    marginHorizontal: 8,
    marginVertical: 2,
  },
  activeItem: {
    backgroundColor: Colors.primaryLight,
  },
  itemText: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500',
  },
  activeItemText: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
