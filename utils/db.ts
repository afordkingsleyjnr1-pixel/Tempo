
import { Member, AuthUser } from '../types';

const DB_NAME = 'TempleDB';
const DB_VERSION = 5; 
const STORE_MEMBERS = 'members';
const STORE_USERS = 'users';

export class TempleDB {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains(STORE_MEMBERS)) {
          const store = db.createObjectStore(STORE_MEMBERS, { keyPath: 'id' });
          store.createIndex('faceCredentialId', 'faceCredentialId', { unique: true });
          store.createIndex('churchId', 'churchId', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORE_USERS)) {
          const userStore = db.createObjectStore(STORE_USERS, { keyPath: 'id' });
          userStore.createIndex('email', 'email', { unique: true });
          userStore.createIndex('phone', 'phone', { unique: true });
          userStore.createIndex('churchId', 'churchId', { unique: true });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onerror = () => reject(request.error);
    });
  }

  async getAllMembers(churchId?: string): Promise<Member[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_MEMBERS, 'readonly');
      const store = transaction.objectStore(STORE_MEMBERS);
      
      let request;
      if (churchId) {
        request = store.index('churchId').getAll(churchId);
      } else {
        request = store.getAll();
      }

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async saveMember(member: Member): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_MEMBERS, 'readwrite');
      const store = transaction.objectStore(STORE_MEMBERS);
      const request = store.put(member);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async updateMember(member: Member): Promise<void> {
    return this.saveMember(member);
  }

  async updateAttendance(memberId: string, attendance: any[]): Promise<void> {
    if (!this.db) await this.init();
    const transaction = this.db!.transaction(STORE_MEMBERS, 'readwrite');
    const store = transaction.objectStore(STORE_MEMBERS);
    const getRequest = store.get(memberId);
    
    getRequest.onsuccess = () => {
      const member = getRequest.result;
      if (member) {
        member.attendance = attendance;
        store.put(member);
      }
    };
  }

  async registerUser(user: AuthUser): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_USERS, 'readwrite');
      const store = transaction.objectStore(STORE_USERS);
      const request = store.add(user);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async updateUser(user: AuthUser): Promise<void> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_USERS, 'readwrite');
      const store = transaction.objectStore(STORE_USERS);
      const request = store.put(user);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getUserByEmailOrPhone(identifier: string): Promise<AuthUser | null> {
    if (!this.db) await this.init();
    return new Promise((resolve) => {
      const transaction = this.db!.transaction(STORE_USERS, 'readonly');
      const store = transaction.objectStore(STORE_USERS);
      
      const emailRequest = store.index('email').get(identifier);
      emailRequest.onsuccess = () => {
        if (emailRequest.result) return resolve(emailRequest.result);
        
        const phoneRequest = store.index('phone').get(identifier);
        phoneRequest.onsuccess = () => resolve(phoneRequest.result || null);
      };
    });
  }

  async getChurchById(churchId: string): Promise<AuthUser | null> {
    if (!this.db) await this.init();
    return new Promise((resolve) => {
      const transaction = this.db!.transaction(STORE_USERS, 'readonly');
      const store = transaction.objectStore(STORE_USERS);
      const request = store.index('churchId').get(churchId);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  /**
   * Platform Export Logic
   * Creates a full snapshot for manual upload to Google Drive
   */
  async exportFullDatabase(): Promise<string> {
    if (!this.db) await this.init();
    const members = await this.getAllMembers();
    
    // Export users
    const users: AuthUser[] = await new Promise((resolve) => {
      const tx = this.db!.transaction(STORE_USERS, 'readonly');
      const store = tx.objectStore(STORE_USERS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
    });

    const snapshot = {
      version: DB_VERSION,
      timestamp: new Date().toISOString(),
      members,
      users
    };

    return JSON.stringify(snapshot, null, 2);
  }

  async importDatabase(json: string): Promise<void> {
    const data = JSON.parse(json);
    if (!this.db) await this.init();

    const tx = this.db!.transaction([STORE_MEMBERS, STORE_USERS], 'readwrite');
    const memberStore = tx.objectStore(STORE_MEMBERS);
    const userStore = tx.objectStore(STORE_USERS);

    if (data.members) {
      for (const member of data.members) {
        memberStore.put(member);
      }
    }

    if (data.users) {
      for (const user of data.users) {
        userStore.put(user);
      }
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const db = new TempleDB();
