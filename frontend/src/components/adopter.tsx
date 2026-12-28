"use client";

import { motion, useReducedMotion } from "framer-motion";
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useState } from "react";
import { type Compatibility, compatibility, type CriterionId, DISCUSS_BELOW, mainGap, toProfile } from "@/lib/compatibility";
import { sendJson } from "./api";
import { type Animal, de, duration, isDemo, rank, title, type Tone } from "./data";
import { summaryForShelter } from "./questionnaire";
import { activityStore, type Answers, answersStore, go, prefsStore, useStore } from "./store";
import {
  AnimalCard, Back, Bar, Callout, Chips, ErrorText, Example, Gauge, Heading, Icon, IconTile, Illustration, Level, Logo, Modal, Pill, Pills,
  RadioCards, Row, same, Segmented, Status, statusLabels, Switch, TextArea, useSession,
} from "./ui";

const tabs = [
  { id: "rencontres", label: "Rencontres", icon: "cards" },
  { id: "favoris", label: "Favoris", icon: "heart" },
  { id: "messages", label: "Messages", icon: "chat" },
  { id: "adoption", label: "Mon adoption", icon: "home" },
  { id: "profil", label: "Profil", icon: "user" },
];

export function AdopterShell({ tab, children, header, className = "", sub = false }: {
  tab: string; children: ReactNode; header?: ReactNode; className?: string;
  /** Sous-écran : sur mobile, le lien Retour remplace l’en-tête. */
  sub?: boolean;
}) {
  const { user } = useSession();
  return (
    <div className="flex min-h-screen flex-col">
      <header className={`border-b border-transparent lg:border-trait lg:bg-white ${sub ? "max-lg:hidden" : ""}`}>
        <div className="mx-auto flex max-w-[78rem] flex-wrap items-center gap-2 px-6 py-4 lg:py-6">
          <Logo />
          <nav aria-label="Navigation principale" className="ml-8 hidden gap-1 lg:flex">
            {tabs.map((item) => (
              <a key={item.id} href={`#/${item.id}`} className="side-link" aria-current={item.id === tab ? "page" : undefined}><Icon name={item.icon} size={18} />{item.label}</a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {header}
            {user ? (
              <>
                <a href="#/messages" className="hidden size-11 place-items-center rounded-full lg:grid" aria-label="Voir mes messages"><Icon name="bell" size={22} /></a>
                <a href="#/profil" className="tinted tone-sauge hidden size-10 place-items-center rounded-full text-sm font-bold lg:grid" ><span className="sr-only">Mon profil</span><span aria-hidden="true">{user.name.slice(0, 2).toUpperCase()}</span></a>
              </>
            ) : <a href="#/connexion" className="link hidden lg:block">Se connecter</a>}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={`mx-auto flex w-full max-w-[78rem] flex-1 flex-col gap-5 px-6 ${sub ? "pt-5" : "pt-2"} pb-2 lg:gap-7 lg:py-9 ${className}`}>{children}</main>
      <nav aria-label="Navigation principale" className="sticky bottom-0 z-10 flex gap-1 border-t border-trait bg-white px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        {tabs.map((item) => (
          <a key={item.id} href={`#/${item.id}`} className="tab" aria-current={item.id === tab ? "page" : undefined}><Icon name={item.icon} size={22} />{item.label}</a>
        ))}
      </nav>
    </div>
  );
}

function FavoriteButton({ animal }: { animal: Animal }) {
  const { favorites } = useStore(activityStore);
  const active = favorites.includes(animal.id);
  return (
    <button
      type="button" aria-pressed={active}
      className={`pill min-h-10 border-[1.5px] ${active ? "tinted tone-myrtille border-myrtille" : "border-contour bg-white"}`}
      onClick={() => activityStore.set({ favorites: active ? favorites.filter((id) => id !== animal.id) : [...favorites, animal.id] })}
    >
      <Icon name="heart" size={16} />{active ? "Dans mes favoris" : "Ajouter aux favoris"}
    </button>
  );
}

/** Écart entre le besoin de sortie de l'animal et le quotidien déclaré. */
function useGap(animal: Animal) {
  const answers = useStore(answersStore);
  const { outing } = animal.needs;
  if (!outing) return null;
  return {
    you: answers.steps.includes(2) ? `${duration(answers.outing)} par jour` : "à renseigner",
    need: `environ ${duration(outing)}`,
    known: answers.steps.includes(2),
    short: !answers.steps.includes(2) || answers.outing < outing,
  };
}

const criterionLook: Record<CriterionId, { icon: string; gap: string; ideas: string[] }> = {
  outing: { icon: "zap", gap: "Le temps de sortie", ideas: ["Un promeneur certains jours de la semaine", "Une garderie canine de temps en temps", "Des horaires réorganisés"] },
  alone: { icon: "clock", gap: "Les absences", ideas: ["Un proche ou un pet-sitter qui passe en journée", "Du télétravail certains jours", "Un apprentissage progressif de la solitude"] },
  living: { icon: "users", gap: "La cohabitation", ideas: ["Une première rencontre avec tout le foyer", "Une présentation progressive, avec le refuge"] },
  space: { icon: "home", gap: "L’accès à l’extérieur", ideas: ["Un extérieur sécurisé à proximité", "Des sorties plus longues, à prévoir avec le refuge"] },
  budget: { icon: "wallet", gap: "Le budget mensuel", ideas: ["Une mutuelle animale pour les imprévus", "Une estimation précise des frais avec le refuge"] },
  experience: { icon: "book", gap: "L’expérience", ideas: ["Quelques séances avec un éducateur", "Un accompagnement du refuge les premières semaines"] },
};

/** « Vous » et « besoin de l'animal », en mots, pour un critère. */
function describeCriterion(id: CriterionId, { needs }: Animal, answers: Answers): { you: string; need: string } {
  const has = (step: number, text: string) => (answers.steps.includes(step) && text ? text : "À renseigner");
  const known = (value: string | undefined) => value ?? "Non précisé";
  const refused = [needs.noCats && "sans chat", needs.noChildrenUnder8 && "enfants dès 8 ans"].filter(Boolean).join(", ");
  switch (id) {
    case "outing": return { you: has(2, `${duration(answers.outing)} par jour`), need: known(needs.outing === undefined ? undefined : `Environ ${duration(needs.outing)} par jour`) };
    case "alone": return { you: has(2, `${answers.absence} h d’absence`), need: known(needs.alone === undefined ? undefined : `Seul ${needs.alone} h au plus`) };
    case "living": return {
      you: has(3, `${answers.adults} adulte${answers.adults > 1 ? "s" : ""}, ${answers.kids ? `${answers.kids} enfant${answers.kids > 1 ? "s" : ""}` : "sans enfant"}`),
      need: refused ? `Foyer ${refused}` : known(needs.noCats === undefined || needs.noChildrenUnder8 === undefined ? undefined : "Chats et enfants acceptés"),
    };
    case "space": return { you: has(1, answers.outside.join(", ") || answers.housing), need: known(needs.outdoor === undefined ? undefined : needs.outdoor ? "Un extérieur clos" : "Appartement possible") };
    case "budget": return { you: has(5, `${answers.budget} € par mois`), need: known(needs.cost === undefined ? undefined : `Environ ${needs.cost} € par mois`) };
    case "experience": return { you: has(4, answers.experience), need: known(needs.experienced === undefined ? undefined : needs.experienced ? "Une personne expérimentée" : "Débutant accepté") };
  }
}

const verdict = (value: number | null): { tone: Tone; label: string } =>
  value === null ? { tone: "gris", label: "À préciser" } : value < DISCUSS_BELOW ? { tone: "beurre", label: "À discuter" } : { tone: "sauge", label: "Ça colle" };

const confidence = ({ known, criteria }: Compatibility) => `établi sur ${known} critère${known > 1 ? "s" : ""} sur ${criteria.length}`;

/* ---------------------------------------------------------------- Rencontres */

