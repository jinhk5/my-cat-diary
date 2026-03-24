import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { RecordType } from '../../types';
import { getRecordTypes, deleteRecordType } from '../../storage';

export default function SettingsScreen() {
  const router = useRouter();
  const [types, setTypes] = useState<RecordType[]>([]);

  useFocusEffect(
    useCallback(() => {
      getRecordTypes().then(setTypes);
    }, [])
  );

  function handleDelete(type: RecordType) {
    if (type.isDefault) {
      Alert.alert('안내', '기본 항목은 삭제할 수 없어요.');
      return;
    }
    Alert.alert('삭제 확인', `"${type.name}" 항목을 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제', style: 'destructive',
        onPress: async () => {
          await deleteRecordType(type.id);
          setTypes((prev) => prev.filter((t) => t.id !== type.id));
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>기록 항목 관리</Text>
      <Text style={styles.sectionDesc}>길게 눌러서 삭제, 탭해서 수정할 수 있어요.</Text>
      <FlatList
        data={types}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push(`/record-type/${item.id}`)}
            onLongPress={() => handleDelete(item)}
          >
            <View style={[styles.iconBox, { backgroundColor: item.color + '25' }]} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.fields}>{item.fields.length}개 필드</Text>
            </View>
            {item.isDefault && <Text style={styles.badge}>기본</Text>}
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/record-type/new')}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 20, marginHorizontal: 16 },
  sectionDesc: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, marginHorizontal: 16, marginBottom: 8 },
  list: { padding: 16, gap: 10, paddingBottom: 80 },
  row: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  iconBox: { width: 44, height: 44, borderRadius: 12 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: Colors.text },
  fields: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  badge: {
    fontSize: 11, color: Colors.primary,
    backgroundColor: Colors.primaryLight, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 8, fontWeight: '600',
  },
  arrow: { fontSize: 22, color: Colors.textSecondary },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary, shadowOpacity: 0.4,
    shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  fabText: { fontSize: 28, color: Colors.white, lineHeight: 32 },
});
