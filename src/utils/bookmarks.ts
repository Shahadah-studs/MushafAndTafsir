import type { SurahBundle } from "../api/alquran";

const DB_NAME = "buildgood.mushaf.db";
const DB_VERSION = 2;

export interface LocalProfile {
  id: string;
  name: string;
  goal: string;
  createdAt: number;
}

export interface SavedStudyCard {
  id: string;
  userId: string;
  ref: string;
  surahName: string;
  arabicText: string;
  note: string;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("profiles")) {
        db.createObjectStore("profiles", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("session")) {
        db.createObjectStore("session", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("userCards")) {
        db.createObjectStore("userCards", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("surahCache")) {
        db.createObjectStore("surahCache", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("userProgress")) {
        db.createObjectStore("userProgress", { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllProfiles(): Promise<LocalProfile[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("profiles", "readonly");
    const req = tx.objectStore("profiles").getAll();
    req.onsuccess = () => {
      const list = (req.result as LocalProfile[]) || [];
      resolve(list.sort((a, b) => b.createdAt - a.createdAt));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveProfile(profile: LocalProfile): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("profiles", "readwrite");
    tx.objectStore("profiles").put(profile);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getActiveProfileId(): Promise<string | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("session", "readonly");
    const req = tx.objectStore("session").get("current");
    req.onsuccess = () => resolve(req.result?.userId ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function setActiveProfileId(userId: string | null): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("session", "readwrite");
    const store = tx.objectStore("session");
    if (userId) {
      store.put({ key: "current", userId });
    } else {
      store.delete("current");
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getUserStudyCards(userId: string): Promise<SavedStudyCard[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("userCards", "readonly");
    const req = tx.objectStore("userCards").getAll();
    req.onsuccess = () => {
      const all = (req.result as SavedStudyCard[]) || [];
      resolve(
        all
          .filter((item) => item.userId === userId)
          .sort((a, b) => b.updatedAt - a.updatedAt),
      );
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveUserStudyCard(card: SavedStudyCard): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("userCards", "readwrite");
    tx.objectStore("userCards").put(card);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteUserStudyCard(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("userCards", "readwrite");
    tx.objectStore("userCards").delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCachedSurah(key: string): Promise<SurahBundle | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("surahCache", "readonly");
    const req = tx.objectStore("surahCache").get(key);
    req.onsuccess = () => resolve(req.result?.bundle ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function putCachedSurah(key: string, bundle: SurahBundle): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("surahCache", "readwrite");
    tx.objectStore("surahCache").put({ key, bundle, savedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function markUserAyahRead(userId: string, ref: string): Promise<number> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("userProgress", "readwrite");
    const store = tx.objectStore("userProgress");
    store.put({ id: `${userId}:${ref}`, userId, ref, readAt: Date.now() });
    const allReq = store.getAll();
    allReq.onsuccess = () => {
      const items = (allReq.result as Array<{ userId: string }>) || [];
      resolve(items.filter((x) => x.userId === userId).length);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export function readPositiveParam(key: string, fallback: number): number {
  const raw = Number(new URLSearchParams(window.location.search).get(key));
  return Number.isInteger(raw) && raw > 0 ? raw : fallback;
}

export function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}
