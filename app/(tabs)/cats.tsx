import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Image,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { Cat } from '../../types';
import { getCats, deleteCat } from '../../storage';

export default function CatsScreen() {
  const router = useRouter();
  const [cats, setCats] = useState<Cat[]>([]);

  useFocusEffect(
    useCallback(() => {
      getCats().then(setCats);
    }, [])
  );

  function handleDelete(cat: Cat) {
    Alert.alert('삭제 확인', `${cat.name}을(를) 삭제할까요? 관련 기록도 모두 삭제됩니다.`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          await deleteCat(cat.id);
          setCats((prev) => prev.filter((c) => c.id !== cat.id));
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={cats}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>고양이를 추가해보세요!</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/cat/${item.id}`)}
            onLongPress={() => handleDelete(item)}
          >
            <View style={styles.cardLeft}>
              {item.photoUri ? (
                <Image source={{ uri: item.photoUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder} />
              )}
              <View>
                <Text style={styles.catName}>{item.name}</Text>
                <Text style={styles.catInfo}>
                  {[
                    item.breed,
                    item.gender ? (item.gender === 'male' ? '수컷' : '암컷') + (item.neutered ? '(중성화)' : '') : null,
                  ].filter(Boolean).join(' · ') || '정보 없음'}
                </Text>
              </View>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/cat/new')}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { padding: 16, gap: 12, paddingBottom: 80 },
  empty: { alignItems: 'center', marginTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarPlaceholder: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.primaryLight,
  },
  catName: { fontSize: 17, fontWeight: '600', color: Colors.text },
  catInfo: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  arrow: { fontSize: 24, color: Colors.textSecondary },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOpacity: 0.4, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabText: { fontSize: 28, color: Colors.white, lineHeight: 32 },
});
