import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { format } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors } from '../../constants/colors';
import { CatRecord, RecordType, RecordField } from '../../types';
import { getRecords, getRecordTypes, updateRecord, deleteRecord } from '../../storage';

export default function EditRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [record, setRecord] = useState<CatRecord | null>(null);
  const [recordType, setRecordType] = useState<RecordType | null>(null);
  const [data, setData] = useState<{ [k: string]: any }>({});
  const [memo, setMemo] = useState('');
  const [timestamp, setTimestamp] = useState<Date>(new Date());
  const [timeLabel, setTimeLabel] = useState<string | null>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const TIME_PRESETS = [
    { label: '새벽', hour: 3 },
    { label: '오전', hour: 10 },
    { label: '오후', hour: 15 },
    { label: '밤', hour: 21 },
  ];

  useEffect(() => {
    Promise.all([getRecords(), getRecordTypes()]).then(([records, types]) => {
      const rec = records.find((r) => r.id === id);
      if (!rec) return;
      const type = types.find((t) => t.id === rec.recordTypeId);
      setRecord(rec);
      setRecordType(type ?? null);
      setData(rec.data);
      setMemo(rec.memo ?? '');
      setTimestamp(new Date(rec.timestamp));
      setTimeLabel(rec.timeLabel ?? null);
    });
  }, [id]);

  function setField(fieldId: string, value: any) {
    setData((prev) => ({ ...prev, [fieldId]: value }));
  }

  async function handleSave() {
    if (!record) return;
    await updateRecord(record.id, {
      data,
      memo: memo.trim() || undefined,
      timestamp: timestamp.toISOString(),
      timeLabel: timeLabel ?? undefined,
    });
    router.back();
  }

  async function handleDelete() {
    Alert.alert('삭제', '이 기록을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제', style: 'destructive',
        onPress: async () => { await deleteRecord(id); router.back(); },
      },
    ]);
  }

  if (!record || !recordType) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{recordType.name} 수정</Text>
      </View>

      {recordType.fields.map((field) => (
        <FieldInput key={field.id} field={field} value={data[field.id]} onChange={(v) => setField(field.id, v)} />
      ))}

      <View style={styles.field}>
        <Text style={styles.label}>메모</Text>
        <TextInput
          style={[styles.input, styles.memoInput]}
          value={memo}
          onChangeText={setMemo}
          placeholder="메모"
          placeholderTextColor={Colors.textSecondary}
          multiline
        />
      </View>

      {(recordType.showTime ?? true) && (
        <View style={styles.field}>
          <Text style={styles.label}>시간</Text>
          <View style={styles.timeRow}>
            {TIME_PRESETS.map((p) => (
              <TouchableOpacity
                key={p.label}
                style={[styles.timeChip, timeLabel === p.label && styles.timeChipActive]}
                onPress={() => {
                  const d = new Date(timestamp);
                  d.setHours(p.hour, 0, 0, 0);
                  setTimestamp(d);
                  setTimeLabel(p.label);
                }}
              >
                <Text style={[styles.timeChipText, timeLabel === p.label && styles.timeChipTextActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.timeChip, timeLabel === null && styles.timeChipActive]}
              onPress={() => { setTimeLabel(null); setShowTimePicker(true); }}
            >
              <Text style={[styles.timeChipText, timeLabel === null && styles.timeChipTextActive]}>
                {timeLabel === null ? format(timestamp, 'HH:mm') : '직접'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <Modal visible={showTimePicker} transparent animationType="fade">
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowTimePicker(false)}>
          <View style={styles.modalSheet}>
            <DateTimePicker
              value={timestamp}
              mode="time"
              display="spinner"
              locale="ko"
              onChange={(_, date) => { if (date) setTimestamp(date); }}
            />
            <TouchableOpacity style={styles.doneBtn} onPress={() => setShowTimePicker(false)}>
              <Text style={styles.doneBtnText}>완료</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>저장</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
        <Text style={styles.deleteBtnText}>기록 삭제</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function FieldInput({ field, value, onChange }: { field: RecordField; value: any; onChange: (v: any) => void }) {
  if (field.type === 'select' || field.type === 'boolean') {
    const options = field.type === 'boolean' ? ['예', '아니오'] : (field.options ?? []);
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{field.name}</Text>
        <View style={styles.chipRow}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={[styles.chip, value === opt && styles.chipActive]}
              onPress={() => onChange(value === opt ? undefined : opt)}
            >
              <Text style={[styles.chipText, value === opt && styles.chipTextActive]}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{field.name}</Text>
      <TextInput
        style={styles.input}
        value={value ?? ''}
        onChangeText={onChange}
        keyboardType={field.type === 'number' ? 'numeric' : 'default'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
  memoInput: { minHeight: 80, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 14, color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  timeRow: { flexDirection: 'row', gap: 8 },
  timeChip: {
    flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  timeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  timeChipText: { fontSize: 14, color: Colors.text },
  timeChipTextActive: { color: Colors.white, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: Colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 40, paddingTop: 8,
  },
  doneBtn: { alignSelf: 'flex-end', marginRight: 16, backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  doneBtnText: { color: Colors.white, fontWeight: '600' },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
  deleteBtn: { borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.danger },
  deleteBtnText: { fontSize: 15, color: Colors.danger, fontWeight: '600' },
});