export function Meetings({ animals }: { animals: Animal[] }) {
  const answers = useStore(answersStore);
  const { dismissed } = useStore(activityStore);
  const prefs = useStore(prefsStore);
  const [now] = useState(() => Date.now());
  const [chosenMode, setMode] = useState<string | null>(null);
  const [sort, setSort] = useState("Compatibilité");
  const [index, setIndex] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const [kinds, setKinds] = useState<string[]>([]);

  const mode = chosenMode ?? (prefs.calm ? "liste" : "une");
  const allKinds = [...new Set(animals.map((animal) => animal.kind))];
  const list = rank(animals, answers, mode === "liste" ? sort : "Envies")
    .filter((animal) => (dismissed[animal.id] ?? 0) < now)
    .filter((animal) => !kinds.length || kinds.includes(animal.kind));
  const current = list.length ? list[index % list.length] : undefined;

  return (
    <AdopterShell
      tab="rencontres"
      header={<button type="button" className="link min-h-11" onClick={() => setFilterOpen(true)}>Filtres{kinds.length > 0 && ` (${kinds.length})`}</button>}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={`title ${mode === "une" ? "sr-only lg:not-sr-only" : ""}`}>{mode === "liste" ? "Vos rencontres en liste" : "Vos rencontres"}</h1>
          <p className="lead mt-1 !text-[0.9375rem]">
            {mode === "une" && current ? `Rencontre ${(index % list.length) + 1} sur ${list.length}` : `${list.length} ${list.length > 1 ? "animaux compatibles" : "animal compatible"}${mode === "liste" ? `, triés par ${sort.toLowerCase()}. Sans geste de glissement, lisible par lecteur d’écran.` : ""}`}
          </p>
        </div>
        <Segmented
          legend="Affichage" hideLegend value={mode} onChange={setMode} className="w-full sm:w-auto"
          options={[{ value: "une", label: "Une par une", icon: "cards" }, { value: "cartes", label: "Cartes", icon: "grid" }, { value: "liste", label: "Liste", icon: "list" }]}
        />
      </div>

      {!current && (
        <div className="card flex flex-col items-start gap-4">
          <h2 className="text-xl">Aucune rencontre pour le moment</h2>
          <p className="lead">Élargissez vos filtres, ou réaffichez les animaux que vous avez écartés.</p>
          <button type="button" className="btn btn-soft" onClick={() => { setKinds([]); activityStore.set({ dismissed: {} }); }}>Tout réafficher</button>
        </div>
      )}
      {current && mode === "une" && <OneByOne key={current.id} animal={current} onNext={() => setIndex(index + 1)} />}
      {current && mode === "cartes" && <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{list.map((animal) => <li key={animal.id}><AnimalCard animal={animal} /></li>)}</ul>}
      {current && mode === "liste" && <AnimalList list={list} sort={sort} setSort={setSort} />}

      <Modal open={filterOpen} onOpenChange={setFilterOpen} title="Filtrer les rencontres">
        <Chips legend="Espèces" hint="Sans choix, toutes les espèces sont affichées." options={allKinds} value={kinds} onChange={(next) => { setKinds(next); setIndex(0); }} />
        {Object.keys(dismissed).length > 0 && <button type="button" className="btn btn-soft" onClick={() => activityStore.set({ dismissed: {} })}>Réafficher les animaux écartés</button>}
        <button type="button" className="btn btn-main" onClick={() => setFilterOpen(false)}>Voir {list.length} {list.length > 1 ? "rencontres" : "rencontre"}</button>
      </Modal>
    </AdopterShell>
  );
}

function OneByOne({ animal, onNext }: { animal: Animal; onNext: () => void }) {
  const gap = useGap(animal);
  const prefs = useStore(prefsStore);
  const reduced = useReducedMotion() || prefs.calm;

  function onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (event.altKey || event.ctrlKey || event.metaKey || target.closest("input, textarea")) return;
    const path = { ArrowLeft: "renoncer", ArrowUp: "parrainer", ArrowRight: "demande" }[event.key];
    if (!path) return;
    event.preventDefault();
    go(`${path}/${animal.id}`);
  }

  return (
    <motion.section
      aria-label={title(animal)} tabIndex={0} onKeyDown={onKeyDown}
      className="flex flex-col gap-4 rounded-[1.75rem]"
      drag={reduced ? false : "x"} dragSnapToOrigin dragElastic={0.4} dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => { if (info.offset.x < -120) go(`renoncer/${animal.id}`); else if (info.offset.x > 120) go(`demande/${animal.id}`); }}
    >
      <div className="grid gap-4 rounded-[1.75rem] border border-trait bg-white p-[1.125rem] shadow-[0_10px_30px_-6px_#2b283812] lg:grid-cols-[4fr_5fr] lg:gap-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="flex items-center gap-3.5 self-start lg:flex-col lg:items-stretch lg:rounded-[1.5rem] lg:border lg:border-trait lg:bg-white lg:p-5">
          <Illustration label={animal.name} mini className="!size-24 lg:!hidden" />
          <Illustration label={animal.name} className="!hidden lg:!flex lg:h-80" />
          <div className="flex min-w-0 flex-col gap-1 lg:gap-3">
            <h2 className="text-[1.625rem] lg:text-3xl">{title(animal)}</h2>
            <p className="hint">{animal.description}<br />{animal.shelter}{animal.distance ? ` · ${animal.distance} km` : ""}</p>
            {animal.quote && <p className="hidden italic lg:block">« {animal.quote.slice(0, 160)}{animal.quote.length > 160 ? "…" : ""} »</p>}
            <a href={`#/fiche/${animal.id}`} className="link hidden lg:block">Voir sa fiche complète →</a>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {animal.facts.length > 0 && <Facts facts={[...animal.facts.slice(1, 2), animal.facts[3], animal.facts[5]]} />}
          <Character animal={animal} />
          {gap?.short && <Callout tone="beurre" title="À discuter : le temps de sortie"><p>Vous : {gap.you} · {animal.name} : {gap.need}</p></Callout>}
          <Pills tags={animal.traits} />
          <a href={`#/fiche/${animal.id}`} className="link lg:hidden">Voir sa fiche complète →</a>
          <div className="hidden lg:block"><MeetingActions animal={animal} onNext={onNext} /></div>
        </div>
      </div>
      <div className="lg:hidden"><MeetingActions animal={animal} onNext={onNext} /></div>
      <p className="hint text-center lg:text-left">{reduced ? "" : "Glissez la carte ou utilisez les boutons · "}Clavier, carte sélectionnée : ← Pas pour moi · ↑ Parrainer · → Le rencontrer</p>
    </motion.section>
  );
}

function MeetingActions({ animal, onNext }: { animal: Animal; onNext: () => void }) {
  const small = "flex w-[5.25rem] flex-col items-center justify-center gap-1 rounded-[1.125rem] px-2 py-3 text-xs font-semibold text-center";
  return (
    <div className="flex flex-wrap items-stretch gap-2.5">
      <a href={`#/renoncer/${animal.id}`} className={`${small} border border-contour bg-white`}><Icon name="x" />Pas pour moi</a>
      <a href={`#/parrainer/${animal.id}`} className={`${small} tinted tone-myrtille`}><Icon name="gift" />Parrainer</a>
      <a href={`#/demande/${animal.id}`} className="btn btn-main flex-1 !px-4 lg:flex-none">Le rencontrer</a>
      <button type="button" className="btn btn-text w-full lg:w-auto" onClick={onNext}>Voir l’animal suivant</button>
    </div>
  );
}

function Facts({ facts }: { facts: Animal["facts"] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 lg:grid-cols-3">
      {facts.map((fact) => (
        <li key={fact.label} className="flex flex-col items-center gap-1.5 rounded-2xl border border-trait bg-white px-2 py-3 text-center">
          <IconTile icon={fact.icon} tone={fact.tone} size={32} />
          <span className="text-sm font-bold">{fact.value}</span>
          <span className="hint !text-xs">{fact.label}</span>
        </li>
      ))}
    </ul>
  );
}

