import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { Colors } from '../../constants/colors';
import { Cat, Appointment } from '../../types';
import { getCats, saveAppointment, getAppointments, updateAppointment, deleteAppointment } from '../../storage';

export default function AppointmentFormScreen() {
  const router = useRouter();
  const { catId: initCatId, id } = useLocalSearchParams<{ catId?: string; id?: string }>();
  const isEdit = !!id;

  const [cats, setCats] = useState<Cat[]>([]);
  const [selectedCatId, setSelectedCatId] = useState(initCatId ?? '');
  const [title, setTitle] = useState('');
  const [scheduledDate, setScheduledDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [memo, setMemo] = useState('');

  useEffect(() => {
    getCats().then((c) => {
      setCats(c);
      if (!initCatId && c.length > 0) setSelectedCatId(c[0].id);
    });
    if (id) {
      getAppointments().then((all) => {
        const found = all.find((a) => a.id === id);
        if (found) {
          setSelectedCatId(found.catId);
          setTitle(found.title);
          setScheduledDate(new Date(found.scheduledDate));
          setMemo(found.memo ?? '');
        }
      });
    }
  }, []);

  async function handleSave() {
    if (!selectedCatId) { Alert.alert('고양이를 선택해주세요'); return; }
    if (!title.trim()) { Alert.alert('제목을 입력해주세요'); return; }
    const data = {
      catId: selectedCatId,
      title: title.trim(),
      scheduledDate: format(scheduledDate, 'yyyy-MM-dd'),
      memo: memo.trim() || undefined,
      isCompleted: false,
    };
    if (isEdit && id) {
      await updateAppointment(id, data);
    } else {
      await saveAppointment(data);
    }
    router.back();
  }

  async function handleDelete() {
    if (!id) return;
    Alert.alert('삭제', '이 내원기록을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { await deleteAppointment(id); router.back(); } },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 고양이 선택 - 2마리 이상일 때만 표시 */}
      {cats.length > 1 && (
        <View style={styles.field}>
          <Text style={styles.label}>고양이</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipRow}>
              {cats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, selectedCatId === cat.id && styles.chipActive]}
                  onPress={() => setSelectedCatId(cat.id)}
                >
                  <Text style={[styles.chipText, selectedCatId === cat.id && styles.chipTextActive]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* 제목 */}
      <View style={styles.field}>
        <Text style={styles.label}>제목 *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="예: 예방접종, 건강검진, 스케일링"
          placeholderTextColor={Colors.textSecondary}
        />
      </View>

      {/* 날짜 */}
      <View style={styles.field}>
        <Text style={styles.label}>날짜 *</Text>
        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={styles.inputText}>
            {format(scheduledDate, 'yyyy년 M월 d일 (eeeee)', { locale: require('date-fns/locale/ko').ko })}
          </Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={scheduledDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            locale="ko"
            onChange={(_, date) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (date) setScheduledDate(date);
            }}
          />
        )}
        {showDatePicker && Platform.OS === 'ios' && (
          <TouchableOpacity style={styles.doneBtn} onPress={() => setShowDatePicker(false)}>
            <Text style={styles.doneBtnText}>완료</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 메모 */}
      <View style={styles.field}>
        <Text style={styles.label}>메모</Text>
        <TextInput
          style={[styles.input, styles.memoInput]}
          value={memo}
          onChangeText={setMemo}
          placeholder="추가 메모"
          placeholderTextColor={Colors.textSecondary}
          multiline
        />
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>{isEdit ? '수정' : '저장'}</Text>
      </TouchableOpacity>

      {isEdit && (
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>삭제</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 14, color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  input: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
    justifyContent: 'center',
  },
  inputText: { fontSize: 15, color: Colors.text },
  memoInput: { minHeight: 80, textAlignVertical: 'top' },
  doneBtn: { alignSelf: 'flex-end', backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8, marginTop: 4 },
  doneBtnText: { color: Colors.white, fontWeight: '600' },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
  deleteBtn: { borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.danger },
  deleteBtnText: { fontSize: 15, color: Colors.danger, fontWeight: '600' },
});
