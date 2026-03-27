import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform, Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { format } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors } from '../../constants/colors';
import { Cat, RecordType, RecordField } from '../../types';
import { getCats, getRecordTypes, saveRecord } from '../../storage';

export default function NewRecordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ catId?: string; date?: string }>();
  const [cats, setCats] = useState<Cat[]>([]);
  const [recordTypes, setRecordTypes] = useState<RecordType[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string>(params.catId ?? '');
  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [data, setData] = useState<{ [fieldId: string]: any }>({});
  const [memo, setMemo] = useState('');
  const baseDate = params.date ? new Date(params.date) : new Date();
  const [timestamp, setTimestamp] = useState<Date | null>(null);
  const [timeLabel, setTimeLabel] = useState<string | null>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const TIME_PRESETS = [
    { label: '새벽', hour: 3 },
    { label: '오전', hour: 10 },
    { label: '오후', hour: 15 },
    { label: '밤', hour: 21 },
  ];

  function selectPreset(preset: { label: string; hour: number }) {
    setTimestamp(new Date(baseDate));
    setTimeLabel(preset.label);
  }

  useEffect(() => {
    Promise.all([getCats(), getRecordTypes()]).then(([c, t]) => {
      setCats(c);
      setRecordTypes(t);
      if (!selectedCatId && c.length > 0) setSelectedCatId(c[0].id);
    });
  }, []);

  const selectedCat = cats.find((c) => c.id === selectedCatId);
  const availableTypes = recordTypes.filter((t) =>
    selectedCat ? selectedCat.enabledRecordTypeIds.includes(t.id) : true
  );
  const selectedType = recordTypes.find((t) => t.id === selectedTypeId);

  function setField(fieldId: string, value: any) {
    setData((prev) => ({ ...prev, [fieldId]: value }));
  }

  async function handleSave() {
    if (!selectedCatId) { Alert.alert('고양이를 선택해주세요'); return; }
    if (!selectedTypeId) { Alert.alert('기록 항목을 선택해주세요'); return; }
    const required = selectedType?.fields.filter((f) => f.required) ?? [];
    for (const f of required) {
      if (!data[f.id]) { Alert.alert(`"${f.name}"을(를) 입력해주세요`); return; }
    }
    await saveRecord({
      catId: selectedCatId,
      recordTypeId: selectedTypeId,
      timestamp: (timestamp ?? baseDate).toISOString(),
      timeLabel: timeLabel ?? undefined,
      data,
      memo: memo.trim() || undefined,
    });
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Cat Selector - 2마리 이상일 때만 표시 */}
      {cats.length > 1 && (
        <View style={styles.field}>
          <Text style={styles.label}>고양이</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipRow}>
              {cats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, selectedCatId === cat.id && styles.chipActive]}
                  onPress={() => { setSelectedCatId(cat.id); setSelectedTypeId(''); setData({}); }}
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

      {/* Record Type Selector */}
      <View style={styles.field}>
        <Text style={styles.label}>기록 항목</Text>
        <View style={styles.typeGrid}>
          {availableTypes.map((type) => (
            <TouchableOpacity
              key={type.id}
              style={[styles.typeCard, selectedTypeId === type.id && styles.typeCardActive]}
              onPress={() => { setSelectedTypeId(type.id); setData({}); }}
            >
              <Text style={[styles.typeName, selectedTypeId === type.id && styles.typeNameActive]}>
                {type.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Fields */}
      {selectedType && selectedType.fields.map((field) => (
        <FieldInput key={field.id} field={field} value={data[field.id]} onChange={(v) => setField(field.id, v)} />
      ))}

      {selectedTypeId && (selectedType?.showTime ?? true) && (
        <View style={styles.field}>
          <Text style={styles.label}>시간</Text>
          <View style={styles.timeRow}>
            {TIME_PRESETS.map((p) => (
              <TouchableOpacity
                key={p.label}
                style={[styles.timeChip, timeLabel === p.label && styles.timeChipActive]}
                onPress={() => selectPreset(p)}
              >
                <Text style={[styles.timeChipText, timeLabel === p.label && styles.timeChipTextActive]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.timeChip, timeLabel === null && timestamp !== null && styles.timeChipActive]}
              onPress={() => { setTimeLabel(null); setShowTimePicker(true); }}
            >
              <Text style={[styles.timeChipText, timeLabel === null && timestamp !== null && styles.timeChipTextActive]}>
                {timeLabel === null && timestamp !== null ? format(timestamp, 'HH:mm') : '직접'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Memo */}
      {selectedTypeId && (
        <View style={styles.field}>
          <Text style={styles.label}>메모</Text>
          <TextInput
            style={[styles.input, styles.memoInput]}
            value={memo}
            onChangeText={setMemo}
            placeholder="메모를 남겨보세요"
            placeholderTextColor={Colors.textSecondary}
            multiline
          />
        </View>
      )}

      {selectedTypeId && (
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>저장</Text>
        </TouchableOpacity>
      )}

      <Modal visible={showTimePicker} transparent animationType="fade">
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowTimePicker(false)}>
          <View style={styles.modalSheet}>
            <DateTimePicker
              value={timestamp ?? new Date()}
              mode="time"
              display="spinner"
              locale="ko"
              onChange={(_, date) => {
                if (date) {
                  setTimestamp(new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), date.getHours(), date.getMinutes()));
                  setTimeLabel(null);
                }
              }}
            />
            <TouchableOpacity style={styles.doneBtn} onPress={() => setShowTimePicker(false)}>
              <Text style={styles.doneBtnText}>완료</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

function FieldInput({ field, value, onChange }: { field: RecordField; value: any; onChange: (v: any) => void }) {
  if (field.type === 'select') {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{field.name}{field.required ? ' *' : ''}</Text>
        <View style={styles.chipRow}>
          {(field.options ?? []).map((opt) => (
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
  if (field.type === 'boolean') {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{field.name}</Text>
        <View style={styles.chipRow}>
          {['예', '아니오'].map((opt) => (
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
      <Text style={styles.label}>{field.name}{field.required ? ' *' : ''}</Text>
      <TextInput
        style={styles.input}
        value={value ?? ''}
        onChangeText={onChange}
        placeholder={field.name + ' 입력'}
        placeholderTextColor={Colors.textSecondary}
        keyboardType={field.type === 'number' ? 'numeric' : 'default'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
  memoInput: { minHeight: 80, textAlignVertical: 'top' },
  inputText: { fontSize: 15, color: Colors.text },
  inputPlaceholder: { fontSize: 15, color: Colors.textSecondary },
  timeRow: { flexDirection: 'row', gap: 8 },
  timeChip: {
    flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  timeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  timeChipText: { fontSize: 14, color: Colors.text },
  timeChipTextActive: { color: Colors.white, fontWeight: '600' },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 40, paddingTop: 8,
  },
  doneBtn: { alignSelf: 'flex-end', marginRight: 16, backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  doneBtnText: { color: Colors.white, fontWeight: '600' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 14, color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  typeCard: {
    width: '30%', paddingVertical: 10, borderRadius: 14,
    backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  typeCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  typeName: { fontSize: 12, color: Colors.text, textAlign: 'center' },
  typeNameActive: { color: Colors.primary, fontWeight: '600' },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
});
