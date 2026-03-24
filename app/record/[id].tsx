import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { format } from 'date-fns';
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
  const [timestamp, setTimestamp] = useState('');

  useEffect(() => {
    Promise.all([getRecords(), getRecordTypes()]).then(([records, types]) => {
      const rec = records.find((r) => r.id === id);
      if (!rec) return;
      const type = types.find((t) => t.id === rec.recordTypeId);
      setRecord(rec);
      setRecordType(type ?? null);
      setData(rec.data);
      setMemo(rec.memo ?? '');
      setTimestamp(format(new Date(rec.timestamp), "yyyy-MM-dd'T'HH:mm"));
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
      timestamp: new Date(timestamp).toISOString(),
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

      <View style={styles.field}>
        <Text style={styles.label}>시간</Text>
        <TextInput
          style={styles.input}
          value={timestamp}
          onChangeText={setTimestamp}
        />
      </View>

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
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
  deleteBtn: { borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.danger },
  deleteBtnText: { fontSize: 15, color: Colors.danger, fontWeight: '600' },
});
