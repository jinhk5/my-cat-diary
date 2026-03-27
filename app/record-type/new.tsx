import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { RecordField, FieldType } from '../../types';
import { saveRecordType } from '../../storage';

const ICON_OPTIONS = ['🐾', '💉', '🩺', '🍽️', '⚖️', '🛁', '😴', '🏃', '❤️', '🌡️', '💊', '🐟'];
const COLOR_OPTIONS = ['#FF8C69', '#6CB4EE', '#9C88FF', '#4CAF50', '#FF9800', '#E91E63', '#00BCD4', '#795548'];

export default function NewRecordTypeScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(ICON_OPTIONS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [fields, setFields] = useState<RecordField[]>([]);
  const [showInStats, setShowInStats] = useState(true);
  const [showOnHome, setShowOnHome] = useState(true);
  const [showTime, setShowTime] = useState(true);

  function addField() {
    setFields((prev) => [
      ...prev,
      { id: Math.random().toString(36).slice(2), name: '', type: 'text' },
    ]);
  }

  function updateField(index: number, updates: Partial<RecordField>) {
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...updates } : f)));
  }

  function removeField(index: number) {
    setFields((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('항목 이름을 입력해주세요'); return; }
    await saveRecordType({ name: name.trim(), icon, color, fields, showInStats, showOnHome, showTime });
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.field}>
        <Text style={styles.label}>항목 이름 *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="예: 체중, 밥, 그루밍..."
          placeholderTextColor={Colors.textSecondary}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>색상</Text>
        <View style={styles.colorRow}>
          {COLOR_OPTIONS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]}
              onPress={() => setColor(c)}
            />
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <View style={styles.fieldHeader}>
          <Text style={styles.label}>입력 필드</Text>
          <TouchableOpacity onPress={addField} style={styles.addFieldBtn}>
            <Text style={styles.addFieldText}>+ 추가</Text>
          </TouchableOpacity>
        </View>
        {fields.map((field, index) => (
          <FieldEditor
            key={field.id}
            field={field}
            onChange={(updates) => updateField(index, updates)}
            onRemove={() => removeField(index)}
          />
        ))}
        {fields.length === 0 && (
          <Text style={styles.noFields}>필드가 없으면 메모만 입력할 수 있어요</Text>
        )}
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleInfo}>
          <Text style={styles.label}>홈 화면에 표시</Text>
          <Text style={styles.noFields}>홈 화면 고양이 카드에서 오늘의 활동으로 보여줍니다</Text>
        </View>
        <Switch
          value={showOnHome}
          onValueChange={setShowOnHome}
          trackColor={{ false: Colors.border, true: Colors.primary }}
          thumbColor={Colors.white}
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleInfo}>
          <Text style={styles.label}>통계에 표시</Text>
          <Text style={styles.noFields}>통계 화면에서 이 항목의 차트를 보여줍니다</Text>
        </View>
        <Switch
          value={showInStats}
          onValueChange={setShowInStats}
          trackColor={{ false: Colors.border, true: Colors.primary }}
          thumbColor={Colors.white}
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleInfo}>
          <Text style={styles.label}>시간 기록</Text>
          <Text style={styles.noFields}>기록 추가 시 시간을 함께 입력할 수 있습니다</Text>
        </View>
        <Switch
          value={showTime}
          onValueChange={setShowTime}
          trackColor={{ false: Colors.border, true: Colors.primary }}
          thumbColor={Colors.white}
        />
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>저장</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function FieldEditor({
  field, onChange, onRemove,
}: { field: RecordField; onChange: (u: Partial<RecordField>) => void; onRemove: () => void }) {
  const [optionsText, setOptionsText] = useState((field.options ?? []).join(', '));

  const types: { value: FieldType; label: string }[] = [
    { value: 'text', label: '텍스트' },
    { value: 'number', label: '숫자' },
    { value: 'select', label: '선택' },
    { value: 'boolean', label: '예/아니오' },
  ];

  return (
    <View style={styles.fieldEditor}>
      <View style={styles.fieldEditorRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={field.name}
          onChangeText={(v) => onChange({ name: v })}
          placeholder="필드 이름"
          placeholderTextColor={Colors.textSecondary}
        />
        <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
          <Text style={styles.removeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipRow}>
        {types.map((t) => (
          <TouchableOpacity
            key={t.value}
            style={[styles.chip, field.type === t.value && styles.chipActive]}
            onPress={() => onChange({ type: t.value, options: t.value === 'select' ? (field.options ?? []) : undefined })}
          >
            <Text style={[styles.chipText, field.type === t.value && styles.chipTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {field.type === 'select' && (
        <TextInput
          style={styles.input}
          value={optionsText}
          onChangeText={(v) => {
            setOptionsText(v);
            onChange({ options: v.split(',').map((s) => s.trim()).filter(Boolean) });
          }}
          onBlur={() => {
            const opts = optionsText.split(',').map((s) => s.trim()).filter(Boolean);
            setOptionsText(opts.join(', '));
            onChange({ options: opts });
          }}
          placeholder="옵션을 쉼표로 구분 (예: 정상, 이상)"
          placeholderTextColor={Colors.textSecondary}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  field: { gap: 10 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
  colorRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotActive: { borderWidth: 3, borderColor: Colors.text },
  fieldHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addFieldBtn: { backgroundColor: Colors.primaryLight, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  addFieldText: { color: Colors.primary, fontWeight: '600', fontSize: 14 },
  noFields: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', paddingVertical: 12 },
  fieldEditor: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14,
    gap: 10, borderWidth: 1, borderColor: Colors.border,
  },
  fieldEditorRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  removeBtn: { padding: 10 },
  removeBtnText: { fontSize: 16, color: Colors.danger },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  toggleInfo: { flex: 1, gap: 4, marginRight: 12 },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
});
