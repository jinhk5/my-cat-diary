import AsyncStorage from '@react-native-async-storage/async-storage';
import { Cat, RecordType, CatRecord, RecordField, Appointment } from '../types';
import { format } from 'date-fns';

const KEYS = {
  CATS: 'cats',
  RECORD_TYPES: 'record_types',
  RECORDS: 'records',
  APPOINTMENTS: 'appointments',
};

function uuid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ─── Cats ───────────────────────────────────────────────────────────────────

export async function getCats(): Promise<Cat[]> {
  const json = await AsyncStorage.getItem(KEYS.CATS);
  return json ? JSON.parse(json) : [];
}

export async function saveCat(cat: Omit<Cat, 'id' | 'createdAt'>): Promise<Cat> {
  const cats = await getCats();
  const newCat: Cat = { ...cat, id: uuid(), createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(KEYS.CATS, JSON.stringify([...cats, newCat]));
  return newCat;
}

export async function updateCat(id: string, updates: Partial<Cat>): Promise<void> {
  const cats = await getCats();
  const updated = cats.map((c) => (c.id === id ? { ...c, ...updates } : c));
  await AsyncStorage.setItem(KEYS.CATS, JSON.stringify(updated));
}

export async function deleteCat(id: string): Promise<void> {
  const cats = await getCats();
  await AsyncStorage.setItem(KEYS.CATS, JSON.stringify(cats.filter((c) => c.id !== id)));
  const records = await getRecords();
  await AsyncStorage.setItem(KEYS.RECORDS, JSON.stringify(records.filter((r) => r.catId !== id)));
  const appointments = await getAppointments();
  await AsyncStorage.setItem(KEYS.APPOINTMENTS, JSON.stringify(appointments.filter((a) => a.catId !== id)));
}

// ─── Record Types ────────────────────────────────────────────────────────────

const DEFAULT_RECORD_TYPES: RecordType[] = [
  {
    id: 'default-poop',
    name: '대변',
    icon: '💩',
    color: '#A0522D',
    isDefault: true,
    showInStats: true,
    showOnHome: true,
    createdAt: new Date().toISOString(),
    fields: [
      { id: 'state', name: '상태', type: 'select', options: ['정상', '묽음', '딱딱함', '혈변'], required: true },
      { id: 'amount', name: '양', type: 'select', options: ['적음', '보통', '많음'] },
    ],
  },
  {
    id: 'default-pee',
    name: '소변',
    icon: '💧',
    color: '#FFD700',
    isDefault: true,
    showInStats: true,
    showOnHome: true,
    createdAt: new Date().toISOString(),
    fields: [
      { id: 'color', name: '색상', type: 'select', options: ['정상', '진한 노란색', '혈뇨'], required: true },
      { id: 'amount', name: '양', type: 'select', options: ['적음', '보통', '많음'] },
    ],
  },
  {
    id: 'default-medicine',
    name: '투약',
    icon: '💊',
    color: '#6CB4EE',
    isDefault: true,
    showInStats: true,
    showOnHome: true,
    createdAt: new Date().toISOString(),
    fields: [
      { id: 'name', name: '약 이름', type: 'text', required: true },
      { id: 'dose', name: '용량', type: 'text' },
    ],
  },
  {
    id: 'default-hospital',
    name: '병원 방문',
    icon: '🏥',
    color: '#FF8C69',
    isDefault: true,
    showInStats: true,
    showOnHome: true,
    createdAt: new Date().toISOString(),
    fields: [
      { id: 'reason', name: '방문 이유', type: 'text', required: true },
      { id: 'diagnosis', name: '진단', type: 'text' },
      { id: 'prescription', name: '처방', type: 'text' },
    ],
  },
];

export async function getRecordTypes(): Promise<RecordType[]> {
  const json = await AsyncStorage.getItem(KEYS.RECORD_TYPES);
  if (!json) {
    await AsyncStorage.setItem(KEYS.RECORD_TYPES, JSON.stringify(DEFAULT_RECORD_TYPES));
    return DEFAULT_RECORD_TYPES;
  }
  return JSON.parse(json);
}

export async function saveRecordType(
  rt: Omit<RecordType, 'id' | 'createdAt' | 'isDefault'>
): Promise<RecordType> {
  const types = await getRecordTypes();
  const newType: RecordType = { showInStats: true, showOnHome: true, ...rt, id: uuid(), isDefault: false, createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(KEYS.RECORD_TYPES, JSON.stringify([...types, newType]));

  // 모든 고양이에 새 항목 자동 추가
  const cats = await getCats();
  const updatedCats = cats.map((c) => ({
    ...c,
    enabledRecordTypeIds: [...c.enabledRecordTypeIds, newType.id],
  }));
  await AsyncStorage.setItem(KEYS.CATS, JSON.stringify(updatedCats));

  return newType;
}

export async function updateRecordType(id: string, updates: Partial<RecordType>): Promise<void> {
  const types = await getRecordTypes();
  const updated = types.map((t) => (t.id === id ? { ...t, ...updates } : t));
  await AsyncStorage.setItem(KEYS.RECORD_TYPES, JSON.stringify(updated));
}

export async function deleteRecordType(id: string): Promise<void> {
  const types = await getRecordTypes();
  await AsyncStorage.setItem(KEYS.RECORD_TYPES, JSON.stringify(types.filter((t) => t.id !== id)));
}

// ─── Records ─────────────────────────────────────────────────────────────────

export async function getRecords(): Promise<CatRecord[]> {
  const json = await AsyncStorage.getItem(KEYS.RECORDS);
  return json ? JSON.parse(json) : [];
}

export async function getRecordsByCat(catId: string): Promise<CatRecord[]> {
  const records = await getRecords();
  return records.filter((r) => r.catId === catId).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export async function getRecordsByDate(date: string): Promise<CatRecord[]> {
  const records = await getRecords();
  return records
    .filter((r) => r.timestamp.startsWith(date))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export async function saveRecord(record: Omit<CatRecord, 'id' | 'createdAt'>): Promise<CatRecord> {
  const records = await getRecords();
  const newRecord: CatRecord = { ...record, id: uuid(), createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(KEYS.RECORDS, JSON.stringify([...records, newRecord]));
  return newRecord;
}

export async function updateRecord(id: string, updates: Partial<CatRecord>): Promise<void> {
  const records = await getRecords();
  const updated = records.map((r) => (r.id === id ? { ...r, ...updates } : r));
  await AsyncStorage.setItem(KEYS.RECORDS, JSON.stringify(updated));
}

export async function deleteRecord(id: string): Promise<void> {
  const records = await getRecords();
  await AsyncStorage.setItem(KEYS.RECORDS, JSON.stringify(records.filter((r) => r.id !== id)));
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export async function getAppointments(): Promise<Appointment[]> {
  const json = await AsyncStorage.getItem(KEYS.APPOINTMENTS);
  return json ? JSON.parse(json) : [];
}

export async function getAppointmentsByCat(catId: string): Promise<Appointment[]> {
  const all = await getAppointments();
  return all
    .filter((a) => a.catId === catId)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}

export async function getUpcomingAppointments(days = 30): Promise<Appointment[]> {
  const all = await getAppointments();
  const today = format(new Date(), 'yyyy-MM-dd');
  const limit = format(new Date(Date.now() + days * 86400000), 'yyyy-MM-dd');
  return all
    .filter((a) => !a.isCompleted && a.scheduledDate >= today && a.scheduledDate <= limit)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}

export async function saveAppointment(a: Omit<Appointment, 'id' | 'createdAt'>): Promise<Appointment> {
  const all = await getAppointments();
  const newItem: Appointment = { ...a, id: uuid(), createdAt: new Date().toISOString() };
  await AsyncStorage.setItem(KEYS.APPOINTMENTS, JSON.stringify([...all, newItem]));
  return newItem;
}

export async function updateAppointment(id: string, updates: Partial<Appointment>): Promise<void> {
  const all = await getAppointments();
  await AsyncStorage.setItem(KEYS.APPOINTMENTS, JSON.stringify(all.map((a) => a.id === id ? { ...a, ...updates } : a)));
}

export async function deleteAppointment(id: string): Promise<void> {
  const all = await getAppointments();
  await AsyncStorage.setItem(KEYS.APPOINTMENTS, JSON.stringify(all.filter((a) => a.id !== id)));
}
