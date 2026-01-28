
export enum MaritalStatus {
  SINGLE = 'Single',
  MARRIED = 'Married',
  DIVORCED = 'Divorced',
  WIDOWED = 'Widowed'
}

export enum EmploymentStatus {
  EMPLOYED = 'Employed',
  UNEMPLOYED = 'Unemployed',
  STUDENT = 'Student',
  RETIRED = 'Retired'
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female'
}

export interface AttendanceRecord {
  date: string; // ISO format
  present: boolean;
  sundayDate: string;
}

export interface Member {
  id: string;
  churchId: string; // To support multi-church data segregation
  fullName: string;
  contact: string;
  gender: Gender;
  region: string;
  location: string;
  role: string; 
  classification: string;
  dob: string;
  maritalStatus: MaritalStatus;
  employmentStatus: EmploymentStatus;
  faceCredentialId: string;
  facePhoto?: string;
  visualSignature?: string;
  attendance: AttendanceRecord[];
  createdAt: string;
}

export interface AuthUser {
  id: string;
  churchId: string; // Unique 6-character public ID for the church
  fullName: string;
  email: string;
  phone: string;
  churchName: string;
  password?: string;
  avatar?: string;
  linkedChurches: string[]; // List of churchIds this user can access as Super Admin
}

export type FilterConfig = {
  regions: string[];
  roles: string[];
  maritalStatuses: string[];
  employmentStatuses: string[];
  categories: string[]; 
  searchTerm: string;
  attendanceView: 'all' | 'present_today';
};
