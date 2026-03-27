import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getCats, saveCat, updateCat, deleteCat,
  getRecordTypes, saveRecordType, updateRecordType, deleteRecordType,
  getRecords, saveRecord, updateRecord, deleteRecord,
  getRecordsByCat, getRecordsByDate,
  getAppointments, saveAppointment, updateAppointment, deleteAppointment,
  getAppointmentsByCat, getUpcomingAppointments,
} from '../storage';

beforeEach(async () => {
  await AsyncStorage.clear();
});

// ─── 고양이 ───────────────────────────────────────────────────────────────────

describe('고양이 (Cats)', () => {
  test('초기에는 빈 배열을 반환한다', async () => {
    const cats = await getCats();
    expect(cats).toEqual([]);
  });

  test('고양이를 저장하면 id와 createdAt이 자동 부여된다', async () => {
    const cat = await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    expect(cat.id).toBeTruthy();
    expect(cat.createdAt).toBeTruthy();
    expect(cat.name).toBe('나비');
  });

  test('고양이를 저장하면 getCats로 조회된다', async () => {
    await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    await saveCat({ name: '구름', enabledRecordTypeIds: [] });
    const cats = await getCats();
    expect(cats).toHaveLength(2);
    expect(cats.map((c) => c.name)).toEqual(['나비', '구름']);
  });

  test('고양이 정보를 수정할 수 있다', async () => {
    const cat = await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    await updateCat(cat.id, { name: '나비야', breed: '코숏' });
    const cats = await getCats();
    expect(cats[0].name).toBe('나비야');
    expect(cats[0].breed).toBe('코숏');
  });

  test('고양이를 삭제하면 목록에서 제거된다', async () => {
    const cat = await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    await deleteCat(cat.id);
    const cats = await getCats();
    expect(cats).toHaveLength(0);
  });

  test('고양이 삭제 시 해당 고양이의 기록도 함께 삭제된다', async () => {
    const cat = await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    await saveRecord({ catId: cat.id, recordTypeId: 'rt1', timestamp: '2026-03-24T10:00:00', data: {} });
    await deleteCat(cat.id);
    const records = await getRecords();
    expect(records).toHaveLength(0);
  });

  test('고양이 삭제 시 해당 고양이의 내원기록도 함께 삭제된다', async () => {
    const cat = await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    await saveAppointment({ catId: cat.id, title: '예방접종', scheduledDate: '2026-04-01', isCompleted: false });
    await deleteCat(cat.id);
    const appointments = await getAppointments();
    expect(appointments).toHaveLength(0);
  });
});

// ─── 기록 항목 ────────────────────────────────────────────────────────────────

