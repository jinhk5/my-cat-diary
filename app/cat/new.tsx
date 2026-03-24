import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Image, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors } from '../../constants/colors';
import { saveCat, getRecordTypes } from '../../storage';

export default function NewCatScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [breed, setBreed] = useState('');
  const [unknownBirthday, setUnknownBirthday] = useState(false);
  const [birthday, setBirthday] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [estimatedAge, setEstimatedAge] = useState('');
  const [genderOption, setGenderOption] = useState<'male' | 'female' | 'neutered' | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  async function pickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '사진 접근 권한이 필요해요.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('이름을 입력해주세요');
      return;
    }
    const types = await getRecordTypes();
    await saveCat({
      name: name.trim(),
      breed: breed.trim() || undefined,
      birthday: birthday ? birthday.toISOString().split('T')[0] : undefined,
      estimatedAge: !birthday && estimatedAge.trim() ? estimatedAge.trim() : undefined,
      gender: genderOption === 'male' ? 'male' : genderOption === 'female' ? 'female' : undefined,
      neutered: genderOption === 'neutered' || undefined,
      photoUri: photoUri ?? undefined,
      enabledRecordTypeIds: types.map((t) => t.id),
    });
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 사진 */}
      <TouchableOpacity style={styles.photoArea} onPress={pickPhoto}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photo} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Text style={styles.photoPlaceholderText}>사진 추가</Text>
            <Text style={styles.photoPlaceholderSub}>탭하여 선택</Text>
          </View>
        )}
      </TouchableOpacity>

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
            <Text style={[styles.unknownToggle, unknownBirthday && styles.unknownToggleActive]}>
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

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>저장</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 24, gap: 20, paddingBottom: 40 },
  photoArea: { alignItems: 'center', marginBottom: 4 },
  photo: { width: 120, height: 120, borderRadius: 60 },
  photoPlaceholder: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', gap: 4,
    borderWidth: 2, borderColor: Colors.primary, borderStyle: 'dashed',
  },
  photoPlaceholderText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  photoPlaceholderSub: { fontSize: 11, color: Colors.textSecondary },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unknownToggle: { fontSize: 13, color: Colors.textSecondary },
  unknownToggleActive: { color: Colors.primary, fontWeight: '600' },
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
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, padding: 16,
    alignItems: 'center', marginTop: 8,
  },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
});
