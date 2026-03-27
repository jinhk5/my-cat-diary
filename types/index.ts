export interface Cat {
  id: string;
  name: string;
  breed?: string;
  birthday?: string;
  estimatedAge?: string;
  gender?: 'male' | 'female';
  neutered?: boolean;
  photoUri?: string;
  enabledRecordTypeIds: string[];
  createdAt: string;
}

export type FieldType = 'text' | 'number' | 'select' | 'boolean';

export interface RecordField {
  id: string;
  name: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
}

export interface RecordType {
  id: string;
  name: string;
  icon: string;
  color: string;
  fields: RecordField[];
  isDefault: boolean;
  showInStats: boolean;
  showOnHome: boolean;
  showTime: boolean;
  createdAt: string;
}

export interface Appointment {
  id: string;
  catId: string;
  title: string;
  scheduledDate: string;
  memo?: string;
  isCompleted: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface CatRecord {
  id: string;
  catId: string;
  recordTypeId: string;
  timestamp: string;
  timeLabel?: string;
  data: { [fieldId: string]: any };
  memo?: string;
  createdAt: string;
}
