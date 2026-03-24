import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, SectionList, TouchableOpacity, Alert, Platform,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors } from '../../constants/colors';
import { Cat, CatRecord, RecordType } from '../../types';
import { getCats, getRecords, getRecordTypes, deleteRecord } from '../../storage';

type Section = { title: string; data: (CatRecord & { cat?: Cat; recordType?: RecordType })[] };

export default function RecordsScreen() {
  const router = useRouter();
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showDatePicker, setShowDatePicker] = useState(false);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [selectedDate])
  );

  async function load() {
    const [cats, records, types] = await Promise.all([getCats(), getRecords(), getRecordTypes()]);
    const dayRecords = records
      .filter((r) => r.timestamp.startsWith(selectedDate))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .map((r) => ({
        ...r,
        cat: cats.find((c) => c.id === r.catId),
        recordType: types.find((t) => t.id === r.recordTypeId),
      }));

    // group by cat
    const bycat: { [catId: string]: typeof dayRecords } = {};
    for (const r of dayRecords) {
      if (!bycat[r.catId]) bycat[r.catId] = [];
      bycat[r.catId].push(r);
    }
    setSections(
      Object.entries(bycat).map(([, items]) => ({
        title: items[0].cat?.name ?? '알 수 없음',
        data: items,
      }))
    );
  }

  function handleDelete(record: CatRecord) {
    Alert.alert('삭제', '이 기록을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제', style: 'destructive',
        onPress: async () => { await deleteRecord(record.id); load(); },
      },
    ]);
  }

  function changeDate(days: number) {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(format(d, 'yyyy-MM-dd'));
  }

  return (
    <View style={styles.container}>
      {/* Date Navigator */}
      <View style={styles.dateNav}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.navBtn}>
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setShowDatePicker(true)}>
          <Text style={styles.dateText}>
            {format(new Date(selectedDate), 'M월 d일 (eee)', { locale: ko })}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => changeDate(1)}
          style={styles.navBtn}
          disabled={selectedDate >= format(new Date(), 'yyyy-MM-dd')}
        >
          <Text style={[styles.navArrow, selectedDate >= format(new Date(), 'yyyy-MM-dd') && styles.disabled]}>›</Text>
        </TouchableOpacity>
      </View>
      {showDatePicker && (
        <DateTimePicker
          value={new Date(selectedDate)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={new Date()}
          locale="ko"
          onChange={(_, date) => {
            setShowDatePicker(Platform.OS === 'ios');
            if (date) setSelectedDate(format(date, 'yyyy-MM-dd'));
          }}
        />
      )}
      {showDatePicker && Platform.OS === 'ios' && (
        <View style={styles.datePickerDone}>
          <TouchableOpacity onPress={() => setShowDatePicker(false)} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>완료</Text>
          </TouchableOpacity>
        </View>
      )}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>기록이 없어요</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.recordCard}
            onPress={() => router.push(`/record/${item.id}`)}
            onLongPress={() => handleDelete(item)}
          >
            <View style={[styles.iconBadge, { backgroundColor: (item.recordType?.color ?? '#ccc') + '30' }]} />
            <View style={styles.recordInfo}>
              <Text style={styles.recordType}>{item.recordType?.name ?? '기록'}</Text>
              <Text style={styles.recordTime}>
                {item.timeLabel ?? format(new Date(item.timestamp), 'HH:mm')}
              </Text>
              {Object.keys(item.data).length > 0 && (
                <Text style={styles.recordData} numberOfLines={1}>
                  {Object.entries(item.data)
                    .filter(([, v]) => v)
                    .map(([, v]) => String(v))
                    .join(' · ')}
                </Text>
              )}
              {item.memo ? <Text style={styles.memo}>{item.memo}</Text> : null}
            </View>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => router.push({ pathname: '/record/new', params: { date: selectedDate } })}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  dateNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
    gap: 20,
  },
  navBtn: { padding: 8 },
  datePickerDone: { backgroundColor: Colors.surface, alignItems: 'flex-end', paddingHorizontal: 16, paddingBottom: 8 },
  doneBtn: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  doneBtnText: { color: Colors.white, fontWeight: '600' },
  navArrow: { fontSize: 28, color: Colors.primary },
  disabled: { color: Colors.border },
  dateText: { fontSize: 17, fontWeight: '600', color: Colors.text },
  list: { padding: 16, paddingBottom: 80, gap: 8 },
  empty: { alignItems: 'center', marginTop: 60, gap: 12 },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  sectionHeader: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary, marginTop: 12, marginBottom: 4 },
  recordCard: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  iconBadge: { width: 44, height: 44, borderRadius: 12 },
  recordInfo: { flex: 1, gap: 2 },
  recordType: { fontSize: 15, fontWeight: '600', color: Colors.text },
  recordTime: { fontSize: 12, color: Colors.textSecondary },
  recordData: { fontSize: 13, color: Colors.text, marginTop: 2 },
  memo: { fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 2 },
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
