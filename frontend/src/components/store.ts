import { useSyncExternalStore } from "react";

/** État conservé sur l'appareil (localStorage) et partagé entre les écrans. */
function persisted<T extends object>(key: string, initial: T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();

  function get(): T {
    if (value === undefined) {
      try {
        value = { ...initial, ...JSON.parse(localStorage.getItem(key) ?? "{}") } as T;
      } catch {
        value = initial;
      }
    }
    return value;
  }
  function set(patch: Partial<T>) {
    value = { ...get(), ...patch };
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Stockage indisponible (navigation privée) : l'état reste en mémoire.
    }
    listeners.forEach((listener) => listener());
  }
  function reset() {
    value = initial;
    try {
      localStorage.removeItem(key);
    } catch {}
    listeners.forEach((listener) => listener());
  }
  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  }
  return { get, set, reset, subscribe, initial };
}

type Store<T extends object> = ReturnType<typeof persisted<T>>;

export function useStore<T extends object>(store: Store<T>) {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}

export type Answers = {
  done: boolean;
  /** Étapes validées : les autres valeurs ne sont que des réglages par défaut. */
  steps: number[];
  housing: string; floor: number; lift: boolean; surface: string; outside: string[]; lease: string;
  outing: number; absence: number; remote: string; rhythm: string; activities: string[];
  adults: number; kids: number; kidsAge: string[]; pets: string[]; visits: boolean; allergies: string; mood: string;
  experience: string; known: string[]; trainer: string; quiz: string;
  budget: number; emergency: string; vet: string; insurance: boolean; sick: string; treatment: string;
  species: string[]; ages: string[]; size: string; longWait: boolean; distance: number; remoteAdoption: boolean; note: string;
};

export const answersStore = persisted<Answers>("petmatch.answers", {
  done: false,
  steps: [],
  housing: "", floor: 0, lift: false, surface: "", outside: [], lease: "",
  outing: 30, absence: 6, remote: "", rhythm: "", activities: [],
  adults: 1, kids: 0, kidsAge: [], pets: [], visits: false, allergies: "", mood: "",
  experience: "", known: [], trainer: "", quiz: "",
  budget: 80, emergency: "", vet: "", insurance: false, sick: "", treatment: "",
  species: [], ages: [], size: "", longWait: false, distance: 50, remoteAdoption: false, note: "",
});

export const prefsStore = persisted("petmatch.prefs", {
  text: "1", contrast: false, reading: false, calm: false, voice: false,
  notifyRequests: true, notifyMessages: true, notifyFollowup: true,
});

export type Sponsorship = { animalId: string; plan: string };

export const activityStore = persisted("petmatch.activity", {
  favorites: [] as string[],
  /** Identifiant de l'animal → date à partir de laquelle il peut être reproposé. */
  dismissed: {} as Record<string, number>,
  sponsorships: [] as Sponsorship[],
  prepared: ["Relire la fiche d’Oslo et ses besoins"] as string[],
  meeting: "" as "" | "accepted" | "withdrawn",
  report: false,
});

/** À la déconnexion, rien de personnel ne reste sur un appareil partagé. */
export function clearPersonalData() {
  answersStore.reset();
  activityStore.reset();
}

function decode(part: string) {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

/** Écran courant, lu dans l'URL (#/fiche/oslo) : le bouton Retour fonctionne. */
export function useRoute() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  return hash.startsWith("#/") ? hash.slice(2).split("/").filter(Boolean).map(decode) : [];
}

export function go(path: string) {
  window.location.hash = `/${path}`;
}
