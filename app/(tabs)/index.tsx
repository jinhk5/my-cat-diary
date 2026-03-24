import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { differenceInCalendarDays, format, subDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Colors } from '../../constants/colors';
import { Appointment, Cat, RecordType } from '../../types';
import { getCats, getRecords, getRecordTypes, getUpcomingAppointments } from '../../storage';

type RecordTypeStat = {
  type: RecordType;
  todayCount: number;
  yesterdayCount: number;
};

type CatSummary = {
  cat: Cat;
  stats: RecordTypeStat[];
};

export default function HomeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [summaries, setSummaries] = useState<CatSummary[]>([]);
  const [hasYesterday, setHasYesterday] = useState(false);
  const [upcomingAppts, setUpcomingAppts] = useState<(Appointment & { catName: string })[]>([]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const [cats, records, types, appts] = await Promise.all([
      getCats(), getRecords(), getRecordTypes(), getUpcomingAppointments(14),
    ]);
    setUpcomingAppts(appts.map((a) => ({ ...a, catName: cats.find((c) => c.id === a.catId)?.name ?? '' })));

    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    const todayRecords = records.filter((r) => r.timestamp.startsWith(today));
    const yesterdayRecords = records.filter((r) => r.timestamp.startsWith(yesterday));

    setHasYesterday(yesterdayRecords.length > 0);

    const result: CatSummary[] = cats.map((cat) => {
      const enabledTypes = types.filter((t) => cat.enabledRecordTypeIds.includes(t.id) && (t.showOnHome ?? true));
      const stats: RecordTypeStat[] = enabledTypes.map((type) => ({
        type,
        todayCount: todayRecords.filter((r) => r.catId === cat.id && r.recordTypeId === type.id).length,
        yesterdayCount: yesterdayRecords.filter((r) => r.catId === cat.id && r.recordTypeId === type.id).length,
      }));
      return { cat, stats };
    });

    setSummaries(result);
  }

  const today = format(new Date(), 'M월 d일 (eee)', { locale: ko });

  useEffect(() => {
    navigation.setOptions({ title: today });
  }, [today]);

  if (summaries.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>고양이를 먼저 추가해주세요</Text>
        <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/cat/new')}>
          <Text style={styles.emptyBtnText}>고양이 추가</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 다가오는 일정 */}
      {upcomingAppts.length > 0 && (
        <View style={styles.apptSection}>
          <Text style={styles.sectionLabel}>다가오는 병원 일정</Text>
          {upcomingAppts.map((a) => {
            const diff = differenceInCalendarDays(new Date(a.scheduledDate), new Date());
            const ddayLabel = diff === 0 ? '오늘' : diff === 1 ? '내일' : `D-${diff}`;
            const ddayColor = diff <= 1 ? Colors.danger : diff <= 7 ? Colors.warning : Colors.primary;
            return (
              <TouchableOpacity
                key={a.id}
                style={styles.apptCard}
                onPress={() => router.push({ pathname: '/appointment/new', params: { id: a.id } })}
              >
                <View style={[styles.apptDday, { backgroundColor: ddayColor + '20' }]}>
                  <Text style={[styles.apptDdayText, { color: ddayColor }]}>{ddayLabel}</Text>
                </View>
                <View style={styles.apptInfo}>
                  <Text style={styles.apptTitle}>{a.title}</Text>
                  <Text style={styles.apptMeta}>{a.catName} · {format(new Date(a.scheduledDate), 'M월 d일')}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {summaries.map(({ cat, stats }) => (
        <View key={cat.id} style={styles.catCard}>
          {/* 프로필 */}
          <TouchableOpacity style={styles.catProfile} onPress={() => router.push(`/cat/${cat.id}`)}>
            {cat.photoUri ? (
              <Image source={{ uri: cat.photoUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder} />
            )}
            <View style={styles.catInfo}>
              <Text style={styles.catName}>{cat.name}</Text>
              {(cat.breed || cat.estimatedAge) && (
                <Text style={styles.catMeta}>
                  {[cat.breed, cat.estimatedAge].filter(Boolean).join(' · ')}
                </Text>
              )}
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          {/* 오늘의 활동 */}
          {stats.length > 0 && (
            <View style={styles.activitySection}>
              <Text style={styles.sectionLabel}>오늘의 활동</Text>
              <View style={styles.statGrid}>
                {stats.map(({ type, todayCount, yesterdayCount }) => {
                  const active = todayCount > 0;
                  return (
                    <View
                      key={type.id}
                      style={[styles.statTile, active && styles.statTileActive, { borderLeftColor: type.color }]}
                    >
                      <Text style={[styles.statTileCount, active && styles.statTileCountActive]}>
                        {todayCount}회
                      </Text>
                      <Text style={styles.statTileName}>{type.name}</Text>
                      {hasYesterday && (
                        <Text style={styles.statTileYesterday}>어제 {yesterdayCount}회</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* 액션 버튼 */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionPrimary}
              onPress={() => router.push({ pathname: '/record/new', params: { catId: cat.id } })}
            >
              <Text style={styles.actionPrimaryText}>+ 기록 추가</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionSecondary}
              onPress={() => router.push({ pathname: '/appointment/new', params: { catId: cat.id } })}
            >
              <Text style={styles.actionSecondaryText}>일정 추가</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 14, paddingBottom: 40 },

  sectionLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 6 },

  // 일정
  apptSection: { gap: 6 },
  apptCard: {
    backgroundColor: Colors.surface, borderRadius: 12, padding: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  apptDday: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, minWidth: 40, alignItems: 'center' },
  apptDdayText: { fontSize: 12, fontWeight: '700' },
  apptInfo: { flex: 1 },
  apptTitle: { fontSize: 14, fontWeight: '600', color: Colors.text },
  apptMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  // 빈 화면
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  emptyBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  emptyBtnText: { color: Colors.white, fontWeight: '600', fontSize: 15 },

  // 고양이 카드
  catCard: {
    backgroundColor: Colors.surface, borderRadius: 18, padding: 16, gap: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },

  // 프로필
  catProfile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarPlaceholder: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
catInfo: { flex: 1, gap: 2 },
  catName: { fontSize: 17, fontWeight: '700', color: Colors.text },
  catMeta: { fontSize: 13, color: Colors.textSecondary },
  arrow: { fontSize: 20, color: Colors.textSecondary },

  // 활동 그리드
  activitySection: { gap: 0 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statTile: {
    flex: 1, minWidth: '44%',
    backgroundColor: Colors.background,
    borderRadius: 12, padding: 12,
    borderLeftWidth: 3, borderLeftColor: Colors.border,
    gap: 2,
  },
  statTileActive: { backgroundColor: Colors.surface },
statTileCount: { fontSize: 20, fontWeight: '700', color: Colors.textSecondary },
  statTileCountActive: { color: Colors.text },
  statTileName: { fontSize: 12, color: Colors.textSecondary },
  statTileYesterday: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },

  // 액션
  actionRow: { flexDirection: 'row', gap: 8 },
  actionPrimary: {
    flex: 2, backgroundColor: Colors.primaryLight,
    borderRadius: 12, paddingVertical: 12, alignItems: 'center',
  },
  actionPrimaryText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  actionSecondary: {
    flex: 1, backgroundColor: Colors.background,
    borderRadius: 12, paddingVertical: 12, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  actionSecondaryText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
});