function Character({ animal, heading = "Son caractère", as: Title = "h3" }: { animal: Animal; heading?: string; as?: "h2" | "h3" }) {
  return (
    <section className="lg:card" aria-label={heading}>
      <Title className="display mb-3 text-xl">{heading}</Title>
      {animal.gauges.length ? <ul className="flex flex-col gap-3.5">{animal.gauges.map((gauge) => <Gauge key={gauge.label} gauge={gauge} />)}</ul> : <p className="hint">Le refuge n’a pas encore précisé son caractère. Vous pourrez lui poser la question dans votre demande.</p>}
    </section>
  );
}

function ScorePills({ animal }: { animal: Animal }) {
  const result = compatibility(animal.needs, useStore(answersStore));
  const gap = mainGap(result);
  return (
    <span className="flex flex-wrap gap-1.5">
      {result.score !== null ? <Pill tone={result.score < DISCUSS_BELOW ? "beurre" : "sauge"}>{result.score} %</Pill> : <Pill tone="gris">Repère à venir</Pill>}
      {result.score !== null && gap && <Pill tone="beurre">{gap.label} à discuter</Pill>}
      {animal.tags.map((tag) => <Pill key={tag.label} tone={tag.tone}>{tag.label}</Pill>)}
    </span>
  );
}

