import { useState, useEffect, useCallback } from "react";
import { clearData, subscribe } from "../services/api";
export function useData<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: Error;
  }>({ key: "" });
  const key = String(path) + "#" + version;
  useEffect(() => {
    if (!path) return;
    let alive = true;
    const task = subscribe<T>(path);
    task.promise.then(
      (data) => {
        if (alive) setResult({ key, data });
      },
      (error) => {
        if (alive) setResult({ key, error });
      },
    );
    return () => {
      alive = false;
      task.release();
    };
  }, [path, key]);
  const reload = useCallback(() => {
    clearData();
    setVersion((n) => n + 1);
  }, []);
  const current = result.key === key ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: !!path && !current,
    reload,
  };
}
export function useDebounced(value: string, ms = 220) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return settled;
}
