import { useCallback, useEffect, useRef, useState } from "react";
import { bankVersion, type CompletedSession, type Session } from "@seorilabs/product-core";
import type { PlatformServices } from "./platform";

const key = "fretrelay.practice.v1";
type Snapshot = {
  version: 1;
  bankVersion: number;
  leftHanded: boolean;
  active: Session | null;
  history: readonly CompletedSession[];
};

export function emptyPractice(): Snapshot {
  return { version: 1, bankVersion, leftHanded: false, active: null, history: [] };
}

function decode(raw: string | null): Snapshot {
  if (raw === null) return emptyPractice();
  const stored = JSON.parse(raw) as Snapshot;
  if (stored?.version !== 1 || !Array.isArray(stored.history) || typeof stored.leftHanded !== "boolean") {
    throw new Error("Unknown practice data format.");
  }
  return stored;
}

export function usePracticeStorage({ ready, storage }: PlatformServices) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  const [writeFailed, setWriteFailed] = useState(false);
  const latest = useRef<Snapshot | null>(null);
  const writes = useRef(Promise.resolve());
  const revision = useRef(0);

  const reload = useCallback(async () => {
    setReadFailed(false);
    try {
      const decoded = decode(await storage.getString(key));
      latest.current = decoded;
      setSnapshot(decoded);
    } catch {
      setReadFailed(true);
    }
  }, [storage]);

  useEffect(() => {
    if (ready && latest.current === null) void reload();
  }, [ready, reload]);

  const persist = useCallback((next: Snapshot) => {
    const currentRevision = ++revision.current;
    // One SQLite key is the transaction boundary for progress and the set receipt.
    const write = async () => {
      try {
        await storage.setString(key, JSON.stringify(next));
        if (currentRevision === revision.current) setWriteFailed(false);
      } catch {
        if (currentRevision === revision.current) setWriteFailed(true);
      }
    };
    writes.current = writes.current.then(write);
  }, [storage]);

  const update = useCallback((change: (current: Snapshot) => Snapshot) => {
    const current = latest.current;
    if (current === null) return;
    const next = change(current);
    if (next === current) return;
    latest.current = next;
    setSnapshot(next);
    persist(next);
  }, [persist]);

  function retry() {
    if (latest.current) persist(latest.current);
  }

  return { snapshot, update, reload, retry, readFailed, writeFailed };
}