describe('기록 항목 (RecordTypes)', () => {
  test('저장된 항목이 없으면 기본 3개 항목을 반환한다 (병원 방문 제외)', async () => {
    const types = await getRecordTypes();
    expect(types).toHaveLength(3);
    expect(types.map((t) => t.id)).toEqual([
      'default-poop', 'default-pee', 'default-medicine',
    ]);
  });

  test('기본 항목에 병원 방문(default-hospital)이 포함되지 않는다', async () => {
    const types = await getRecordTypes();
    expect(types.find((t) => t.id === 'default-hospital')).toBeUndefined();
  });

  test('기존에 저장된 default-hospital 항목은 자동으로 제거된다', async () => {
    const legacy = [
      { id: 'default-poop', name: '대변', icon: '💩', color: '#A0522D', isDefault: true, showInStats: true, showOnHome: true, createdAt: '', fields: [] },
      { id: 'default-hospital', name: '병원 방문', icon: '🏥', color: '#FF8C69', isDefault: true, showInStats: true, showOnHome: true, createdAt: '', fields: [] },
    ];
    await AsyncStorage.setItem('record_types', JSON.stringify(legacy));
    const types = await getRecordTypes();
    expect(types.find((t) => t.id === 'default-hospital')).toBeUndefined();
  });

  test('기본 항목은 showInStats, showOnHome, showTime이 모두 true다', async () => {
    const types = await getRecordTypes();
    types.forEach((t) => {
      expect(t.showInStats).toBe(true);
      expect(t.showOnHome).toBe(true);
      expect(t.showTime).toBe(true);
    });
  });

  test('새 항목을 저장하면 isDefault가 false다', async () => {
    const newType = await saveRecordType({
      name: '체중', icon: '⚖️', color: '#4CAF50',
      fields: [], showInStats: true, showOnHome: true, showTime: true,
    });
    expect(newType.isDefault).toBe(false);
    expect(newType.id).toBeTruthy();
  });

  test('새 항목 저장 시 showTime 기본값은 true다', async () => {
    const newType = await saveRecordType({
      name: '그루밍', icon: '🛁', color: '#9C88FF',
      fields: [], showInStats: true, showOnHome: true, showTime: true,
    });
    expect(newType.showTime).toBe(true);
  });

  test('새 항목 저장 시 모든 고양이의 enabledRecordTypeIds에 자동 추가된다', async () => {
    const cat = await saveCat({ name: '나비', enabledRecordTypeIds: [] });
    const newType = await saveRecordType({
      name: '체중', icon: '⚖️', color: '#4CAF50',
      fields: [], showInStats: true, showOnHome: true, showTime: true,
    });
    const cats = await getCats();
    expect(cats.find((c) => c.id === cat.id)!.enabledRecordTypeIds).toContain(newType.id);
  });

  test('항목을 수정할 수 있다', async () => {
    await getRecordTypes();
    await updateRecordType('default-poop', { showInStats: false });
    const types = await getRecordTypes();
    expect(types.find((t) => t.id === 'default-poop')!.showInStats).toBe(false);
  });

  test('항목 showOnHome을 false로 설정할 수 있다', async () => {
    await getRecordTypes();
    await updateRecordType('default-pee', { showOnHome: false });
    const types = await getRecordTypes();
    expect(types.find((t) => t.id === 'default-pee')!.showOnHome).toBe(false);
  });

  test('항목 showTime을 false로 설정할 수 있다', async () => {
    await getRecordTypes();
    await updateRecordType('default-medicine', { showTime: false });
    const types = await getRecordTypes();
    expect(types.find((t) => t.id === 'default-medicine')!.showTime).toBe(false);
  });

  test('항목을 삭제할 수 있다', async () => {
    const newType = await saveRecordType({
      name: '체중', icon: '⚖️', color: '#4CAF50',
      fields: [], showInStats: true, showOnHome: true, showTime: true,
    });
    await deleteRecordType(newType.id);
    const types = await getRecordTypes();
    expect(types.find((t) => t.id === newType.id)).toBeUndefined();
  });
});

// ─── 기록 ────────────────────────────────────────────────────────────────────

