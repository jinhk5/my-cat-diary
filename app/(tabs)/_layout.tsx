import { useState } from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Colors } from '../../constants/colors';
import SideMenu from '../../components/SideMenu';

function HamburgerIcon() {
  return (
    <View style={styles.hamburger}>
      <View style={styles.line} />
      <View style={styles.line} />
      <View style={styles.line} />
    </View>
  );
}

export default function TabLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarStyle: { display: 'none' },
          tabBarIcon: () => null,
          headerStyle: { backgroundColor: Colors.background },
          headerTintColor: Colors.text,
          headerShadowVisible: false,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => setMenuOpen(true)}
              style={styles.headerBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <HamburgerIcon />
            </TouchableOpacity>
          ),
        }}
      >
        <Tabs.Screen name="index" options={{ title: '홈' }} />
        <Tabs.Screen name="cats" options={{ title: '우리 고양이' }} />
        <Tabs.Screen name="records" options={{ title: '오늘의 기록' }} />
        <Tabs.Screen name="appointments" options={{ title: '일정' }} />
        <Tabs.Screen name="stats" options={{ title: '통계' }} />
        <Tabs.Screen name="settings" options={{ title: '설정' }} />
      </Tabs>
      <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  headerBtn: {
    paddingLeft: 16,
    paddingRight: 8,
    justifyContent: 'center',
  },
  hamburger: {
    gap: 5,
    justifyContent: 'center',
  },
  line: {
    width: 22,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.text,
  },
});
