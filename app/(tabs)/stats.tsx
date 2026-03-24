import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { format, subDays } from 'date-fns';
import { BarChart } from 'react-native-gifted-charts';
import { Colors } from '../../constants/colors';
import { Cat, CatRecord, RecordType } from '../../types';
import { getCats, getRecords, getRecordTypes } from '../../storage';

const PERIODS = [
  { label: '7일', days: 7 },
  { label: '14일', days: 14 },
  { label: '30일', days: 30 },
];

export default function StatsScreen() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [records, setRecords] = useState<CatRecord[]>([]);
  const [recordTypes, setRecordTypes] = useState<RecordType[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [selectedTypeIds, setSelectedTypeIds] = useState<string[]>([]);
  const [period, setPeriod] = useState(7);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getCats(), getRecords(), getRecordTypes()]).then(([c, r, t]) => {
        setCats(c);
        setRecords(r);
        setRecordTypes(t);
        if (c.length > 0 && !selectedCatId) {
          setSelectedCatId(c[0].id);
          const enabled = t.filter((type) => c[0].enabledRecordTypeIds.includes(type.id));
          setSelectedTypeIds(enabled.map((type) => type.id));
        }
      });
    }, [])
  );

  const selectedCat = cats.find((c) => c.id === selectedCatId);
  const catRecords = records.filter((r) => r.catId === selectedCatId);
  const enabledTypes = recordTypes.filter((t) =>
    selectedCat ? selectedCat.enabledRecordTypeIds.includes(t.id) && (t.showInStats ?? true) : false
  );

  function toggleType(id: string) {
    setSelectedTypeIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  function selectCat(catId: string) {
    setSelectedCatId(catId);
    const cat = cats.find((c) => c.id === catId);
    if (cat) {
      const enabled = recordTypes.filter((t) => cat.enabledRecordTypeIds.includes(t.id));
      setSelectedTypeIds(enabled.map((t) => t.id));
    }
  }

  function getBarData(recordTypeId: string) {
    return Array.from({ length: period }, (_, i) => {
      const date = format(subDays(new Date(), period - 1 - i), 'yyyy-MM-dd');
      const count = catRecords.filter(
        (r) => r.recordTypeId === recordTypeId && r.timestamp.startsWith(date)
      ).length;
      return {
        value: count,
        label: format(subDays(new Date(), period - 1 - i), period <= 7 ? 'M/d' : 'd'),
        frontColor: Colors.primary,
      };
    });
  }

  function getFieldStats(typeId: string) {
    const typeRecords = catRecords.filter(
      (r) => r.recordTypeId === typeId && r.timestamp >= format(subDays(new Date(), period - 1), 'yyyy-MM-dd')
    );
    const type = recordTypes.find((t) => t.id === typeId);
    if (!type) return [];

    return type.fields
      .filter((f) => f.type === 'select' && f.options && f.options.length > 0)
      .map((field) => {
        const counts: { option: string; count: number }[] = (field.options ?? []).map((opt) => ({
          option: opt,
          count: typeRecords.filter((r) => r.data[field.id] === opt).length,
        }));
        const total = counts.reduce((s, c) => s + c.count, 0);
        return { field, counts, total };
      })
      .filter((s) => s.total > 0);
  }

  const visibleTypes = enabledTypes.filter((t) => selectedTypeIds.includes(t.id));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Cat Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
        {cats.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.chip, selectedCatId === cat.id && styles.chipActive]}
            onPress={() => selectCat(cat.id)}
          >
            <Text style={[styles.chipText, selectedCatId === cat.id && styles.chipTextActive]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Period Selector */}
      <View style={styles.periodSelector}>
        {PERIODS.map((p) => (
          <TouchableOpacity
            key={p.days}
            style={[styles.periodBtn, period === p.days && styles.periodBtnActive]}
            onPress={() => setPeriod(p.days)}
          >
            <Text style={[styles.periodText, period === p.days && styles.periodTextActive]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Type Selector */}
      {enabledTypes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>항목 선택</Text>
          <View style={styles.typeToggleRow}>
            {enabledTypes.map((type) => {
              const active = selectedTypeIds.includes(type.id);
              return (
                <TouchableOpacity
                  key={type.id}
                  style={[styles.typeToggle, active && { backgroundColor: type.color + '25', borderColor: type.color }]}
                  onPress={() => toggleType(type.id)}
                >
                  <View style={[styles.typeDot, { backgroundColor: type.color }]} />
                  <Text style={[styles.typeToggleText, active && { color: type.color, fontWeight: '600' }]}>
                    {type.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {cats.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>고양이를 먼저 추가해주세요</Text>
        </View>
      )}

      {/* Charts */}
      {visibleTypes.map((type) => {
        const barData = getBarData(type.id);
        const total = barData.reduce((s, d) => s + d.value, 0);
        const fieldStats = getFieldStats(type.id);
        const maxVal = Math.max(...barData.map((d) => d.value), 1);

        return (
          <View key={type.id} style={styles.chartCard}>
            {/* Header */}
            <View style={styles.chartHeader}>
              <View style={[styles.typeDot, { backgroundColor: type.color, width: 10, height: 10, borderRadius: 5 }]} />
              <Text style={styles.chartTitle}>{type.name}</Text>
              <Text style={styles.chartTotal}>{period}일간 총 {total}회</Text>
            </View>

            {/* Bar Chart */}
            <BarChart
              data={barData}
              barWidth={Math.max(14, 220 / period)}
              barBorderRadius={4}
              hideRules
              xAxisLabelTextStyle={{ color: Colors.textSecondary, fontSize: 9 }}
              yAxisTextStyle={{ color: Colors.textSecondary, fontSize: 10 }}
              noOfSections={Math.min(maxVal, 5)}
              maxValue={maxVal + 1}
              isAnimated
              width={280}
              frontColor={type.color}
            />

            {/* Field Stats */}
            {fieldStats.map(({ field, counts, total: fieldTotal }) => (
              <View key={field.id} style={styles.fieldStat}>
                <Text style={styles.fieldStatLabel}>{field.name}</Text>
                {counts.map(({ option, count }) => {
                  const pct = fieldTotal > 0 ? count / fieldTotal : 0;
                  return (
                    <View key={option} style={styles.statRow}>
                      <Text style={styles.statOption}>{option}</Text>
                      <View style={styles.statBarBg}>
                        <View style={[styles.statBarFill, { width: `${pct * 100}%`, backgroundColor: type.color }]} />
                      </View>
                      <Text style={styles.statCount}>{count}회</Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  rowScroll: { flexGrow: 0 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.surface, marginRight: 8,
    borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 14, color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  periodSelector: { flexDirection: 'row', gap: 8 },
  periodBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 10,
    backgroundColor: Colors.surface, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  periodBtnActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  periodText: { fontSize: 14, color: Colors.text },
  periodTextActive: { color: Colors.primary, fontWeight: '600' },
  section: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14, gap: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  typeToggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeToggle: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
  },
  typeDot: { width: 8, height: 8, borderRadius: 4 },
  typeToggleText: { fontSize: 13, color: Colors.textSecondary },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 16, color: Colors.textSecondary },
  chartCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
    overflow: 'hidden',
  },
  chartHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chartTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, flex: 1 },
  chartTotal: { fontSize: 12, color: Colors.textSecondary },
  fieldStat: { gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: Colors.border },
  fieldStatLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statOption: { fontSize: 13, color: Colors.text, width: 56 },
  statBarBg: { flex: 1, height: 8, backgroundColor: Colors.background, borderRadius: 4, overflow: 'hidden' },
  statBarFill: { height: 8, borderRadius: 4 },
  statCount: { fontSize: 12, color: Colors.textSecondary, width: 28, textAlign: 'right' },
});
