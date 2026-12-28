import type { Answers } from "../components/store";

/**
 * Moteur de compatibilité, partagé par l'écran et le serveur.
 * Le score enregistré dans un dossier est toujours recalculé par le serveur,
 * à partir des besoins que le refuge a enregistrés.
 *
 * Les règles de conversion sont une première version, à valider avec un
 * comportementaliste.
 */

/** Besoins renseignés par le refuge. Un champ absent veut dire « non précisé ». */
export type Needs = {
  /** Sorties, en minutes par jour. */
  outing?: number;
  /** Solitude tolérée, en heures. */
  alone?: number;
  /** Coût mensuel estimé, en euros. */
  cost?: number;
  /** A besoin d'un extérieur clos. */
  outdoor?: boolean;
  /** A besoin d'une personne expérimentée. */
  experienced?: boolean;
  /** Critères éliminatoires : true = refusé, false = accepté. */
  noCats?: boolean;
  noChildrenUnder8?: boolean;
};

/** Les seules réponses du questionnaire utiles au calcul. */
export type Profile = Pick<Answers, "steps" | "outside" | "outing" | "absence" | "kidsAge" | "pets" | "experience" | "budget">;

export type CriterionId = "outing" | "alone" | "living" | "space" | "budget" | "experience";
/** `value` vaut null quand le refuge ou l'adoptant n'a pas donné l'information. */
export type Criterion = { id: CriterionId; label: string; weight: number; value: number | null };
export type Compatibility = {
  /** Null si un critère éliminatoire n'est pas respecté, ou s'il manque trop d'informations. */
  score: number | null;
  blocked: boolean;
  known: number;
  criteria: Criterion[];
};

/** En dessous, un critère est « à discuter ». */
export const DISCUSS_BELOW = 75;
/** En dessous, un pourcentage serait trompeur : aucun score n'est donné. */
export const MIN_CRITERIA = 3;

const FIRST_TIME = "Ce serait ma première fois";
const ENCLOSED = ["Jardin clôturé", "Cour", "Pré ou terrain"];
const YOUNG = ["Moins de 3 ans", "3 à 7 ans"];

export const NEED_LIMITS = { outing: [0, 300], alone: [0, 24], cost: [0, 1000] } as const;
const FLAGS = ["outdoor", "experienced", "noCats", "noChildrenUnder8"] as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

/** Lit des besoins venant de la base ou d'un formulaire ; toute valeur invalide est ignorée. */
export function readNeeds(value: unknown): Needs {
  const needs: Needs = {};
  if (!isObject(value)) return needs;
  for (const key of ["outing", "alone", "cost"] as const) {
    const item = value[key];
    const [min, max] = NEED_LIMITS[key];
    if (inRange(item, min, max)) needs[key] = item;
  }
  for (const key of FLAGS) {
    const item = value[key];
    if (typeof item === "boolean") needs[key] = item;
  }
  return needs;
}

/** Lit les réponses envoyées par le navigateur. Null si elles sont inutilisables. */
export function readProfile(value: unknown): Profile | null {
  if (!isObject(value)) return null;
  const { outing, absence, budget } = value;
  if (!inRange(outing, 0, 1440) || !inRange(absence, 0, 24) || !inRange(budget, 0, 10_000)) return null;
  const strings = (item: unknown) => (Array.isArray(item) ? item.filter((entry): entry is string => typeof entry === "string") : []);
  return {
    outing, absence, budget,
    steps: Array.isArray(value.steps) ? value.steps.filter((step): step is number => inRange(step, 1, 6)) : [],
    outside: strings(value.outside),
    kidsAge: strings(value.kidsAge),
    pets: strings(value.pets),
    experience: typeof value.experience === "string" ? value.experience : "",
  };
}

/** N'envoie que les réponses nécessaires au calcul. */
export const toProfile = ({ steps, outside, outing, absence, kidsAge, pets, experience, budget }: Answers): Profile =>
  ({ steps, outside, outing, absence, kidsAge, pets, experience, budget });

/** Un critère éliminatoire fixé par le refuge n'est pas respecté. */
export function isBlocked(needs: Needs, profile: Pick<Profile, "pets" | "kidsAge">) {
  return Boolean(
    (needs.noCats && profile.pets.includes("Chat")) ||
    (needs.noChildrenUnder8 && profile.kidsAge.some((age) => YOUNG.includes(age))),
  );
}

/** Part du besoin couverte, de 0 à 100. */
const ratio = (available: number, need: number) => (need <= available ? 100 : (available / need) * 100);

export function compatibility(needs: Needs, profile: Profile): Compatibility {
  const answered = (step: number) => profile.steps.includes(step);
  const blocked = isBlocked(needs, profile);

  function living() {
    if (blocked) return 0;
    return answered(3) && needs.noCats !== undefined && needs.noChildrenUnder8 !== undefined ? 100 : null;
  }
  function space() {
    if (!answered(1) || needs.outdoor === undefined) return null;
    if (!needs.outdoor) return 100;
    if (!profile.outside.length) return null;
    return profile.outside.some((item) => ENCLOSED.includes(item)) ? 100 : 50;
  }
  function experience() {
    if (!answered(4) || needs.experienced === undefined) return null;
    if (!needs.experienced) return 100;
    if (!profile.experience) return null;
    return profile.experience === FIRST_TIME ? 50 : 100;
  }

  const criteria: Criterion[] = [
    { id: "outing", label: "Énergie et rythme", weight: 3, value: answered(2) && needs.outing !== undefined ? ratio(profile.outing, needs.outing) : null },
    { id: "alone", label: "Solitude", weight: 3, value: answered(2) && needs.alone !== undefined ? ratio(needs.alone, profile.absence) : null },
    { id: "living", label: "Cohabitation", weight: 3, value: living() },
    { id: "space", label: "Espace", weight: 2, value: space() },
    { id: "budget", label: "Santé et budget", weight: 2, value: answered(5) && needs.cost !== undefined ? ratio(profile.budget, needs.cost) : null },
    { id: "experience", label: "Expérience", weight: 1, value: experience() },
  ];

  let known = 0;
  let total = 0;
  let weights = 0;
  for (const { value, weight } of criteria) {
    if (value === null) continue;
    known += 1;
    total += value * weight;
    weights += weight;
  }
  const score = blocked || known < MIN_CRITERIA ? null : Math.round(total / weights);
  return { score, blocked, known, criteria: criteria.map((item) => ({ ...item, value: item.value === null ? null : Math.round(item.value) })) };
}

/** Le critère le moins bien couvert, s'il mérite une discussion. */
export function mainGap({ criteria }: Compatibility) {
  return criteria
    .filter((item) => item.value !== null && item.value < DISCUSS_BELOW)
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0) || b.weight - a.weight)[0];
}
