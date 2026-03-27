import { useEffect, useState } from 'react';
import { TouchableOpacity, View, Image, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { getCats } from '../../storage';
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

function CatAvatarButton() {
  const router = useRouter();
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    getCats().then((cats) => {
      if (cats.length > 0) setPhotoUri(cats[0].photoUri ?? null);
    });
  }, []);

  return (
    <TouchableOpacity
      onPress={() => router.push('/cats')}
      style={styles.avatarBtn}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder} />
      )}
    </TouchableOpacity>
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
          headerRight: () => <CatAvatarButton />,
        }}
      >
        <Tabs.Screen name="index" options={{ title: '홈' }} />
        <Tabs.Screen name="cats" options={{ title: '우리 고양이' }} />
        <Tabs.Screen name="records" options={{ title: '오늘의 기록' }} />
        <Tabs.Screen name="appointments" options={{ title: '내원기록' }} />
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
  avatarBtn: {
    paddingRight: 16,
    paddingLeft: 8,
    justifyContent: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
  },
});