describe('기록 (Records)', () => {
  test('초기에는 빈 배열을 반환한다', async () => {
    const records = await getRecords();
    expect(records).toEqual([]);
  });

  test('기록을 저장하면 id와 createdAt이 자동 부여된다', async () => {
    const record = await saveRecord({
      catId: 'cat1', recordTypeId: 'rt1',
      timestamp: '2026-03-24T10:00:00', data: {},
    });
    expect(record.id).toBeTruthy();
    expect(record.createdAt).toBeTruthy();
  });

  test('timeLabel과 함께 기록을 저장할 수 있다', async () => {
    const record = await saveRecord({
      catId: 'cat1', recordTypeId: 'rt1',
      timestamp: '2026-03-24T10:00:00', timeLabel: '오전', data: {},
    });
    expect(record.timeLabel).toBe('오전');
  });

  test('고양이 ID로 기록을 필터링할 수 있다', async () => {
    await saveRecord({ catId: 'cat1', recordTypeId: 'rt1', timestamp: '2026-03-24T10:00:00', data: {} });
    await saveRecord({ catId: 'cat2', recordTypeId: 'rt1', timestamp: '2026-03-24T11:00:00', data: {} });
    await saveRecord({ catId: 'cat1', recordTypeId: 'rt2', timestamp: '2026-03-24T12:00:00', data: {} });
    const cat1Records = await getRecordsByCat('cat1');
    expect(cat1Records).toHaveLength(2);
    cat1Records.forEach((r) => expect(r.catId).toBe('cat1'));
  });

  test('getRecordsByCat는 최신순으로 정렬된다', async () => {
    await saveRecord({ catId: 'cat1', recordTypeId: 'rt1', timestamp: '2026-03-24T10:00:00', data: {} });
    await saveRecord({ catId: 'cat1', recordTypeId: 'rt1', timestamp: '2026-03-24T12:00:00', data: {} });
    const records = await getRecordsByCat('cat1');
    expect(records[0].timestamp > records[1].timestamp).toBe(true);
  });

  test('날짜로 기록을 필터링할 수 있다', async () => {
    await saveRecord({ catId: 'cat1', recordTypeId: 'rt1', timestamp: '2026-03-24T10:00:00', data: {} });
    await saveRecord({ catId: 'cat1', recordTypeId: 'rt1', timestamp: '2026-03-23T10:00:00', data: {} });
    const todayRecords = await getRecordsByDate('2026-03-24');
    expect(todayRecords).toHaveLength(1);
    expect(todayRecords[0].timestamp).toContain('2026-03-24');
  });

  test('기록을 수정할 수 있다', async () => {
    const record = await saveRecord({
      catId: 'cat1', recordTypeId: 'rt1',
      timestamp: '2026-03-24T10:00:00', data: {},
    });
    await updateRecord(record.id, { memo: '오늘 잘 먹었어요' });
    const records = await getRecords();
    expect(records.find((r) => r.id === record.id)!.memo).toBe('오늘 잘 먹었어요');
  });

  test('기록 수정 시 timeLabel을 변경할 수 있다', async () => {
    const record = await saveRecord({
      catId: 'cat1', recordTypeId: 'rt1',
      timestamp: '2026-03-24T10:00:00', timeLabel: '오전', data: {},
    });
    await updateRecord(record.id, { timeLabel: '오후' });
    const records = await getRecords();
    expect(records.find((r) => r.id === record.id)!.timeLabel).toBe('오후');
  });

  test('기록을 삭제할 수 있다', async () => {
    const record = await saveRecord({
      catId: 'cat1', recordTypeId: 'rt1',
      timestamp: '2026-03-24T10:00:00', data: {},
    });
    await deleteRecord(record.id);
    const records = await getRecords();
    expect(records.find((r) => r.id === record.id)).toBeUndefined();
  });
});

// ─── 내원기록 ─────────────────────────────────────────────────────────────────