function AnimalList({ list, sort, setSort }: { list: Animal[]; sort: string; setSort: (sort: string) => void }) {
  const known = (value?: number) => (value ? `${value} sur 5` : "Non précisé");
  return (
    <>
      <Segmented legend="Trier par" hideLegend options={same("Compatibilité", "Distance", "Attente")} value={sort} onChange={setSort} className="lg:max-w-md" />
      <ul className="flex flex-col gap-3 lg:hidden">
        {list.map((animal) => (
          <li key={animal.id}>
            <a href={`#/fiche/${animal.id}`} className="card flex items-center gap-3 !p-3">
              <Illustration label={animal.name} mini />
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                {animal.waiting && <Pill tone="peche">Attend depuis {animal.waiting} mois</Pill>}
                <span className="font-bold">{title(animal)}</span>
                <span className="hint">{animal.place}</span>
                {animal.energy && animal.alone && (
                  <span className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    Énergie<span className="sr-only"> {known(animal.energy)}</span><Level compact value={animal.energy} tone="peche" />
                    Seul<span className="sr-only"> {known(animal.alone)}</span><Level compact value={animal.alone} tone="sauge" />
                  </span>
                )}
                <ScorePills animal={animal} />
              </span>
              <span className="text-discret"><Icon name="right" /></span>
            </a>
          </li>
        ))}
      </ul>
      <div className="card hidden !p-0 lg:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Animaux compatibles, triés par {sort.toLowerCase()}</caption>
          <thead><tr className="bg-creux text-[0.8125rem] text-texte">{["Animal", "Espèce et lieu", "Énergie", "Seul", "Compatibilité"].map((head) => <th key={head} scope="col" className="px-5 py-3 font-semibold first:rounded-tl-3xl last:rounded-tr-3xl">{head}</th>)}</tr></thead>
          <tbody>
            {list.map((animal) => (
              <tr key={animal.id} className="border-t border-trait">
                <th scope="row" className="px-5 py-3">
                  <a href={`#/fiche/${animal.id}`} className="flex items-center gap-3 text-base font-bold hover:underline">
                    <Illustration label={animal.name} mini className="!size-12" />
                    <span className="flex flex-col items-start gap-1">{title(animal)}{animal.waiting && <Pill tone="peche">Attend depuis {animal.waiting} mois</Pill>}</span>
                  </a>
                </th>
                <td className="px-5 py-3 text-texte">{animal.place}</td>
                <td className="px-5 py-3"><span className={animal.energy ? "sr-only" : "text-discret"}>{known(animal.energy)}</span>{animal.energy && <Level compact value={animal.energy} tone="peche" />}</td>
                <td className="px-5 py-3"><span className={animal.alone ? "sr-only" : "text-discret"}>{known(animal.alone)}</span>{animal.alone && <Level compact value={animal.alone} tone="sauge" />}</td>
                <td className="px-5 py-3"><ScorePills animal={animal} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint text-center">Chaque pourcentage est indicatif : l’écart principal est toujours expliqué sur la fiche.</p>
    </>
  );
}

export function Favorites({ animals }: { animals: Animal[] }) {
  const { favorites } = useStore(activityStore);
  const list = animals.filter((animal) => favorites.includes(animal.id));
  return (
    <AdopterShell tab="favoris">
      <h1 className="title">Mes favoris</h1>
      {list.length ? <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{list.map((animal) => <li key={animal.id}><AnimalCard animal={animal} /></li>)}</ul> : (
        <div className="card flex flex-col items-start gap-4">
          <p className="lead">Vous n’avez pas encore de favori. Ajoutez-en depuis la fiche d’un animal.</p>
          <a href="#/rencontres" className="btn btn-main">Voir mes rencontres</a>
        </div>
      )}
    </AdopterShell>
  );
}

/* --------------------------------------------------------------------- Fiche */

function ReadAloud({ animal }: { animal: Animal }) {
  const [reading, setReading] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function toggle() {
    window.speechSynthesis.cancel();
    if (reading) return setReading(false);
    const text = [title(animal), animal.description, animal.shelter, animal.quote, ...(animal.story?.text ?? []), ...animal.gauges.map((gauge) => `${gauge.label} : ${gauge.text}`), ...animal.living.map((item) => `${item.label} : ${item.value}`)].filter(Boolean).join(". ");
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "fr-FR";
    speech.onend = () => setReading(false);
    window.speechSynthesis.speak(speech);
    setReading(true);
  }
  return <button type="button" className="btn btn-soft self-start" aria-pressed={reading} onClick={toggle}>{reading ? "Arrêter la lecture" : "Écouter la fiche"}</button>;
}

/** Le passé de l'animal, raconté à la première personne par le refuge. */
function Story({ animal }: { animal: Animal }) {
  const { story } = animal;
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="mon-histoire">
      <div className="flex items-center gap-3"><IconTile icon="book" tone="peche" size={36} /><h2 id="mon-histoire" className="text-xl">Mon histoire</h2></div>
      {story ? (
        <>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2.5">
            {[["Au refuge depuis", story.since], ["Pourquoi je suis là", story.why]].filter(([, value]) => value).map(([label, value]) => <div key={label} className="rounded-2xl bg-creme p-3"><dt className="eyebrow !text-discret">{label}</dt><dd className="text-sm font-bold">{value}</dd></div>)}
          </dl>
          {story.text.map((paragraph) => <p key={paragraph} className="leading-relaxed">{paragraph}</p>)}
          <p className="hint">Raconté par l’équipe du refuge, à partir de ce qu’elle sait {de(animal.name)}.</p>
        </>
      ) : <p className="hint">Le refuge n’a pas encore raconté son histoire. Vous pourrez lui poser la question dans votre demande.</p>}
    </section>
  );
}

export function AnimalSheet({ animal }: { animal: Animal }) {
  const answers = useStore(answersStore);
  const prefs = useStore(prefsStore);
  const result = compatibility(animal.needs, answers);
  const compare = Object.keys(animal.needs).length ? result.criteria.map((item) => ({ ...item, ...describeCriterion(item.id, animal, answers) })) : [];

  return (
    <AdopterShell tab="rencontres" sub>
      <Back href="#/rencontres">Rencontres</Back>
      <div className="grid gap-5 lg:grid-cols-[4fr_5fr] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-4">
          <Illustration label={animal.name} className="h-50 lg:h-80" />
          <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="title">{title(animal)}</h1><Pill tone="sauge">Disponible</Pill></div>
          <p className="hint">{animal.description} · {animal.shelter}</p>
          {animal.quote && <p className="italic leading-relaxed">« {animal.quote} »</p>}
          <div className="flex flex-wrap gap-2"><FavoriteButton animal={animal} />{prefs.voice && <ReadAloud animal={animal} />}</div>
          {animal.facts.length > 0 && <Facts facts={animal.facts} />}
          {!animal.facts.length && <Pills tags={animal.traits} />}
          <Story animal={animal} />
        </div>
        <div className="flex flex-col gap-5">
          <div className="card lg:!border-0 lg:!bg-transparent lg:!p-0"><Character animal={animal} heading="Mon caractère" as="h2" /></div>
          {animal.living.length > 0 && (
            <section className="card"><h2 className="mb-3 text-xl">Ma vie avec les autres</h2>
              <ul className="flex flex-col gap-3">{animal.living.map((item) => <li key={item.label} className="flex items-center gap-3 font-medium"><IconTile icon={item.icon} tone={item.tone} size={36} /><span className="flex-1">{item.label}</span><Pill tone={item.tone}>{item.value}</Pill></li>)}</ul>
            </section>
          )}
          {compare.length > 0 && (
            <section className="card flex flex-col gap-3">
              <h2 className="flex flex-wrap items-baseline justify-between gap-2 text-xl">Vous et {animal.name}{result.score !== null && <span className="font-sans text-sm tracking-normal text-sauge">{result.score} % · indicatif</span>}</h2>
              {!answers.steps.length ? <p className="hint">Répondez au <a href="#/questionnaire" className="link !text-[0.8125rem] underline">questionnaire de vie</a> pour comparer avec votre quotidien.</p> : <p className="hint">{result.blocked ? "Un critère éliminatoire du refuge n’est pas respecté : aucun pourcentage n’est donné." : result.score === null ? "Trop peu de critères sont renseignés pour donner un pourcentage." : `Repère ${confidence(result)}.`}</p>}
              {compare.map((item) => (
                <div key={item.id} className="rounded-2xl bg-creme p-3.5">
                  <p className="flex justify-between gap-3 font-bold">{item.label}<Pill tone={verdict(item.value).tone}>{verdict(item.value).label}</Pill></p>
                  <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="eyebrow !text-discret">Vous</dt><dd>{item.you}</dd></div>
                    <div><dt className="eyebrow !text-discret">{animal.name}</dt><dd>{item.need}</dd></div>
                  </dl>
                </div>
              ))}
              <a href={`#/repere/${animal.id}`} className="link">Comprendre ce repère →</a>
            </section>
          )}
          <Callout tone="sauge" icon="chat" title="Le refuge vous accompagne"><p>{animal.shelter}. Réponse habituelle sous 3 jours.</p></Callout>
        </div>
      </div>
      <div className="actions">
        <a href={`#/demande/${animal.id}`} className="btn btn-main">Je veux le rencontrer</a>
        <a href={`#/parrainer/${animal.id}`} className="btn btn-soft">Je le parraine</a>
        <a href={`#/renoncer/${animal.id}`} className="btn btn-text">Pas pour moi</a>
      </div>
    </AdopterShell>
  );
}

export function Explain({ animal }: { animal: Animal }) {
  const answers = useStore(answersStore);
  const result = compatibility(animal.needs, answers);
  const gap = mainGap(result);
  if (result.score === null) {
    const missing = answers.steps.length < 5;
    return (
      <AdopterShell tab="rencontres" sub>
        <Back href={`#/fiche/${animal.id}`}>Fiche {de(animal.name)}</Back>
        <Heading eyebrow="Comprendre le repère" title={`Pas de pourcentage pour ${animal.name}`}>
          {result.blocked ? "Un critère éliminatoire fixé par le refuge n’est pas respecté : la présence d’un chat ou d’un enfant de moins de 8 ans. Le refuge peut vous en dire plus."
            : missing ? "Complétez votre questionnaire de vie : le repère compare votre quotidien aux besoins de l’animal."
              : "Le refuge n’a pas encore renseigné assez de besoins. Vous pouvez lui poser vos questions dans votre demande."}
        </Heading>
        <div className="actions">{missing && !result.blocked ? <a href="#/questionnaire" className="btn btn-main">Compléter mon questionnaire</a> : <a href={`#/demande/${animal.id}`} className="btn btn-main">Demander une rencontre</a>}</div>
      </AdopterShell>
    );
  }
  const main = gap && describeCriterion(gap.id, animal, answers);
  return (
    <AdopterShell tab="rencontres" sub>
      <Back href={`#/fiche/${animal.id}`}>Fiche {de(animal.name)}</Back>
      <Heading eyebrow="Comprendre le repère" title={`Pourquoi ${result.score} % avec ${animal.name} ?`}>On vous montre l’écart avant le chiffre. Le pourcentage est indicatif, {confidence(result)} : le refuge garde la décision.</Heading>
      <div className="grid gap-5 lg:grid-cols-[4fr_5fr] lg:items-start lg:gap-8">
        {gap && main ? (
          <section className="flex flex-col gap-3 rounded-3xl bg-beurre-doux p-5">
            <p className="eyebrow !text-beurre">L’écart principal</p>
            <h2 className="text-2xl text-beurre">{criterionLook[gap.id].gap}</h2>
            <dl className="grid grid-cols-2 gap-2.5">
              {[["Vous", main.you], [animal.name, main.need]].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-3"><dt className="eyebrow !text-discret">{label}</dt><dd className="text-sm font-bold">{value}</dd></div>)}
            </dl>
            <h3 className="font-bold">Quelques pistes</h3>
            <ul className="flex flex-col gap-2.5 text-[0.9375rem]">
              {criterionLook[gap.id].ideas.map((item) => <li key={item} className="flex gap-2.5"><span className="text-sauge"><Icon name="check" size={18} /></span>{item}</li>)}
            </ul>
          </section>
        ) : <Callout tone="sauge" title="Aucun écart important"><p>Les besoins renseignés par le refuge correspondent à votre quotidien. La rencontre dira le reste.</p></Callout>}
        <div className="flex flex-col gap-5">
          <section className="card"><h2 className="mb-3 text-xl">Critère par critère</h2>
            <ul className="flex flex-col gap-3.5">
              {result.criteria.map((item) => {
                const { tone, label } = verdict(item.value);
                return (
                  <li key={item.id} className="flex flex-col gap-2">
                    <span className="flex flex-wrap items-center gap-3"><IconTile icon={criterionLook[item.id].icon} tone={tone} size={32} /><span className="flex-1 font-semibold leading-tight">{item.label}<span className="hint block !text-xs font-normal">Poids {item.weight}{item.id === "living" ? " · éliminatoire" : ""}{item.value !== null ? ` · ${item.value} %` : " · hors calcul"}</span></span><Pill tone={tone}>{label}</Pill></span>
                    <Bar value={item.value ?? 0} tone={tone} />
                  </li>
                );
              })}
            </ul>
          </section>
          <Callout tone="ciel" title="Comment c’est calculé"><p>Moyenne des critères, selon leur poids. Un critère inconnu sort du calcul. Un critère éliminatoire non respecté masque l’animal dans vos rencontres.</p></Callout>
        </div>
      </div>
      <div className="actions">
        <a href={`#/demande/${animal.id}`} className="btn btn-main">{gap ? "Je peux couvrir cet écart" : "Je veux le rencontrer"}</a>
        <a href={`#/renoncer/${animal.id}`} className="btn btn-text">Ce n’est pas pour moi aujourd’hui</a>
      </div>
    </AdopterShell>
  );
}

export function Decline({ animal }: { animal: Animal }) {
  const { dismissed } = useStore(activityStore);
  const [reasons, setReasons] = useState<string[]>([]);
  const [again, setAgain] = useState(true);
  function confirm() {
    const days = again ? 30 : 3650;
    activityStore.set({ dismissed: { ...dismissed, [animal.id]: Date.now() + days * 24 * 60 * 60 * 1000 } });
    go("rencontres");
  }
  return (
    <AdopterShell tab="rencontres" className="lg:!max-w-[48rem]" sub>
      <Back href={`#/fiche/${animal.id}`}>Fiche {de(animal.name)}</Back>
      <Heading eyebrow="Pas pour moi aujourd’hui" title={`Renoncer, c’est aussi prendre soin ${de(animal.name)}.`}>Ce n’est pas un échec : vous respectez ses besoins et les vôtres. {animal.name} ne vous sera plus proposé pendant 30 jours, et le refuge n’en saura rien.</Heading>
      <Chips legend="Vous voulez nous dire pourquoi ?" hint="Facultatif. Votre réponse reste sur cet appareil." exclusive="Je préfère ne pas dire" options={["Le rythme ne colle pas", "Trop loin", "Pas le bon moment", "Une autre espèce", "Je préfère ne pas dire"]} value={reasons} onChange={setReasons} />
      <Switch label={`Me reproposer ${animal.name} après 30 jours`} detail="Par exemple s’il apprend à rester seul plus longtemps." checked={again} onChange={setAgain} />
      <h2 className="text-xl">Et maintenant ?</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Row boxed icon="gift" tone="myrtille" title="Le parrainer" detail={`Aider ${animal.name} sans l’adopter, dès 5 € par mois.`} href={`#/parrainer/${animal.id}`} />
        <Row boxed icon="moon" tone="ciel" title="Voir d’autres animaux" detail="La liste complète, triée selon vos besoins." href="#/rencontres" />
      </div>
      <div className="actions">
        <button type="button" className="btn btn-main" onClick={confirm}>Continuer mes rencontres</button>
        <a href={`#/fiche/${animal.id}`} className="btn btn-text">Annuler</a>
      </div>
    </AdopterShell>
  );
}

/* ------------------------------------------------------------------- Demande */

export function Request({ animal }: { animal: Animal }) {
  const answers = useStore(answersStore);
  const gap = useGap(animal);
  const [solution, setSolution] = useState("");
  const [place, setPlace] = useState("Au refuge");
  const [slots, setSlots] = useState<string[]>([]);
  const [note, setNote] = useState(answers.note);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (isDemo(animal.id)) return go("adoption");
    setPending(true);
    const message = [
      note.trim(),
      solution && `Écart sur les sorties : ${solution}`,
      `Rencontre : ${place}`,
      slots.length > 0 && `Disponibilités : ${slots.join(", ")}`,
      summaryForShelter(answers),
    ].filter(Boolean).join("\n\n").slice(0, 2000);
    const result = await sendJson("/api/applications", { animalId: animal.id, message, answers: toProfile(answers) });
    setPending(false);
    if (result.error) setError(result.error);
    else go("adoption");
  }

  return (
    <AdopterShell tab="rencontres" sub>
      <Back href={`#/fiche/${animal.id}`}>Fiche {de(animal.name)}</Back>
      <Heading eyebrow="Demande de rencontre" title={`Rencontrer ${animal.name}`} />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_25rem] lg:items-start lg:gap-10">
        <aside className="card flex flex-col gap-4 lg:order-2" aria-label="Récapitulatif">
          <div className="flex items-center gap-3"><Illustration label={animal.name} mini /><div><p className="display text-xl">{title(animal)}</p><p className="hint">{animal.shelter}</p></div></div>
          <p className="eyebrow !text-discret">Le refuge recevra</p>
          <ul className="flex flex-col gap-3 text-[0.9375rem]">
            {[["file", answers.done ? "Le résumé de votre questionnaire" : "Votre questionnaire, si vous le remplissez"], ...(gap?.short ? [["clock", "L’écart sur les sorties et votre solution"]] : []), ...(compatibility(animal.needs, answers).score !== null ? [["spark", "Votre repère de compatibilité, calculé par Pet’Match"]] : []), ["chat", "Votre message et vos disponibilités"]].map(([icon, label]) => <li key={icon} className="flex items-center gap-3"><IconTile icon={icon} tone="sauge" size={32} />{label}</li>)}
          </ul>
          {!answers.done && <a href="#/questionnaire" className="link">Remplir mon questionnaire d’abord</a>}
          <Callout tone="ciel" title="Réponse habituelle sous 3 jours"><p>Vous suivez l’avancement dans « Mon adoption ».</p></Callout>
        </aside>
        <div className="flex flex-col gap-6">
          {isDemo(animal.id) && <Callout tone="beurre" title={`${animal.name} est un animal d’exemple`}><p>Cette demande ne sera pas envoyée : elle sert à découvrir le parcours. Les animaux des refuges partenaires reçoivent, eux, une vraie demande.</p></Callout>}
          {gap?.short && <RadioCards legend="Comment couvrir l’écart sur les sorties ?" hint={`${animal.name} a besoin d’${gap.need} par jour. Vous : ${gap.you}.`} value={solution} onChange={setSolution} options={["Un promeneur certaines semaines", "Une garderie canine le mercredi", "Je réorganise mes horaires", "Je préfère en parler avec le refuge"].map((label) => ({ label }))} />}
          <Segmented legend={`Comment rencontrer ${animal.name} ?`} options={same("Au refuge", "En visio d’abord")} value={place} onChange={setPlace} />
          <Chips legend="Vos disponibilités" hint="Plusieurs réponses possibles." options={["Mer. après-midi", "Sam. matin", "Sam. après-midi", "Dim. matin", "En semaine après 18 h"]} value={slots} onChange={setSlots} />
          <TextArea label="Un mot pour le refuge" value={note} onChange={setNote} placeholder={`Ce qui vous touche chez ${animal.name}, votre quotidien…`} />
          <label className="flex items-start gap-3 text-[0.9375rem]"><input type="checkbox" className="check" required checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />Je comprends que le refuge reste décisionnaire et qu’un refus sera toujours expliqué.</label>
          <ErrorText>{error}</ErrorText>
          <div className="actions"><button type="submit" className="btn btn-main" disabled={pending}>{pending ? "Envoi en cours…" : isDemo(animal.id) ? "Continuer (exemple)" : "Envoyer ma demande"}</button></div>
        </div>
      </form>
    </AdopterShell>
  );
}

/* -------------------------------------------------------------- Mon adoption */

type Dossier = { id: string; animal_name: string; shelter_name: string | null; status: string; created_at: string };

function AdoptionTabs({ value }: { value: string }) {
  return <Segmented legend="Étape de mon adoption" hideLegend className="lg:max-w-md" options={[{ value: "adoption", label: "Ma demande" }, { value: "adoption/suivi", label: "Après l’adoption" }]} value={value} onChange={go} />;
}

export function Progress() {
  const activity = useStore(activityStore);
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    fetch("/api/applications").then((response) => (response.ok ? response.json() : [])).then(setDossiers).catch(() => undefined);
  }, []);
  const accepted = activity.meeting === "accepted";
  const timeline = [
    { label: "Demande envoyée", detail: "Lundi 7 décembre, 10 h 12", state: "done" },
    { label: "Lue par le refuge", detail: "Lundi 7 décembre, 14 h 40", state: "done" },
    { label: "Échange avec Sophie", detail: accepted ? "Terminé" : "En cours", state: accepted ? "done" : "now" },
    { label: "Rencontre avec Oslo", detail: `Samedi 12 décembre, 14 h (${accepted ? "confirmée" : "proposée"})`, state: accepted ? "now" : "next" },
    { label: "Décision du refuge", detail: "Après la rencontre", state: "next" },
  ];
  const checklist = ["Relire la fiche d’Oslo et ses besoins", "Lister vos questions (santé, habitudes, éducation)", "Prévoir 1 h sur place, une laisse n’est pas nécessaire", "Penser au trajet retour si l’adoption se fait le jour même"];

  return (
    <AdopterShell tab="adoption">
      <AdoptionTabs value="adoption" />
      {dossiers.length > 0 && (
        <section className="card"><h2 className="mb-3 text-xl">Mes demandes envoyées</h2>
          <ul className="divide-y divide-trait">{dossiers.map((dossier) => <li key={dossier.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="block font-bold">{dossier.animal_name}</span><span className="hint">{dossier.shelter_name ?? "Refuge partenaire"} · {new Date(dossier.created_at).toLocaleDateString("fr-FR")}</span></span><Pill tone={dossier.status === "refused" ? "peche" : dossier.status === "validated" ? "sauge" : "myrtille"}>{statusLabels[dossier.status] ?? dossier.status}</Pill></li>)}</ul>
        </section>
      )}
      <Example />
      {activity.meeting === "withdrawn" ? (
        <>
          <Heading eyebrow="Ma demande pour Oslo" title="Votre demande est retirée.">Le refuge est prévenu. Vous pouvez refaire une demande quand vous le souhaitez.</Heading>
          <div className="actions"><a href="#/rencontres" className="btn btn-main">Continuer mes rencontres</a><button type="button" className="btn btn-text" onClick={() => activityStore.set({ meeting: "" })}>Rétablir ma demande</button></div>
        </>
      ) : (
        <>
          <Heading eyebrow="Ma demande pour Oslo" title={accepted ? "Rendez-vous samedi avec Oslo." : "Sophie vous a répondu."}>{accepted ? "Samedi 12 décembre à 14 h, au refuge Les Pattes ouvertes." : "Elle propose une rencontre samedi 12 décembre à 14 h."}</Heading>
          <div className="grid gap-5 lg:grid-cols-[5fr_3fr] lg:items-start lg:gap-8">
            <div className="flex flex-col gap-5">
              <ol className="card">
                {timeline.map((item, index) => (
                  <li key={item.label} className="relative flex gap-3.5 pb-5 last:pb-0" aria-current={item.state === "now" ? "step" : undefined}>
                    {index < timeline.length - 1 && <span className={`absolute top-6 left-[0.6875rem] h-full w-0.5 ${item.state === "done" ? "bg-sauge" : "bg-contour"}`} aria-hidden="true" />}
                    <span className={`relative grid size-6 flex-none place-items-center rounded-full text-white ${item.state === "done" ? "bg-sauge" : item.state === "now" ? "bg-myrtille" : "border-2 border-contour bg-white"}`}>{item.state === "done" && <Icon name="check" size={14} />}</span>
                    <span><span className={`block font-bold ${item.state === "now" ? "text-myrtille" : item.state === "next" ? "text-discret" : ""}`}>{item.label}{item.state === "done" && <span className="sr-only"> : fait</span>}</span><span className="hint">{item.detail}</span></span>
                  </li>
                ))}
              </ol>
              <Callout tone="rose" icon="heart" title="Quelle que soit la réponse"><p>Un refus n’est jamais un jugement sur vous. Le refuge vous expliquera pourquoi, et d’autres rencontres vous attendent.</p></Callout>
            </div>
            <section className="card flex flex-col gap-3.5"><h2 className="text-xl">Préparer la rencontre</h2>
              {checklist.map((item) => {
                const checked = activity.prepared.includes(item);
                return <label key={item} className="tone-sauge flex items-start gap-3 text-[0.9375rem]"><input type="checkbox" className="check" checked={checked} onChange={() => activityStore.set({ prepared: checked ? activity.prepared.filter((value) => value !== item) : [...activity.prepared, item] })} /><span className={checked ? "text-discret" : ""}>{item}</span></label>;
              })}
            </section>
          </div>
          <div className="actions">
            <a href="#/messages/sophie" className="btn btn-main">Ouvrir la conversation</a>
            <button type="button" className="btn btn-text" onClick={() => setConfirm(true)}>Retirer ma demande</button>
          </div>
        </>
      )}
      <Modal open={confirm} onOpenChange={setConfirm} title="Retirer votre demande ?">
        <p className="lead">Le refuge sera prévenu et la rencontre proposée sera annulée.</p>
        <button type="button" className="btn btn-main" onClick={() => { activityStore.set({ meeting: "withdrawn" }); setConfirm(false); }}>Oui, retirer ma demande</button>
        <button type="button" className="btn btn-text" onClick={() => setConfirm(false)}>Garder ma demande</button>
      </Modal>
    </AdopterShell>
  );
}

