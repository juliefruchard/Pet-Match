import { compatibility, isBlocked, type Needs, readNeeds } from "@/lib/compatibility";
import type { Answers } from "./store";

export type Tone = "myrtille" | "sauge" | "peche" | "beurre" | "ciel" | "rose" | "gris";
export type Tag = { label: string; tone: Tone; icon?: string };
export type Gauge = { label: string; level: number; text: string; icon: string; tone: Tone };

export type Animal = {
  id: string;
  name: string;
  age: string;
  kind: string;
  /** Libellé court utilisé dans les listes. */
  place: string;
  description: string;
  shelter: string;
  distance?: number;
  /** Mois d'attente, si le refuge les signale. */
  waiting?: number;
  energy?: number;
  alone?: number;
  tags: Tag[];
  traits: Tag[];
  quote?: string;
  facts: Array<{ icon: string; tone: Tone; value: string; label: string }>;
  gauges: Gauge[];
  living: Array<{ icon: string; label: string; value: string; tone: Tone }>;
  /** Besoins fixés par le refuge : le score en est toujours calculé, jamais saisi. */
  needs: Needs;
  sponsorText?: string;
  /** Son passé, raconté à la première personne par le refuge. */
  story?: { text: string[]; since: string; why: string };
};

export const demoAnimals: Animal[] = [
  {
    id: "oslo", name: "Oslo", age: "4 ans", kind: "Chien", place: "Chien · Bron · 12 km", distance: 12,
    description: "Chien mâle · border collie", shelter: "Les Pattes ouvertes, Bron",
    energy: 5, alone: 2,
    needs: { outing: 90, alone: 4, cost: 60, outdoor: false, experienced: false, noCats: true, noChildrenUnder8: true },
    tags: [],
    traits: [{ label: "Très énergique", tone: "peche", icon: "zap" }, { label: "Câlin", tone: "myrtille", icon: "heart" }],
    quote: "J’adore explorer et apprendre avec quelqu’un de patient. Les changements brusques m’inquiètent un peu.",
    facts: [
      { icon: "cal", tone: "myrtille", value: "4 ans", label: "Adulte" },
      { icon: "weight", tone: "ciel", value: "18 kg", label: "Taille moyenne" },
      { icon: "pin", tone: "peche", value: "Bron", label: "12 km" },
      { icon: "shield", tone: "sauge", value: "Vacciné", label: "Pucé, stérilisé" },
      { icon: "heart", tone: "beurre", value: "Aucun", label: "Traitement" },
      { icon: "wallet", tone: "ciel", value: "~60 €", label: "Par mois" },
    ],
    gauges: [
      { label: "Énergie", level: 5, text: "Très élevée", icon: "zap", tone: "peche" },
      { label: "Câlins", level: 4, text: "Beaucoup", icon: "heart", tone: "myrtille" },
      { label: "Jeu", level: 5, text: "Adore chercher", icon: "ball", tone: "sauge" },
      { label: "Calme à la maison", level: 3, text: "Après ses sorties", icon: "moon", tone: "ciel" },
    ],
    living: [
      { icon: "smile", label: "Enfants", value: "Dès 8 ans", tone: "sauge" },
      { icon: "paw", label: "Autres chiens", value: "Selon rencontre", tone: "beurre" },
      { icon: "paw", label: "Chats", value: "Pas testé", tone: "myrtille" },
      { icon: "clock", label: "Seul", value: "À apprendre", tone: "peche" },
    ],
    sponsorText: "Oslo, 4 ans, attend sa famille aux Pattes ouvertes, à Bron. Votre parrainage finance ses soins, ses sorties avec un promeneur et ses séances avec l’éducatrice.",
    story: {
      since: "6 mois", why: "Famille partie vivre à l’étranger",
      text: [
        "Je suis arrivé au refuge quand ma famille a changé de vie. Elle partait travailler à l’étranger et ne pouvait pas m’emmener. Elle m’a déposé elle-même, avec mon panier, ma balle préférée et un carnet de santé à jour.",
        "Les premiers jours, je ne comprenais pas ce qui se passait : je tournais en rond et j’aboyais dès que les bénévoles partaient. Avec Sophie et l’éducatrice, j’apprends à attendre seul, un peu plus chaque semaine.",
        "Ce que j’aime le plus, ce sont les longues balades et les jeux où il faut réfléchir. J’ai besoin de quelqu’un de patient, qui me laisse le temps de prendre mes repères.",
      ],
    },
  },
  {
    id: "biscotte", name: "Biscotte", age: "7 ans", kind: "Chien", place: "Chienne · Lille · 8 km", distance: 8, waiting: 14,
    description: "Chienne", shelter: "Refuge partenaire, Lille", energy: 2, alone: 3,
    needs: { outing: 45, alone: 5, cost: 60, outdoor: false, experienced: false, noCats: false, noChildrenUnder8: false },
    tags: [],
    traits: [{ label: "Calme", tone: "ciel", icon: "moon" }, { label: "Attend depuis 14 mois", tone: "peche", icon: "clock" }],
    facts: [], living: [],
    gauges: [
      { label: "Énergie", level: 2, text: "Calme", icon: "zap", tone: "peche" },
      { label: "Rester seul", level: 3, text: "Quelques heures", icon: "clock", tone: "beurre" },
    ],
    story: {
      since: "14 mois", why: "Propriétaire entré en maison de retraite",
      text: [
        "J’ai partagé six belles années avec Madeleine, ma maîtresse. Quand elle est entrée en maison de retraite, personne dans sa famille ne pouvait me garder : c’est sa fille qui m’a confiée au refuge, en pleurant un peu.",
        "Ici, on me trouve sage et câline, mais les familles passent souvent devant mon box sans s’arrêter : à mon âge, on attire moins les regards. Je suis propre, je marche bien en laisse et j’adore les siestes au soleil.",
        "Je cherche un foyer calme, avec quelques petites promenades et beaucoup de caresses.",
      ],
    },
  },
  {
    id: "moka", name: "Moka", age: "7 ans", kind: "Chat", place: "Chat · Lyon 3e · 4 km", distance: 4,
    description: "Chat", shelter: "Les Moustaches Solidaires, Lyon 3e", energy: 2, alone: 5,
    needs: { alone: 10, cost: 40, outdoor: false, experienced: false, noCats: false, noChildrenUnder8: false },
    tags: [],
    traits: [{ label: "Calme", tone: "ciel", icon: "moon" }, { label: "Seul OK", tone: "sauge", icon: "clock" }],
    facts: [], living: [],
    gauges: [
      { label: "Énergie", level: 2, text: "Calme", icon: "zap", tone: "peche" },
      { label: "Rester seul", level: 5, text: "Sans souci", icon: "clock", tone: "beurre" },
    ],
    story: {
      since: "3 mois", why: "Allergie dans la famille",
      text: [
        "J’ai vécu toute ma vie dans un appartement à Lyon, avec une famille qui m’aimait beaucoup. Quand le bébé est arrivé, on a découvert qu’il était allergique aux chats, et mes humains ont dû se résoudre à me confier aux Moustaches Solidaires.",
        "Je suis un chat d’intérieur tranquille : je reste seul sans problème la journée, je dors beaucoup et je viens réclamer mes câlins le soir.",
        "Un appartement me convient très bien, du moment qu’il y a une fenêtre pour regarder les oiseaux.",
      ],
    },
  },
  {
    id: "pistache", name: "Pistache et Noisette", age: "", kind: "Lapin", place: "Lapins en binôme · Villeurbanne",
    description: "Lapins en binôme", shelter: "Refuge partenaire, Villeurbanne", energy: 3, alone: 4,
    needs: { alone: 8, cost: 35, outdoor: false, experienced: false, noCats: false, noChildrenUnder8: false },
    tags: [{ label: "Binôme", tone: "myrtille" }],
    traits: [{ label: "Binôme", tone: "myrtille", icon: "users" }, { label: "Doux", tone: "sauge", icon: "heart" }],
    facts: [], living: [],
    gauges: [
      { label: "Énergie", level: 3, text: "Moyenne", icon: "zap", tone: "peche" },
      { label: "Rester seuls", level: 4, text: "À deux, oui", icon: "clock", tone: "beurre" },
    ],
    story: {
      since: "5 mois", why: "Achetés sur un coup de cœur, puis abandonnés",
      text: [
        "Nous avons été achetés tout petits en animalerie, pour un anniversaire. Quelques mois plus tard, l’enfant ne s’intéressait plus à nous, et la famille nous a laissés dans un carton devant le refuge, avec un mot.",
        "Nous avions une cage trop petite et nous ne connaissions que les granulés. Aujourd’hui, nous courons dans un enclos, nous mangeons du foin et des herbes fraîches, et nous ne nous quittons jamais.",
        "Nous cherchons une famille qui nous adopte ensemble, avec de l’espace pour gambader.",
      ],
    },
  },
  {
    id: "nala", name: "Nala", age: "2 ans", kind: "Chat", place: "Chatte · Bron · 12 km", distance: 12,
    description: "Chatte", shelter: "Les Pattes ouvertes, Bron", energy: 4, alone: 3,
    needs: { alone: 5, cost: 40, outdoor: false, experienced: true, noCats: false, noChildrenUnder8: false },
    tags: [],
    traits: [{ label: "Traitement léger", tone: "beurre", icon: "info" }],
    facts: [], living: [],
    gauges: [
      { label: "Énergie", level: 4, text: "Élevée", icon: "zap", tone: "peche" },
      { label: "Rester seul", level: 3, text: "Quelques heures", icon: "clock", tone: "beurre" },
    ],
    story: {
      since: "4 mois", why: "Trouvée errante, sans puce",
      text: [
        "Un matin d’août, des voisins m’ont trouvée dans une cour d’immeuble, à Bron. J’étais maigre, sans collier et sans puce : personne ne m’a jamais réclamée.",
        "Au refuge, on m’a soignée, vaccinée et stérilisée. J’ai repris des forces et beaucoup d’énergie : je grimpe partout et je joue jusqu’à tard le soir.",
        "J’ai encore un peu peur des mains qui arrivent trop vite. Il me faut quelqu’un qui a déjà vécu avec un chat et qui saura me laisser venir.",
      ],
    },
  },
  {
    id: "kalou", name: "Kalou", age: "3 ans", kind: "Chien", place: "Chien · Guadeloupe",
    description: "Chien", shelter: "Ti Chien Solidarité, Guadeloupe", energy: 3, alone: 3,
    needs: { outing: 60, alone: 5, cost: 60, outdoor: false, experienced: false, noCats: false, noChildrenUnder8: false },
    tags: [{ label: "À distance", tone: "ciel" }],
    traits: [
      { label: "Joueur", tone: "peche", icon: "zap" },
      { label: "Doux avec les enfants", tone: "sauge", icon: "smile" },
      { label: "Adoption à distance", tone: "ciel", icon: "plane" },
    ],
    facts: [],
    living: [{ icon: "smile", label: "Enfants", value: "Doux", tone: "sauge" }],
    gauges: [
      { label: "Énergie", level: 3, text: "Joueur", icon: "zap", tone: "peche" },
      { label: "Rester seul", level: 3, text: "Quelques heures", icon: "clock", tone: "beurre" },
    ],
    sponsorText: "Kalou, 3 ans, a été sorti de fourrière en Guadeloupe par Ti Chien Solidarité. Votre parrainage finance ses soins et son voyage vers sa future famille.",
    story: {
      since: "8 mois", why: "Errance, puis fourrière",
      text: [
        "Je suis né dans la rue, en Guadeloupe. J’ai grandi en suivant d’autres chiens, en cherchant à manger près des marchés. Un jour, la fourrière m’a attrapé.",
        "Ti Chien Solidarité m’a sorti de là juste à temps. J’ai été soigné, vacciné, et j’ai découvert que les humains pouvaient être gentils, surtout les enfants qui viennent jouer avec moi.",
        "Les familles qui adoptent ici sont rares : l’association organise mon voyage vers l’Hexagone dès qu’une famille m’attend.",
      ],
    },
  },
];

