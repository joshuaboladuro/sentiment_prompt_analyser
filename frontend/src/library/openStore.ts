import { createSchema, createStore, type Database, type Store } from "./store";

const DATABASE_NAME = "sentiment-prompt-analyser";

export interface OpenedStore {
  store: Store;
  /** False when nothing will be kept after the tab is closed. */
  saved: boolean;
}

/** Two tabs writing to one database would corrupt it, so only the first tab gets to save. */
function claimDatabase(): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(false);
  return new Promise((resolve) => {
    navigator.locks
      .request(DATABASE_NAME, { ifAvailable: true }, (lock) => {
        resolve(lock !== null);
        // Holding this promise open keeps the lock until the tab closes.
        return lock ? new Promise<void>(() => {}) : undefined;
      })
      .catch(() => resolve(false));
  });
}

async function openDatabase(location: string): Promise<Database> {
  // Served from public/ because the bundler cannot follow how these files find their own wasm.
  const [{ PGlite }, { vector }] = await Promise.all([
    import(/* webpackIgnore: true */ `${window.location.origin}/pglite/index.js`),
    import(/* webpackIgnore: true */ `${window.location.origin}/pgvector/index.js`),
  ]);
  const database: Database = await PGlite.create(location, { extensions: { vector } });
  await createSchema(database);
  return database;
}

/** Opens Postgres with pgvector inside the browser, kept in IndexedDB where that is allowed. */
async function open(): Promise<OpenedStore> {
  if (await claimDatabase()) {
    try {
      return { store: createStore(await openDatabase(`idb://${DATABASE_NAME}`)), saved: true };
    } catch (error) {
      console.warn("The library could not be saved in this browser:", error);
    }
  }
  return { store: createStore(await openDatabase("memory://")), saved: false };
}

let opened: Promise<OpenedStore> | null = null;

/** The one store for the page. A failed attempt is forgotten, so the visitor can try again. */
export function openStore(): Promise<OpenedStore> {
  opened ??= open().catch((error) => {
    opened = null;
    throw error;
  });
  return opened;
}
