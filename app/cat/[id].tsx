import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, TextInput,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { differenceInCalendarDays, format, differenceInYears, differenceInMonths } from 'date-fns';
import { Colors } from '../../constants/colors';
import { Appointment, Cat, CatRecord, RecordType } from '../../types';
import { getCats, getRecordsByCat, getRecordTypes, updateCat, getAppointmentsByCat } from '../../storage';

export default function CatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [cat, setCat] = useState<Cat | null>(null);
  const [records, setRecords] = useState<CatRecord[]>([]);
  const [recordTypes, setRecordTypes] = useState<RecordType[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState('');

  useFocusEffect(
    useCallback(() => {
      load();
    }, [id])
  );

  async function load() {
    const [cats, recs, types, appts] = await Promise.all([getCats(), getRecordsByCat(id), getRecordTypes(), getAppointmentsByCat(id)]);
    setAppointments(appts.filter((a) => !a.isCompleted));
    const found = cats.find((c) => c.id === id);
    setCat(found ?? null);
    setEditName(found?.name ?? '');
    setRecords(recs);
    setRecordTypes(types);
  }

  async function toggleRecordType(typeId: string) {
    if (!cat) return;
    const enabled = cat.enabledRecordTypeIds.includes(typeId)
      ? cat.enabledRecordTypeIds.filter((i) => i !== typeId)
      : [...cat.enabledRecordTypeIds, typeId];
    await updateCat(cat.id, { enabledRecordTypeIds: enabled });
    setCat({ ...cat, enabledRecordTypeIds: enabled });
  }

  async function saveName() {
    if (!cat || !editName.trim()) return;
    await updateCat(cat.id, { name: editName.trim() });
    setCat({ ...cat, name: editName.trim() });
    setEditMode(false);
  }

  function getAge(birthday?: string) {
    if (!birthday) return null;
    const b = new Date(birthday);
    const years = differenceInYears(new Date(), b);
    const months = differenceInMonths(new Date(), b) % 12;
    if (years > 0) return `${years}살 ${months}개월`;
    return `${months}개월`;
  }

  if (!cat) return null;

  const recentRecords = records.slice(0, 5);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile */}
      <View style={styles.profileCard}>
        {editMode ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.nameInput}
              value={editName}
              onChangeText={setEditName}
              autoFocus
            />
            <TouchableOpacity onPress={saveName} style={styles.saveSmallBtn}>
              <Text style={styles.saveSmallText}>저장</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditMode(true)}>
            <Text style={styles.catName}>{cat.name}</Text>
          </TouchableOpacity>
        )}
        <View style={styles.infoRow}>
          {cat.breed && <Text style={styles.infoChip}>{cat.breed}</Text>}
          {cat.gender && (
            <Text style={styles.infoChip}>
              {cat.gender === 'male' ? '수컷' : '암컷'}{cat.neutered ? ' (중성화)' : ''}
            </Text>
          )}
          {cat.birthday ? (
            <Text style={styles.infoChip}>{getAge(cat.birthday)}</Text>
          ) : cat.estimatedAge ? (
            <Text style={styles.infoChip}>추정 {cat.estimatedAge}</Text>
          ) : null}
        </View>
      </View>

      {/* Quick Record Button */}
      <TouchableOpacity
        style={styles.recordBtn}
        onPress={() => router.push({ pathname: '/record/new', params: { catId: cat.id } })}
      >
        <Text style={styles.recordBtnText}>+ 기록 추가</Text>
      </TouchableOpacity>

      {/* Enabled Record Types */}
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

      {/* Appointments */}
      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>병원 일정</Text>
          <TouchableOpacity onPress={() => router.push({ pathname: '/appointment/new', params: { catId: id } })}>
            <Text style={styles.sectionAdd}>+ 추가</Text>
          </TouchableOpacity>
        </View>
        {appointments.length === 0 ? (
          <Text style={styles.emptySmall}>예정된 일정 없음</Text>
        ) : (
          appointments.slice(0, 3).map((a) => {
            const diff = differenceInCalendarDays(new Date(a.scheduledDate), new Date());
            const ddayLabel = diff === 0 ? '오늘' : diff === 1 ? '내일' : diff < 0 ? `D+${Math.abs(diff)}` : `D-${diff}`;
            const ddayColor = diff <= 1 ? Colors.danger : diff <= 7 ? Colors.warning : Colors.primary;
            return (
              <TouchableOpacity
                key={a.id}
                style={styles.apptRow}
                onPress={() => router.push({ pathname: '/appointment/new', params: { id: a.id } })}
              >
                <View style={[styles.apptDday, { backgroundColor: ddayColor + '20' }]}>
                  <Text style={[styles.apptDdayText, { color: ddayColor }]}>{ddayLabel}</Text>
                </View>
                <View style={styles.recInfo}>
                  <Text style={styles.recType}>{a.title}</Text>
                  <Text style={styles.recTime}>{format(new Date(a.scheduledDate), 'M월 d일')}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Recent Records */}
      {recentRecords.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>최근 기록</Text>
          {recentRecords.map((rec) => {
            const type = recordTypes.find((t) => t.id === rec.recordTypeId);
            return (
              <TouchableOpacity
                key={rec.id}
                style={styles.recRow}
                onPress={() => router.push(`/record/${rec.id}`)}
              >
                <View style={styles.recInfo}>
                  <Text style={styles.recType}>{type?.name ?? '기록'}</Text>
                  <Text style={styles.recTime}>
                    {format(new Date(rec.timestamp), 'M/d')} {rec.timeLabel ?? format(new Date(rec.timestamp), 'HH:mm')}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  profileCard: {
    backgroundColor: Colors.surface, borderRadius: 20, padding: 24,
    alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  catName: { fontSize: 24, fontWeight: '700', color: Colors.text },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameInput: {
    fontSize: 20, fontWeight: '700', color: Colors.text,
    borderBottomWidth: 2, borderBottomColor: Colors.primary, minWidth: 120, textAlign: 'center',
  },
  saveSmallBtn: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  saveSmallText: { color: Colors.white, fontWeight: '600' },
  infoRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  infoChip: {
    fontSize: 13, color: Colors.primary,
    backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 10,
  },
  recordBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center',
  },
  recordBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
  section: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  sectionAdd: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  emptySmall: { fontSize: 13, color: Colors.textSecondary },
  apptRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  apptDday: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, minWidth: 40, alignItems: 'center' },
  apptDdayText: { fontSize: 12, fontWeight: '700' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  typeIcon: { width: 36, height: 36, borderRadius: 10 },
  typeName: { flex: 1, fontSize: 15, color: Colors.text },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recInfo: { flex: 1 },
  recType: { fontSize: 14, fontWeight: '600', color: Colors.text },
  recTime: { fontSize: 12, color: Colors.textSecondary },
});