const resources: Record<string, string[]> = {
  "Parler à l’éducatrice": ["Laissez un message à Sophie avec vos disponibilités : l’éducatrice vous rappelle sous 48 h. C’est gratuit."],
  "La règle des 3-3-3": ["3 jours : il décompresse. Il peut peu manger, se cacher ou beaucoup dormir.", "3 semaines : il prend ses repères et teste les règles de la maison.", "3 mois : il se sent chez lui et vous fait confiance."],
  "Apprendre la solitude en douceur": ["Commencez par quelques secondes derrière la porte, puis allongez peu à peu.", "Partez et revenez sans cérémonie, après une sortie.", "S’il aboie, revenez à une durée plus courte. Ne le grondez pas."],
  Documents: ["Les documents signés seront disponibles ici dès que le refuge les aura déposés."],
};

export function Followup() {
  const { report } = useStore(activityStore);
  const [mood, setMood] = useState("");
  const [topics, setTopics] = useState<string[]>([]);
  const [help, setHelp] = useState("");
  const stages = [
    { day: "J+3", name: "Premiers jours", detail: "Répondu le 15 décembre · « Il explore tout ! »", className: "tinted tone-sauge" },
    { day: "J+21", name: "Trois semaines", detail: report ? "Répondu, merci !" : "À remplir · 3 minutes", className: report ? "tinted tone-sauge" : "tinted tone-myrtille ring-2 ring-myrtille" },
    { day: "J+90", name: "Trois mois", detail: "Le 12 mars 2027", className: "bg-creux text-discret" },
  ];
  return (
    <AdopterShell tab="adoption">
      <AdoptionTabs value="adoption/suivi" />
      <Example />
      <p className="hint">Aperçu : ce suivi démarre le jour où l’adoption est signée (ici, le 12 décembre).</p>
      <div className="flex items-center gap-4"><Illustration label="Oslo" mini className="!size-18" /><div><p className="eyebrow">Mon adoption</p><h1 className="title !text-2xl lg:!text-4xl">Oslo est chez vous depuis 21 jours.</h1></div></div>
      <div className="grid gap-5 lg:grid-cols-[5fr_3fr] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-5">
          <section className="card"><h2 className="mb-3 text-xl">Votre suivi</h2>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] items-start gap-2">{stages.map((stage) => <li key={stage.day} className={`rounded-2xl p-3 ${stage.className}`}><span className="display block text-lg">{stage.day}</span><span className="block text-sm font-bold text-encre">{stage.name}</span><span className="hint block !text-xs">{stage.detail}</span></li>)}</ol>
          </section>
          <section className="card">
            {report ? <Status>Votre bilan est enregistré. Merci, il aide aussi les prochaines familles.</Status> : (
              <form className="flex flex-col gap-5" onSubmit={(event) => { event.preventDefault(); activityStore.set({ report: true }); }}>
                <p className="eyebrow">Bilan J+21 · 3 minutes</p>
                <fieldset><legend className="display mb-3 text-xl">Comment ça se passe avec Oslo ?</legend>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
                    {[["Difficile", "frown"], ["Mitigé", "meh"], ["Bien", "smile"]].map(([label, icon]) => <label key={label} className="choice flex-col !gap-1.5 !p-3 text-sm"><input type="radio" name="mood" required className="choice-input" checked={mood === label} onChange={() => setMood(label)} /><Icon name={icon} size={28} /><span className="choice-title">{label}</span></label>)}
                  </div>
                </fieldset>
                <Chips legend="Ce qui vous occupe en ce moment" exclusive="Tout va bien" options={["Il aboie quand je pars", "Propreté", "Sommeil", "Balades en laisse", "Alimentation", "Tout va bien"]} value={topics} onChange={setTopics} />
                {topics.includes("Il aboie quand je pars") && <Callout tone="beurre" title="C’est fréquent à trois semaines"><p>Beaucoup de chiens testent la solitude à ce moment-là. On vous propose un appel avec l’éducatrice sous 48 h.</p></Callout>}
                <button type="submit" className="btn btn-main">Envoyer mon bilan</button>
              </form>
            )}
          </section>
        </div>
        <div className="flex flex-col gap-5">
          <section className="card"><h2 className="mb-2 text-xl">Besoin d’aide ?</h2>
            <Row icon="phone" tone="sauge" title="Parler à l’éducatrice" detail="Rappel sous 48 h, gratuit" onClick={() => setHelp("Parler à l’éducatrice")} />
            <Row icon="chat" tone="myrtille" title="Écrire à Sophie" detail="Les Pattes ouvertes" href="#/messages/sophie" />
            <Row icon="book" tone="ciel" title="La règle des 3-3-3" detail="3 jours, 3 semaines, 3 mois : à quoi s’attendre" onClick={() => setHelp("La règle des 3-3-3")} />
            <Row icon="video" tone="peche" title="Apprendre la solitude en douceur" detail="Les étapes, à votre rythme" onClick={() => setHelp("Apprendre la solitude en douceur")} />
          </section>
          <section className="card"><h2 className="mb-2 text-xl">Mes documents</h2>
            <Row icon="file" tone="sauge" title="Certificat d’engagement" detail="Signé le 12 décembre" onClick={() => setHelp("Documents")} />
            <Row icon="file" tone="sauge" title="Contrat d’adoption" detail="Signé le 12 décembre" onClick={() => setHelp("Documents")} />
            <Row icon="file" tone="beurre" title="Changement I-CAD" detail="Transmis par le refuge" onClick={() => setHelp("Documents")} />
          </section>
        </div>
      </div>
      <Modal open={Boolean(help)} onOpenChange={() => setHelp("")} title={help || "Aide"}>
        {(resources[help] ?? []).map((line) => <p key={line} className="lead">{line}</p>)}
        {help === "Parler à l’éducatrice" && <a href="#/messages/sophie" className="btn btn-main">Écrire à Sophie</a>}
      </Modal>
    </AdopterShell>
  );
}