export const isDemo = (id: string) => demoAnimals.some((animal) => animal.id === id);

/**
 * Animal venant de la base. Les données que le refuge n'a pas fournies restent
 * vides : aucun score ni caractère n'est inventé.
 */
/** Durée depuis une date AAAA-MM-JJ, en mots : « 3 semaines », « 6 mois », « 2 ans ». */
export function sinceText(date: string, now = new Date()) {
  const start = new Date(`${date.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime())) return "";
  const days = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 86_400_000));
  const months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth() - (now.getDate() < start.getDate() ? 1 : 0);
  if (months >= 24) return `${Math.floor(months / 12)} ans`;
  if (months >= 1) return `${months} mois`;
  if (days >= 14) return `${Math.floor(days / 7)} semaines`;
  if (days >= 2) return `${days} jours`;
  return "quelques jours";
}

/** Histoire enregistrée par le refuge : paragraphes séparés par une ligne vide. */
function storyFrom(row: Record<string, unknown>): Animal["story"] {
  const value = (key: string) => (typeof row[key] === "string" ? (row[key] as string).trim() : "");
  const text = value("story").split(/\n\s*\n/).map((part) => part.replace(/\s+/g, " ").trim()).filter(Boolean);
  const arrived = value("arrived_date") || value("arrived_on");
  const since = arrived && sinceText(arrived);
  const why = value("arrival_reason");
  return text.length || since || why ? { text, since, why } : undefined;
}

export function fromApi(row: Record<string, unknown>): Animal {
  const text = (key: string) => (typeof row[key] === "string" ? (row[key] as string).trim() : "");
  const city = text("shelter_city") || text("city");
  const kind = text("species") || "Animal";
  return {
    id: String(row.id),
    name: text("name") || "Animal",
    age: text("age_text"),
    kind,
    place: [kind, city].filter(Boolean).join(" · "),
    description: [kind, text("sex"), text("breed")].filter(Boolean).join(" · "),
    shelter: [text("shelter_name") || "Refuge partenaire", city].filter(Boolean).join(", "),
    quote: text("description") || undefined,
    story: storyFrom(row),
    needs: readNeeds(row.needs),
    tags: [], traits: [], facts: [], gauges: [], living: [],
  };
}

export const title = (animal: Animal) => (animal.age ? `${animal.name}, ${animal.age}` : animal.name);

/** « d’Oslo », « de Moka » */
export const de = (name: string) => (/^[aeiouyhàâéèêîôû]/i.test(name) ? `d’${name}` : `de ${name}`);

export const duration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${String(rest).padStart(2, "0")}` : `${hours} h`;
};

/** Seuls les critères éliminatoires du refuge masquent un animal. */
export function isAllowed(animal: Animal, answers: Answers) {
  return !isBlocked(animal.needs, answers);
}

function isWanted(animal: Animal, answers: Answers) {
  const groups: Record<string, string[]> = {
    Chien: ["Chien"], Chat: ["Chat"], "Lapins et rongeurs": ["Lapin", "Hamster", "Rat", "Cochon d’Inde", "Furet"],
    Oiseaux: ["Oiseau", "Perruche"], "Équidés (pré nécessaire)": ["Cheval", "Âne"],
  };
  return answers.species.some((choice) => groups[choice]?.includes(animal.kind));
}

/** Les envies ordonnent les rencontres, elles n'excluent personne. */
export function rank(animals: Animal[], answers: Answers, sort = "Compatibilité") {
  // Sans score calculable, l'animal reste visible, après les autres.
  const score = (animal: Animal) => compatibility(animal.needs, answers).score ?? -1;
  const wished = (animal: Animal) => Number(isWanted(animal, answers)) + Number(answers.longWait && Boolean(animal.waiting));
  return animals
    .filter((animal) => isAllowed(animal, answers))
    .map((animal, index) => ({ animal, index }))
    .sort((a, b) => {
      if (sort === "Distance") return (a.animal.distance ?? 1e6) - (b.animal.distance ?? 1e6) || a.index - b.index;
      if (sort === "Attente") return (b.animal.waiting ?? 0) - (a.animal.waiting ?? 0) || a.index - b.index;
      if (sort === "Compatibilité") return score(b.animal) - score(a.animal) || a.index - b.index;
      return wished(b.animal) - wished(a.animal) || a.index - b.index;
    })
    .map(({ animal }) => animal);
}

export const plans = [
  { id: "croquettes", name: "Croquettes", amount: 5, once: false, detail: (name: string) => `Des nouvelles ${de(name)} chaque mois` },
  { id: "calin", name: "Câlin", amount: 10, once: false, detail: () => "Nouvelles + sticker de la Bande à Match" },
  { id: "gardien", name: "Gardien", amount: 20, once: false, detail: () => "Nouvelles, sticker, carte illustrée par Leny, votre nom sur le mur des parrains" },
  { id: "fondateur", name: "Parrain fondateur", amount: 30, once: true, detail: () => "Pack de stickers et carte numérotée" },
];

export const euros = (value: number) =>
  `${value.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })} €`;

/** Réduction d'impôt de 66 % sur les 80 % versés au refuge. */
export const afterTax = (amount: number) => Math.round((amount - amount * 0.8 * 0.66) * 100) / 100;
