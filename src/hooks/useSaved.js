import { useCallback, useEffect, useState } from 'react';

// Saved places live only on this device: a JSON array of restaurant ids, newest first,
// under one localStorage key. Every read and write is guarded, because storage can be
// missing, blocked, or full, and a saved list is not worth breaking a screen over.
const STORAGE_KEY = 'mane.saved';

/** Every mounted hook in this tab, so a change made in one is seen by the others. */
const listeners = new Set();

const isNumber = value => typeof value === 'number' && Number.isFinite(value);

/**
 * A saved id is a number. Route params arrive as strings, so a numeric string is accepted
 * too; anything else is not an id and callers ignore it.
 */
function toId(value) {
  if (isNumber(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const id = Number(value);
    return Number.isFinite(id) ? id : null;
  }
  return null;
}

/** The stored ids, or an empty list. Anything that is not an array of numbers counts as empty. */
function readIds() {
  try {
    const value = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY));
    return Array.isArray(value) && value.every(isNumber) ? value : [];
  } catch {
    return [];
  }
}

/** Stores the ids. A blocked or full storage drops the change; the app keeps working. */
function writeIds(ids) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Private mode, a full quota, or a blocked site all land here.
  }
}

function publish(ids) {
  for (const listener of listeners) listener(ids);
}

/**
 * Saved place ids for the Saved screen and the save buttons.
 * Returns { ids, isSaved, toggle, remove }; every instance stays in step, in this tab and
 * when another tab writes the same key.
 */
export function useSaved() {
  const [ids, setIds] = useState(readIds);

  useEffect(() => {
    listeners.add(setIds);
    const onStorage = event => {
      if (event.key === STORAGE_KEY || event.key === null) setIds(readIds());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(setIds);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Always re-read after writing, so the state is what is actually stored.
  const save = useCallback(next => {
    writeIds(next);
    const stored = readIds();
    setIds(stored);
    publish(stored);
  }, []);

  const toggle = useCallback(rawId => {
    const id = toId(rawId);
    if (id === null) return;
    const current = readIds();
    save(current.includes(id) ? current.filter(saved => saved !== id) : [id, ...current]);
  }, [save]);

  const remove = useCallback(removeIds => {
    const drop = new Set((Array.isArray(removeIds) ? removeIds : [removeIds])
      .map(toId)
      .filter(id => id !== null));
    if (drop.size === 0) return;
    const current = readIds();
    const next = current.filter(id => !drop.has(id));
    if (next.length !== current.length) save(next);
  }, [save]);

  const isSaved = useCallback(id => {
    const wanted = toId(id);
    return wanted !== null && ids.includes(wanted);
  }, [ids]);

  return { ids, isSaved, toggle, remove };
}
