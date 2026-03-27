import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="cat/new" options={{ title: '고양이 추가', presentation: 'modal', headerBackTitle: '뒤로' }} />
        <Stack.Screen name="cat/[id]" options={{ title: '고양이 상세', headerBackTitle: '뒤로' }} />
        <Stack.Screen name="record/new" options={{ title: '기록 추가', presentation: 'modal' }} />
        <Stack.Screen name="record/[id]" options={{ title: '기록 수정', presentation: 'modal' }} />
        <Stack.Screen name="record-type/new" options={{ title: '항목 추가', presentation: 'modal' }} />
        <Stack.Screen name="record-type/[id]" options={{ title: '항목 수정', presentation: 'modal' }} />
        <Stack.Screen name="appointment/new" options={{ title: '내원기록', presentation: 'modal', headerBackTitle: '뒤로' }} />
      </Stack>
    </>
  );
}
