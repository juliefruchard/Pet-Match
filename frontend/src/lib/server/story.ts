import { HttpError, text } from "./http";

export const STORY_MAX = 3000;
export const REASON_MAX = 120;

/** Colonnes de l'histoire ou des besoins absentes : la base n'a pas encore été mise à jour. */
export function storyColumnsMissing(error: unknown): never {
  if ((error as { code?: string }).code === "42703") {
    throw new HttpError(503, "La base de données doit être mise à jour pour enregistrer ces informations.");
  }
  throw error;
}

/** Date AAAA-MM-JJ passée ; chaîne vide pour effacer. */
export function pastDate(value: unknown, label: string) {
  const result = text(value, 10, label);
  if (!result) return "";
  const date = new Date(`${result}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== result) {
    throw new HttpError(400, `${label} invalide`);
  }
  if (date.getTime() > Date.now() || result < "1990-01-01") throw new HttpError(400, `${label} : date hors limites`);
  return result;
}

export { text };