describe('내원기록 (Appointments)', () => {
  test('초기에는 빈 배열을 반환한다', async () => {
    const appointments = await getAppointments();
    expect(appointments).toEqual([]);
  });

  test('내원기록을 저장하면 id와 createdAt이 자동 부여된다', async () => {
    const appt = await saveAppointment({
      catId: 'cat1', title: '예방접종',
      scheduledDate: '2026-04-01', isCompleted: false,
    });
    expect(appt.id).toBeTruthy();
    expect(appt.createdAt).toBeTruthy();
  });

  test('과거 날짜로도 내원기록을 저장할 수 있다', async () => {
    const appt = await saveAppointment({
      catId: 'cat1', title: '스케일링',
      scheduledDate: '2025-01-15', isCompleted: false,
    });
    const all = await getAppointments();
    expect(all.find((a) => a.id === appt.id)).toBeTruthy();
    expect(all.find((a) => a.id === appt.id)!.scheduledDate).toBe('2025-01-15');
  });

  test('과거/미래 날짜 내원기록이 모두 조회된다', async () => {
    await saveAppointment({ catId: 'cat1', title: '작년 검진', scheduledDate: '2025-03-01', isCompleted: false });
    await saveAppointment({ catId: 'cat1', title: '예방접종', scheduledDate: '2026-06-01', isCompleted: false });
    const all = await getAppointmentsByCat('cat1');
    expect(all).toHaveLength(2);
  });

  test('고양이 ID로 내원기록을 필터링할 수 있다', async () => {
    await saveAppointment({ catId: 'cat1', title: '예방접종', scheduledDate: '2026-04-01', isCompleted: false });
    await saveAppointment({ catId: 'cat2', title: '건강검진', scheduledDate: '2026-04-05', isCompleted: false });
    await saveAppointment({ catId: 'cat1', title: '스케일링', scheduledDate: '2026-04-10', isCompleted: false });
    const cat1Appts = await getAppointmentsByCat('cat1');
    expect(cat1Appts).toHaveLength(2);
    cat1Appts.forEach((a) => expect(a.catId).toBe('cat1'));
  });

  test('getAppointmentsByCat는 날짜 오름차순으로 정렬된다', async () => {
    await saveAppointment({ catId: 'cat1', title: '스케일링', scheduledDate: '2026-04-10', isCompleted: false });
    await saveAppointment({ catId: 'cat1', title: '예방접종', scheduledDate: '2026-04-01', isCompleted: false });
    const appts = await getAppointmentsByCat('cat1');
    expect(appts[0].scheduledDate < appts[1].scheduledDate).toBe(true);
  });

  test('내원기록을 수정할 수 있다', async () => {
    const appt = await saveAppointment({
      catId: 'cat1', title: '예방접종',
      scheduledDate: '2026-04-01', isCompleted: false,
    });
    await updateAppointment(appt.id, { title: '연간 예방접종', memo: '3종 접종' });
    const appointments = await getAppointments();
    const updated = appointments.find((a) => a.id === appt.id)!;
    expect(updated.title).toBe('연간 예방접종');
    expect(updated.memo).toBe('3종 접종');
  });

  test('내원기록을 삭제할 수 있다', async () => {
    const appt = await saveAppointment({
      catId: 'cat1', title: '예방접종',
      scheduledDate: '2026-04-01', isCompleted: false,
    });
    await deleteAppointment(appt.id);
    const appointments = await getAppointments();
    expect(appointments.find((a) => a.id === appt.id)).toBeUndefined();
  });

  // ─── 홈 화면 다가오는 내원 위젯용 ────────────────────────────────────────

  test('getUpcomingAppointments: 완료된 내원은 포함되지 않는다', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);

    await saveAppointment({ catId: 'cat1', title: '예방접종', scheduledDate: tomorrowStr, isCompleted: true });
    const upcoming = await getUpcomingAppointments(7);
    expect(upcoming).toHaveLength(0);
  });

  test('getUpcomingAppointments: 과거 날짜 내원은 포함되지 않는다', async () => {
    await saveAppointment({ catId: 'cat1', title: '작년 검진', scheduledDate: '2025-01-01', isCompleted: false });
    const upcoming = await getUpcomingAppointments(30);
    expect(upcoming).toHaveLength(0);
  });

  test('getUpcomingAppointments: 기간 내 미완료 미래 내원만 반환된다', async () => {
    const in3days = new Date();
    in3days.setDate(in3days.getDate() + 3);
    const in3daysStr = in3days.toISOString().slice(0, 10);

    const in60days = new Date();
    in60days.setDate(in60days.getDate() + 60);
    const in60daysStr = in60days.toISOString().slice(0, 10);

    await saveAppointment({ catId: 'cat1', title: '예방접종', scheduledDate: in3daysStr, isCompleted: false });
    await saveAppointment({ catId: 'cat1', title: '정기검진', scheduledDate: in60daysStr, isCompleted: false });

    const upcoming = await getUpcomingAppointments(30);
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].title).toBe('예방접종');
  });
});