/* ------------------------------------------------------------------ Messages */

const conversations = [
  { id: "sophie", name: "Sophie", role: "Équipe adoptions · Les Pattes ouvertes", tone: "sauge" as Tone, time: "09:12", preview: "Je vous propose de le rencontrer samedi…" },
  { id: "ti-chien", name: "Ti Chien Solidarité", role: "Guadeloupe", tone: "ciel" as Tone, time: "Hier", preview: "Kalou est toujours disponible pour une visio." },
  { id: "moustaches", name: "Les Moustaches Solidaires", role: "Lyon 3e", tone: "peche" as Tone, time: "Lun.", preview: "Merci pour votre intérêt pour Moka." },
];

function Bubble({ mine, time, children }: { mine?: boolean; time?: string; children: ReactNode }) {
  return <li className={`max-w-[17rem] rounded-2xl p-3.5 text-[0.9375rem] leading-snug ${mine ? "self-end rounded-br-sm bg-myrtille text-white" : "self-start border border-trait bg-white"}`}><span className="sr-only">{mine ? "Vous : " : "Reçu : "}</span>{children}{time && <span className={`mt-1 block text-right text-xs ${mine ? "" : "text-discret"}`}>{time}</span>}</li>;
}

export function Messages({ id }: { id?: string }) {
  const { user } = useSession();
  const { meeting } = useStore(activityStore);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<Record<string, string[]>>({});
  const active = conversations.find((item) => item.id === id) ?? conversations[0];
  const sophie = active.id === "sophie";
  const mine = sent[active.id] ?? [];
  // Le titre principal est celui de la partie ouverte : la liste ou la conversation.
  const [ListTitle, PersonTitle] = id ? (["h2", "h1"] as const) : (["h1", "h2"] as const);

  const send = (text: string) => { if (text.trim()) setSent({ ...sent, [active.id]: [...mine, text.trim()] }); setDraft(""); };

  return (
    <AdopterShell tab="messages" className="!gap-0 lg:!max-w-none lg:!p-0" sub={Boolean(id)}>
      <div className="grid flex-1 lg:grid-cols-[21rem_1fr_20rem]">
        <section className={`flex-col gap-3 lg:flex lg:border-r lg:border-trait lg:bg-white lg:p-5 ${id ? "hidden" : "flex"}`} aria-label="Conversations">
          <ListTitle className="title lg:!text-3xl">Messages</ListTitle>
          <Example />
          <label className="relative block"><span className="sr-only">Rechercher une conversation</span><span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-discret"><Icon name="search" size={16} /></span><input type="search" className="field !pl-10 text-sm" placeholder="Rechercher" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <ul className="flex flex-col gap-1">
            {conversations.filter((item) => item.name.toLowerCase().includes(query.toLowerCase())).map((item) => (
              <li key={item.id}><a href={`#/messages/${item.id}`} aria-current={id && item.id === active.id ? "page" : undefined} className={`flex items-center gap-3 rounded-2xl p-3 ${item.id === active.id ? "lg:bg-myrtille-doux" : ""}`}><Avatar name={item.name} tone={item.tone} /><span className="min-w-0 flex-1"><span className="flex justify-between gap-2 text-[0.9375rem] font-bold">{item.name}<span className="hint font-normal">{item.time}</span></span><span className="hint block truncate">{item.preview}</span></span></a></li>
            ))}
          </ul>
        </section>
        <section className={`-mx-6 flex-col lg:mx-0 lg:flex ${id ? "flex" : "hidden"}`} aria-label={`Conversation avec ${active.name}`}>
          <div className="flex flex-wrap items-center gap-3 border-b border-trait bg-white px-6 py-3.5">
            <a href="#/messages" className="grid size-9 place-items-center lg:hidden" aria-label="Retour aux conversations"><Icon name="back" /></a>
            <Avatar name={active.name} tone={active.tone} />
            <div className="flex-1"><PersonTitle className="!font-sans text-base !tracking-normal">{active.name}</PersonTitle><p className="hint">{active.role}</p></div>
            {sophie && <a href="#/adoption" className="link lg:hidden">Suivi</a>}
            <button type="button" className="btn btn-soft !hidden !min-h-10 !px-4 !py-2 text-sm lg:!inline-flex" onClick={() => send("Seriez-vous disponible pour une visio ?")}><Icon name="video" size={16} />Proposer une visio</button>
          </div>
          <div role="log" aria-label="Messages échangés" tabIndex={0} className="flex min-h-80 flex-1 flex-col">
          <ol className="flex flex-col gap-3.5 px-6 py-5">
            {sophie ? (
              <>
                <li className="hint self-center font-medium">Lundi 7 décembre</li>
                <Bubble time="14:42">Bonjour{user ? ` ${user.name}` : ""} ! Merci pour votre demande, votre profil est très clair. Le promeneur deux fois par semaine nous semble une bonne idée pour Oslo.</Bubble>
                <Bubble mine time="15:05 · Lu">Merci Sophie ! Je peux aussi le déposer à la garderie le mercredi si besoin.</Bubble>
                <Bubble time="Aujourd’hui 09:12">Parfait. Je vous propose de le rencontrer samedi, il sera en forme après sa balade du matin 🙂</Bubble>
                <li className="flex max-w-[18rem] flex-col gap-2 self-start rounded-2xl bg-myrtille-doux p-4 text-[0.9375rem]">
                  <p className="flex items-center gap-2.5 font-bold text-myrtille"><Icon name="cal" />{meeting === "accepted" ? "Rencontre confirmée" : "Rencontre proposée"}</p>
                  <p>Samedi 12 décembre · 14 h<br />Refuge Les Pattes ouvertes, Bron</p>
                  {meeting !== "accepted" && <div className="flex flex-wrap gap-1"><button type="button" className="btn btn-main" onClick={() => { activityStore.set({ meeting: "accepted" }); send("Je confirme samedi à 14 h."); }}>Accepter</button><button type="button" className="btn btn-text" onClick={() => setDraft("Un autre créneau serait-il possible ? Je suis disponible ")}>Autre créneau</button></div>}
                </li>
              </>
            ) : <Bubble time={active.time}>{active.preview}</Bubble>}
            {mine.map((text, index) => <Bubble key={index} mine>{text}</Bubble>)}
          </ol>
          </div>
          <form className="flex flex-col gap-3 border-t border-trait bg-white px-4 py-3.5" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Réponses rapides">{["Merci !", "Une question sur sa santé", ...(sophie ? ["Je confirme samedi"] : [])].map((text) => <button key={text} type="button" className="pill tinted tone-myrtille min-h-8" onClick={() => setDraft(text)}>{text}</button>)}</div>
            <div className="flex items-center gap-2.5"><input type="text" aria-label={`Écrire à ${active.name}`} className="field !rounded-full" placeholder={`Écrire à ${active.name}…`} maxLength={1000} value={draft} onChange={(event) => setDraft(event.target.value)} /><button type="submit" className="grid size-12 flex-none place-items-center rounded-full bg-myrtille text-white" aria-label="Envoyer"><Icon name="send" /></button></div>
          </form>
        </section>
        <aside className="hidden flex-col gap-4 border-l border-trait bg-white p-6 lg:flex" aria-label="À propos de la demande">
          {sophie && <><p className="eyebrow !text-discret">À propos de la demande</p><Illustration label="Oslo" className="h-36" /><p className="display text-xl">Oslo, 4 ans</p><Pills tags={[{ label: "Échange en cours", tone: "myrtille" }, { label: "Rythme à discuter", tone: "beurre" }]} /><Callout tone="myrtille" icon="cal" title={meeting === "accepted" ? "Rencontre confirmée" : "Rencontre proposée"}><p>Samedi 12 décembre, 14 h, au refuge.</p></Callout><a href="#/adoption" className="link">Voir le suivi de ma demande →</a></>}
        </aside>
      </div>
    </AdopterShell>
  );
}

