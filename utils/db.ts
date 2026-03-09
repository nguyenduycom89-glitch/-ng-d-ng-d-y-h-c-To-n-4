import { ProblemItem, Student, StudentData } from '../App';

const DB_NAME = 'MathAppDB';
const DB_VERSION = 2; // Incremented version to trigger onupgradeneeded
const SAVED_PROBLEMS_STORE = 'savedProblems';
const ASSIGNED_PROBLEMS_STORE = 'assignedProblems';
const STUDENTS_STORE = 'students';
const STUDENT_ASSIGNMENTS_STORE = 'studentAssignments';

let db: IDBDatabase;

export interface StudentAssignment {
  problemId: string;
  studentNames: string[];
}


export const initDB = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(true);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Database error:', request.error);
      reject(false);
    };

    request.onsuccess = (event) => {
      db = request.result;
      resolve(true);
    };

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      if (!dbInstance.objectStoreNames.contains(SAVED_PROBLEMS_STORE)) {
        dbInstance.createObjectStore(SAVED_PROBLEMS_STORE, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(ASSIGNED_PROBLEMS_STORE)) {
        dbInstance.createObjectStore(ASSIGNED_PROBLEMS_STORE, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(STUDENTS_STORE)) {
        // Here, the key is the student's name, not part of the object.
        dbInstance.createObjectStore(STUDENTS_STORE);
      }
       if (!dbInstance.objectStoreNames.contains(STUDENT_ASSIGNMENTS_STORE)) {
        dbInstance.createObjectStore(STUDENT_ASSIGNMENTS_STORE, { keyPath: 'problemId' });
      }
    };
  });
};

export const saveData = <T>(storeName: string, data: T, key?: IDBValidKey): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!db) {
      return reject('DB is not initialized');
    }
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = key ? store.put(data, key) : store.put(data);

    request.onsuccess = () => resolve();
    request.onerror = () => {
        console.error('Error saving data:', request.error);
        reject(request.error);
    };
  });
};

export const getAllData = <T>(storeName: string): Promise<T[]> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB is not initialized');
        }
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
            console.error('Error getting all data:', request.error);
            reject(request.error);
        };
    });
};

export const deleteData = (storeName: string, key: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB is not initialized');
        }
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.delete(key);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Error deleting data:', request.error);
            reject(request.error);
        };
    });
};

export const clearStore = (storeName: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!db) {
      return reject('DB is not initialized');
    }
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => {
      console.error(`Error clearing store ${storeName}:`, request.error);
      reject(request.error);
    };
  });
};

export const getAllStudents = (): Promise<StudentData> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB is not initialized');
        }
        const transaction = db.transaction(STUDENTS_STORE, 'readonly');
        const store = transaction.objectStore(STUDENTS_STORE);
        const students: StudentData = {};

        const cursorRequest = store.openCursor();

        cursorRequest.onsuccess = (event) => {
            const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
            if (cursor) {
                students[cursor.key as string] = cursor.value;
                cursor.continue();
            } else {
                resolve(students);
            }
        };

        cursorRequest.onerror = () => {
            console.error('Error getting all students:', cursorRequest.error);
            reject(cursorRequest.error);
        };
    });
};