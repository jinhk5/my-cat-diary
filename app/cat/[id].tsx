import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, TextInput, Image, Platform, Modal,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { differenceInYears, differenceInMonths } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../constants/colors';
import { Cat, RecordType } from '../../types';
import { getCats, getRecordTypes, updateCat, deleteCat } from '../../storage';

export default function CatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [cat, setCat] = useState<Cat | null>(null);
  const [recordTypes, setRecordTypes] = useState<RecordType[]>([]);

  // Edit fields
  const [name, setName] = useState('');
  const [breed, setBreed] = useState('');
  const [unknownBirthday, setUnknownBirthday] = useState(false);
  const [birthday, setBirthday] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [estimatedAge, setEstimatedAge] = useState('');
  const [genderOption, setGenderOption] = useState<'male' | 'female' | 'neutered' | null>(null);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [id])
  );

  async function load() {
    const [cats, types] = await Promise.all([getCats(), getRecordTypes()]);
    const found = cats.find((c) => c.id === id);
    if (!found) return;
    setCat(found);
    setRecordTypes(types);

    setName(found.name);
    setBreed(found.breed ?? '');
    if (found.birthday) {
      setBirthday(new Date(found.birthday));
      setUnknownBirthday(false);
    } else {
      setBirthday(null);
      setUnknownBirthday(true);
      setEstimatedAge(found.estimatedAge ?? '');
    }
    if (found.neutered) {
      setGenderOption('neutered');
    } else if (found.gender) {
      setGenderOption(found.gender);
    } else {
      setGenderOption(null);
    }
  }

  async function handleSave() {
    if (!cat || !name.trim()) {
      Alert.alert('이름을 입력해주세요');
      return;
    }
    await updateCat(cat.id, {
      name: name.trim(),
      breed: breed.trim() || undefined,
      birthday: !unknownBirthday && birthday ? birthday.toISOString().split('T')[0] : undefined,
      estimatedAge: unknownBirthday && estimatedAge.trim() ? estimatedAge.trim() : undefined,
      gender: genderOption === 'male' ? 'male' : genderOption === 'female' ? 'female' : undefined,
      neutered: genderOption === 'neutered' || undefined,
    });
    router.back();
  }

  async function handleDelete() {
    Alert.alert('삭제', `${cat?.name}을(를) 삭제할까요? 모든 기록도 함께 삭제됩니다.`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제', style: 'destructive',
        onPress: async () => {
          await deleteCat(id);
          router.back();
        },
      },
    ]);
  }

  async function toggleRecordType(typeId: string) {
    if (!cat) return;
    const enabled = cat.enabledRecordTypeIds.includes(typeId)
      ? cat.enabledRecordTypeIds.filter((i) => i !== typeId)
      : [...cat.enabledRecordTypeIds, typeId];
    await updateCat(cat.id, { enabledRecordTypeIds: enabled });
    setCat({ ...cat, enabledRecordTypeIds: enabled });
  }

  async function pickPhoto() {
    if (!cat) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '사진 접근 권한이 필요합니다.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      await updateCat(cat.id, { photoUri: uri });
      setCat({ ...cat, photoUri: uri });
    }
  }

  function getAge(b: Date) {
    const years = differenceInYears(new Date(), b);
    const months = differenceInMonths(new Date(), b) % 12;
    if (years > 0) return `${years}살 ${months}개월`;
    return `${months}개월`;
  }

  if (!cat) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 프로필 사진 */}
      <TouchableOpacity style={styles.photoArea} onPress={pickPhoto}>
        {cat.photoUri ? (
          <Image source={{ uri: cat.photoUri }} style={styles.photo} />
        ) : (
          <View style={styles.photoPlaceholder} />
        )}
        <View style={styles.photoEditBadge}>
          <Text style={styles.photoEditText}>편집</Text>
        </View>
      </TouchableOpacity>
      {birthday && (
        <Text style={styles.ageLabel}>{getAge(birthday)}</Text>
      )}
      {unknownBirthday && estimatedAge ? (
        <Text style={styles.ageLabel}>추정 {estimatedAge}</Text>
      ) : null}

      {/* 이름 */}
      <View style={styles.field}>
        <Text style={styles.label}>이름 *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="고양이 이름"
          placeholderTextColor={Colors.textSecondary}
        />
      </View>

      {/* 품종 */}
      <View style={styles.field}>
        <Text style={styles.label}>품종</Text>
        <TextInput
          style={styles.input}
          value={breed}
          onChangeText={setBreed}
          placeholder="예: 코리안숏헤어"
          placeholderTextColor={Colors.textSecondary}
        />
      </View>

      {/* 생년월일 */}
      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>생년월일</Text>
          <TouchableOpacity
            onPress={() => {
              setUnknownBirthday(!unknownBirthday);
              setBirthday(null);
              setEstimatedAge('');
            }}
          >
            <Text style={[styles.toggleText, unknownBirthday && styles.toggleTextActive]}>
              생년월일 모름
            </Text>
          </TouchableOpacity>
        </View>
        {!unknownBirthday ? (
          <>
            <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
              <Text style={birthday ? styles.inputText : styles.inputPlaceholder}>
                {birthday ? birthday.toISOString().split('T')[0] : '날짜 선택'}
              </Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={birthday ?? new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={new Date()}
                locale="ko"
                onChange={(_, date) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (date) setBirthday(date);
                }}
              />
            )}
            {showDatePicker && Platform.OS === 'ios' && (
              <TouchableOpacity style={styles.doneBtn} onPress={() => setShowDatePicker(false)}>
                <Text style={styles.doneBtnText}>완료</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <TextInput
            style={styles.input}
            value={estimatedAge}
            onChangeText={setEstimatedAge}
            placeholder="예: 3살, 6개월"
            placeholderTextColor={Colors.textSecondary}
          />
        )}
      </View>

      {/* 성별 */}
      <View style={styles.field}>
        <Text style={styles.label}>성별</Text>
        <View style={styles.genderRow}>
          {([
            { value: 'male', label: '수컷' },
            { value: 'female', label: '암컷' },
            { value: 'neutered', label: '중성화' },
          ] as const).map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.genderBtn, genderOption === opt.value && styles.genderBtnActive]}
              onPress={() => setGenderOption(genderOption === opt.value ? null : opt.value)}
            >
              <Text style={[styles.genderText, genderOption === opt.value && styles.genderTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 사용 중인 기록 항목 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>사용 중인 기록 항목</Text>
        {recordTypes.map((type) => (
          <View key={type.id} style={styles.typeRow}>
            <View style={[styles.typeIcon, { backgroundColor: type.color + '25' }]} />
            <Text style={styles.typeName}>{type.name}</Text>
            <Switch
              value={cat.enabledRecordTypeIds.includes(type.id)}
              onValueChange={() => toggleRecordType(type.id)}
              trackColor={{ true: Colors.primary }}
            />
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>저장</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
        <Text style={styles.deleteBtnText}>고양이 삭제</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 24, gap: 20, paddingBottom: 40 },

  photoArea: { alignItems: 'center', position: 'relative', alignSelf: 'center' },
  photo: { width: 100, height: 100, borderRadius: 50 },
  photoPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.primaryLight },
  photoEditBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: Colors.primary, borderRadius: 12,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  photoEditText: { fontSize: 11, color: Colors.white, fontWeight: '600' },
  ageLabel: { textAlign: 'center', fontSize: 14, color: Colors.textSecondary, marginTop: -12 },

  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleText: { fontSize: 13, color: Colors.textSecondary },
  toggleTextActive: { color: Colors.primary, fontWeight: '600' },
  input: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 14,
    fontSize: 16, color: Colors.text,
    borderWidth: 1, borderColor: Colors.border,
    justifyContent: 'center',
  },
  inputText: { fontSize: 16, color: Colors.text },
  inputPlaceholder: { fontSize: 16, color: Colors.textSecondary },
  doneBtn: {
    marginTop: 8, alignSelf: 'flex-end',
    backgroundColor: Colors.primary, borderRadius: 8,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  doneBtnText: { color: Colors.white, fontWeight: '600' },

  genderRow: { flexDirection: 'row', gap: 12 },
  genderBtn: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: 14, borderRadius: 12, backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border,
  },
  genderBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  genderText: { fontSize: 15, color: Colors.text },
  genderTextActive: { color: Colors.primary, fontWeight: '600' },

  section: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  typeIcon: { width: 36, height: 36, borderRadius: 10 },
  typeName: { flex: 1, fontSize: 15, color: Colors.text },

  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, padding: 16,
    alignItems: 'center', marginTop: 8,
  },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
  deleteBtn: { borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.danger },
  deleteBtnText: { fontSize: 15, color: Colors.danger, fontWeight: '600' },
});