export function Avatar({ name, tone, size = "size-10" }: { name: string; tone: Tone; size?: string }) {
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return <span className={`tinted tone-${tone} ${size} grid flex-none place-items-center rounded-full text-sm font-bold`} aria-hidden="true">{initials}</span>;
}

/* -------------------------------------------------------------------- Profil */

export function Profile({ onInstall }: { onInstall: (() => void) | null }) {
  const { user, logout, refresh } = useSession();
  const prefs = useStore(prefsStore);
  const answers = useStore(answersStore);
  const activity = useStore(activityStore);
  const [dialog, setDialog] = useState<"" | "install" | "delete">("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  if (!user) return null;

  async function exportData() {
    setError("");
    try {
      const response = await fetch("/api/applications");
      if (!response.ok) throw new Error();
      const data = { compte: user, questionnaire: answers, activite: activity, preferences: prefs, demandes: await response.json() };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "petmatch-mes-donnees.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Vos données n’ont pas pu être récupérées. Réessayez plus tard.");
    }
  }

  async function remove(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    const result = await sendJson("/api/auth/me", { password }, "DELETE");
    setPending(false);
    setPassword("");
    if (result.error) return setError(result.error);
    answersStore.reset();
    activityStore.reset();
    await refresh();
    go("");
  }

  return (
    <AdopterShell tab="profil">
      <h1 className="title">Mon profil</h1>
      {!dialog && <ErrorText>{error}</ErrorText>}
      <div className="grid gap-5 lg:grid-cols-[3fr_5fr] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-5">
          <section className="card flex items-center gap-3.5" aria-label="Mon compte"><Avatar name={user.name} tone="sauge" size="size-14" /><div className="min-w-0"><p className="display text-xl">{user.name}</p><p className="hint break-all">{user.email}</p></div></section>
          <section className="card"><h2 className="mb-2 text-xl">Mon questionnaire de vie</h2>
            <Row icon="file" tone="myrtille" title={answers.done ? "Voir et modifier mes réponses" : "Remplir mon questionnaire"} detail="Joint à vos demandes" href={answers.done ? "#/questionnaire/bilan" : "#/questionnaire"} />
            <Row icon="gift" tone="peche" title="Mes parrainages" detail={activity.sponsorships.length ? `${activity.sponsorships.length} en cours` : "Aucun pour le moment"} href="#/parrainages" />
          </section>
          <section className="card"><h2 className="mb-2 text-xl">Application et données</h2>
            <Row icon="download" tone="myrtille" title="Installer Pet’Match sur cet appareil" detail="Accès en un geste, sans store" onClick={() => (onInstall ? onInstall() : setDialog("install"))} />
            <Row icon="wifi" tone="ciel" title="Fiches disponibles hors-ligne" detail="Les fiches déjà consultées restent lisibles" />
            <Row icon="lock" tone="sauge" title="Télécharger mes données" detail="Tout ce que nous savons de vous, dans un fichier" onClick={exportData} />
            <Row icon="trash" tone="peche" title="Supprimer mon compte" detail="Vos demandes en cours seront retirées" onClick={() => { setError(""); setDialog("delete"); }} />
          </section>
        </div>
        <div className="flex flex-col gap-5">
          <section className="card flex flex-col gap-3"><h2 className="text-xl">Confort et accessibilité</h2>
            <Segmented legend="Taille du texte" value={prefs.text} onChange={(text) => prefsStore.set({ text })} options={[{ value: "1", label: "A" }, { value: "2", label: "A+" }, { value: "3", label: "A++" }]} />
            <Switch label="Contraste renforcé" detail="Textes et bordures plus marqués." checked={prefs.contrast} onChange={(contrast) => prefsStore.set({ contrast })} />
            <Switch label="Lecture facilitée" detail="Plus d’espace entre les lettres, utile en cas de dyslexie." checked={prefs.reading} onChange={(reading) => prefsStore.set({ reading })} />
            <Switch label="Réduire les animations" detail="Les cartes ne glissent plus, la liste devient la vue par défaut." checked={prefs.calm} onChange={(calm) => prefsStore.set({ calm })} />
            <Switch label="Lire les fiches à voix haute" detail="Un bouton lecture apparaît sur chaque fiche." checked={prefs.voice} onChange={(voice) => prefsStore.set({ voice })} />
          </section>
          <section className="card flex flex-col gap-3"><h2 className="text-xl">Notifications</h2>
            <Switch label="Statut de mes demandes" detail="Lue, réponse, rendez-vous." checked={prefs.notifyRequests} onChange={(notifyRequests) => prefsStore.set({ notifyRequests })} />
            <Switch label="Messages des refuges" detail="Dès qu’un refuge vous écrit." checked={prefs.notifyMessages} onChange={(notifyMessages) => prefsStore.set({ notifyMessages })} />
            <Switch label="Rappels de suivi" detail="J+3, J+21, J+90 après une adoption." checked={prefs.notifyFollowup} onChange={(notifyFollowup) => prefsStore.set({ notifyFollowup })} />
          </section>
        </div>
      </div>
      <button type="button" className="btn btn-text self-start" onClick={async () => setError((await logout()) ?? "")}>Se déconnecter</button>
      <Modal open={dialog === "install"} onOpenChange={() => setDialog("")} title="Installer Pet’Match">
        <p className="lead">Sur iPhone ou iPad : bouton Partager, puis « Sur l’écran d’accueil ».</p>
        <p className="lead">Sur Android ou ordinateur : menu du navigateur, puis « Installer l’application ».</p>
      </Modal>
      <Modal open={dialog === "delete"} onOpenChange={() => { setDialog(""); setError(""); setPassword(""); }} title="Supprimer mon compte ?">
        <form onSubmit={remove} className="flex flex-col gap-4">
          <p className="lead">Votre compte et toutes vos demandes seront effacés définitivement. Cette action ne peut pas être annulée.</p>
          <label className="font-semibold">Confirmez avec votre mot de passe<input type="password" autoComplete="current-password" required maxLength={128} className="field mt-2 font-normal" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <ErrorText>{error}</ErrorText>
          <button type="submit" className="btn tinted tone-peche" disabled={pending}>{pending ? "Suppression…" : "Supprimer définitivement"}</button>
        </form>
      </Modal>
    </AdopterShell>
  );
}
