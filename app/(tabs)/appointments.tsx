import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { differenceInCalendarDays, format } from 'date-fns';
import { Colors } from '../../constants/colors';
import { Cat, Appointment } from '../../types';
import { getCats, getAppointmentsByCat, getAppointments } from '../../storage';

function dday(dateStr: string) {
  const diff = differenceInCalendarDays(new Date(dateStr), new Date());
  if (diff === 0) return { label: '오늘', color: Colors.danger };
  if (diff === 1) return { label: '내일', color: Colors.danger };
  if (diff < 0) return { label: `${Math.abs(diff)}일 전`, color: Colors.textSecondary };
  return { label: `D-${diff}`, color: diff <= 7 ? Colors.warning : Colors.primary };
}

export default function AppointmentsScreen() {
  const router = useRouter();
  const [cats, setCats] = useState<Cat[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [upcoming, setUpcoming] = useState<(Appointment & { catName: string })[]>([]);
  const [past, setPast] = useState<(Appointment & { catName: string })[]>([]);

  useFocusEffect(
    useCallback(() => { load(); }, [selectedCatId])
  );

  async function load() {
    const cats = await getCats();
    setCats(cats);
    const all = selectedCatId
      ? await getAppointmentsByCat(selectedCatId)
      : await getAppointments().then((a) => a.sort((x, y) => x.scheduledDate.localeCompare(y.scheduledDate)));

    const today = format(new Date(), 'yyyy-MM-dd');
    const enriched = all.map((a) => ({
      ...a,
      catName: cats.find((c) => c.id === a.catId)?.name ?? '',
    }));

    setUpcoming(enriched.filter((a) => a.scheduledDate >= today));
    setPast(enriched.filter((a) => a.scheduledDate < today).reverse());
  }

  const sections = [
    ...(upcoming.length > 0 ? [{ title: '예정된 내원', data: upcoming }] : []),
    ...(past.length > 0 ? [{ title: '지난 내원기록', data: past }] : []),
  ];

  return (
    <View style={styles.container}>
      {/* 고양이 필터 - 2마리 이상일 때만 표시 */}
      {cats.length > 1 && (
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterChip, !selectedCatId && styles.filterChipActive]}
            onPress={() => setSelectedCatId(null)}
          >
            <Text style={[styles.filterText, !selectedCatId && styles.filterTextActive]}>전체</Text>
          </TouchableOpacity>
          {cats.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.filterChip, selectedCatId === cat.id && styles.filterChipActive]}
              onPress={() => setSelectedCatId(cat.id)}
            >
              <Text style={[styles.filterText, selectedCatId === cat.id && styles.filterTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>내원기록이 없어요</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderItem={({ item, section }) => {
          const isPast = section.title === '지난 내원기록';
          const dd = dday(item.scheduledDate);
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push({ pathname: '/appointment/new', params: { id: item.id } })}
            >
              <View style={[styles.ddayBadge, { backgroundColor: isPast ? Colors.border : dd.color + '20' }]}>
                <Text style={[styles.ddayText, { color: isPast ? Colors.textSecondary : dd.color }]}>
                  {dd.label}
                </Text>
              </View>
              <View style={styles.cardInfo}>
                <Text style={[styles.cardTitle, isPast && styles.pastText]}>{item.title}</Text>
                <Text style={styles.cardMeta}>
                  {item.catName} · {format(new Date(item.scheduledDate), 'yyyy년 M월 d일')}
                </Text>
                {item.memo ? <Text style={styles.cardMemo} numberOfLines={1}>{item.memo}</Text> : null}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push({ pathname: '/appointment/new', params: { catId: selectedCatId ?? '' } })}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  filterRow: {
    flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 8,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16,
    backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, color: Colors.text },
  filterTextActive: { color: Colors.white, fontWeight: '600' },
  list: { padding: 16, gap: 10, paddingBottom: 80 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  sectionHeader: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginTop: 8, marginBottom: 4 },
  card: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  ddayBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, minWidth: 52, alignItems: 'center' },
  ddayText: { fontSize: 12, fontWeight: '700' },
  cardInfo: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: Colors.text },
  pastText: { color: Colors.textSecondary },
  cardMeta: { fontSize: 12, color: Colors.textSecondary },
  cardMemo: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  fabText: { fontSize: 28, color: Colors.white, lineHeight: 32 },
});
