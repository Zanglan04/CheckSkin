import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db, handleFirestoreError, OperationType } from "./firebase";
import type {
  ChatMessage,
  RoutineGroup,
  RoutineStep,
  SavedScanRecord,
} from "../types";

export interface UserProfileDoc {
  ownerId: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

export async function getUserProfile(uid: string): Promise<UserProfileDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<UserProfileDoc>;
    return {
      ownerId: uid,
      displayName: data.displayName || "",
      email: data.email || "",
      photoURL: data.photoURL,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

/**
 * Generates a compact JPEG thumbnail (<= 320px wide, quality 0.62) so saved
 * face scan documents stay safely well under Firestore's 1 MB document limit.
 */
export async function createThumbnailDataUrl(
  dataUrl: string,
  maxDimension = 320,
  quality = 0.62
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const outW = Math.max(1, Math.round(w * scale));
        const outH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl.slice(0, 175000));
          return;
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed.length <= 178000 ? compressed : canvas.toDataURL("image/jpeg", 0.42));
      } catch {
        resolve(dataUrl.slice(0, 175000));
      }
    };
    img.onerror = () => resolve(dataUrl.slice(0, 175000));
    img.src = dataUrl;
  });
}

export async function ensureUserProfile(user: User): Promise<UserProfileDoc> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);
  try {
    const snap = await getDoc(userRef);
    const defaultName = clampStr(
      user.displayName || user.email?.split("@")[0] || "Pengguna",
      60
    );
    const email = clampStr(user.email || "", 200);
    const photoURL = user.photoURL ? clampStr(user.photoURL, 500) : undefined;

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        displayName: defaultName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(userRef, payload);
      return { ownerId: user.uid, displayName: defaultName, email, photoURL };
    }

    const data = snap.data() as Partial<UserProfileDoc>;
    return {
      ownerId: user.uid,
      displayName: data.displayName || defaultName,
      email: data.email || email,
      photoURL: data.photoURL || photoURL,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserDisplayName(
  uid: string,
  displayName: string
): Promise<string> {
  const clean = clampStr(displayName, 60);
  if (!clean) throw new Error("Nama tidak boleh kosong.");
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      displayName: clean,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function loadUserScans(uid: string): Promise<SavedScanRecord[]> {
  const path = `users/${uid}/scans`;
  try {
    const q = query(
      collection(db, "users", uid, "scans"),
      where("ownerId", "==", uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const records: SavedScanRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      records.push({
        id: docSnap.id,
        createdAt: typeof d.createdAtIso === "string" ? d.createdAtIso : new Date().toISOString(),
        imageDataUrl: typeof d.thumbnailDataUrl === "string" ? d.thumbnailDataUrl : "",
        userNotes: typeof d.userNotes === "string" ? d.userNotes : undefined,
        pixelMetrics: d.pixelMetrics || undefined,
        analysis: d.analysis,
      });
    });
    return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserScan(
  uid: string,
  record: SavedScanRecord
): Promise<void> {
  const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120) || `scan-${Date.now()}`;
  const path = `users/${uid}/scans/${safeId}`;
  try {
    const thumbnailDataUrl = await createThumbnailDataUrl(record.imageDataUrl);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      createdAtIso: record.createdAt.slice(0, 40),
      thumbnailDataUrl,
      analysis: record.analysis,
      createdAt: serverTimestamp(),
    };
    if (record.userNotes) {
      payload.userNotes = clampStr(record.userNotes, 500);
    }
    if (record.pixelMetrics) {
      payload.pixelMetrics = record.pixelMetrics;
    }
    await setDoc(doc(db, "users", uid, "scans", safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteUserScan(uid: string, scanId: string): Promise<void> {
  const path = `users/${uid}/scans/${scanId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "scans", scanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadUserRoutines(uid: string): Promise<RoutineGroup[]> {
  const stepsPath = `users/${uid}/routineSteps`;
  const logsPath = `users/${uid}/routineLogs`;
  try {
    const [stepsSnap, logsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, "users", uid, "routineSteps"),
          where("ownerId", "==", uid),
          limit(60)
        )
      ),
      getDocs(
        query(
          collection(db, "users", uid, "routineLogs"),
          where("ownerId", "==", uid),
          limit(60)
        )
      ),
    ]);

    const completedByStep: Record<string, Record<string, boolean>> = {};
    logsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const dateKey = String(data.dateKey || docSnap.id);
      const ids = Array.isArray(data.completedStepIds) ? data.completedStepIds : [];
      ids.forEach((id) => {
        if (typeof id === "string") {
          if (!completedByStep[id]) completedByStep[id] = {};
          completedByStep[id][dateKey] = true;
        }
      });
    });

    const morningSteps: RoutineStep[] = [];
    const eveningSteps: RoutineStep[] = [];

    stepsSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const productName = String(d.productName || "");
      const stepLabel = String(d.stepLabel || "Langkah");
      // Older AI recommendations did not store a source field.
      const legacyAiSuggestion =
        !d.source &&
        productName.startsWith(`${stepLabel} (`) &&
        productName.endsWith(")");
      const step: RoutineStep = {
        id: docSnap.id,
        productId: typeof d.productId === "string" ? d.productId : undefined,
        productName,
        brand: typeof d.brand === "string" ? d.brand : undefined,
        stepLabel,
        tintColor: String(d.tintColor || "#F4F4F5"),
        bottleStyle: d.bottleStyle || "tube",
        completedByDate: completedByStep[docSnap.id] || {},
        source: d.source === "ai" || legacyAiSuggestion ? "ai" : "manual",
      };
      if (d.period === "evening") {
        eveningSteps.push(step);
      } else {
        morningSteps.push(step);
      }
    });

    return [
      {
        id: "morning",
        title: "Rutinitas pagi hari",
        scheduleLabel: "Setiap hari",
        colorScheme: "amber",
        steps: morningSteps,
      },
      {
        id: "evening",
        title: "Rutinitas malam hari",
        scheduleLabel: "Setiap hari",
        colorScheme: "violet",
        steps: eveningSteps,
      },
    ];
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `${stepsPath} | ${logsPath}`);
  }
}

export async function addUserRoutineStep(
  uid: string,
  period: "morning" | "evening",
  step: RoutineStep
): Promise<void> {
  const path = `users/${uid}/routineSteps/${step.id}`;
  try {
    await setDoc(
      doc(db, "users", uid, "routineSteps", step.id),
      buildRoutineStepPayload(uid, period, step)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addUserRoutineSteps(
  uid: string,
  additions: Array<{ period: "morning" | "evening"; step: RoutineStep }>
): Promise<void> {
  const path = `users/${uid}/routineSteps`;
  try {
    const batch = writeBatch(db);
    additions.forEach(({ period, step }) => {
      batch.set(
        doc(db, "users", uid, "routineSteps", step.id),
        buildRoutineStepPayload(uid, period, step)
      );
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

function buildRoutineStepPayload(
  uid: string,
  period: "morning" | "evening",
  step: RoutineStep
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    period,
    productName: clampStr(step.productName, 120),
    stepLabel: clampStr(step.stepLabel, 60),
    tintColor: clampStr(step.tintColor, 20),
    bottleStyle: step.bottleStyle,
    source: step.source ?? "manual",
    createdAt: serverTimestamp(),
  };
  if (step.productId) payload.productId = clampStr(step.productId, 100);
  if (step.brand) payload.brand = clampStr(step.brand, 80);
  return payload;
}

export async function deleteUserRoutineStep(
  uid: string,
  stepId: string
): Promise<void> {
  const path = `users/${uid}/routineSteps/${stepId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "routineSteps", stepId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearUserRoutineSteps(
  uid: string,
  stepIds: string[]
): Promise<void> {
  const path = `users/${uid}/routineSteps`;
  try {
    const batch = writeBatch(db);
    stepIds.forEach((id) => {
      batch.delete(doc(db, "users", uid, "routineSteps", id));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveUserRoutineLog(
  uid: string,
  dateKey: string,
  completedStepIds: string[]
): Promise<void> {
  const path = `users/${uid}/routineLogs/${dateKey}`;
  const boundedIds = completedStepIds.slice(0, 100);
  const logRef = doc(db, "users", uid, "routineLogs", dateKey);
  try {
    const snap = await getDoc(logRef);
    if (snap.exists()) {
      await updateDoc(logRef, {
        completedStepIds: boundedIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(logRef, {
        ownerId: uid,
        dateKey,
        completedStepIds: boundedIds,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadUserChatMessages(uid: string): Promise<ChatMessage[]> {
  const path = `users/${uid}/chatMessages`;
  try {
    const q = query(
      collection(db, "users", uid, "chatMessages"),
      where("ownerId", "==", uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items: Array<ChatMessage & { sortKey: number }> = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const ts = d.createdAt?.toMillis ? d.createdAt.toMillis() : 0;
      items.push({
        id: docSnap.id,
        role: d.role === "user" ? "user" : "model",
        text: String(d.text || ""),
        time: String(d.time || ""),
        sortKey: ts,
      });
    });
    items.sort((a, b) => a.sortKey - b.sortKey || a.id.localeCompare(b.id));
    return items.map(({ sortKey: _s, ...rest }) => rest);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserChatMessage(
  uid: string,
  msg: ChatMessage
): Promise<void> {
  const safeId = msg.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120) || `msg-${Date.now()}`;
  const path = `users/${uid}/chatMessages/${safeId}`;
  try {
    await setDoc(doc(db, "users", uid, "chatMessages", safeId), {
      ownerId: uid,
      role: msg.role,
      text: clampStr(msg.text, 4500) || "Pesan kosong",
      time: clampStr(msg.time, 10) || "00:00",
      hasImage: Boolean(msg.imageDataUrl),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
