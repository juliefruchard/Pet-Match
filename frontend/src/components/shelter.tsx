"use client";

import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Avatar } from "./adopter";
import { DISCUSS_BELOW, NEED_LIMITS, type Needs, readNeeds } from "@/lib/compatibility";
import { sendJson } from "./api";
import { duration, type Tone } from "./data";
import { Back, Bar, Callout, ErrorText, Example, Heading, Icon, IconTile, Illustration, Logo, Modal, Pill, Pills, Row, Slider, Status, statusLabels, TextArea, useSession } from "./ui";

const sections = [
  { id: "", label: "Tableau de bord", short: "Accueil", icon: "grid" },
  { id: "animaux", label: "Animaux", short: "Animaux", icon: "paw" },
  { id: "candidatures", label: "Candidatures", short: "Candidatures", icon: "inbox" },
  { id: "agenda", label: "Agenda", short: "Agenda", icon: "cal" },
  { id: "familles", label: "Familles d’accueil", icon: "home" },
  { id: "suivi", label: "Suivi post-adoption", icon: "heart" },
  { id: "parrainages", label: "Parrainages", icon: "gift" },
  { id: "parametres", label: "Paramètres", icon: "gear" },
];
const path = (id: string) => `#/refuge${id ? `/${id}` : ""}`;

export const shelterTitle = (section = "") => (section === "plus" ? "Plus" : sections.find((item) => item.id === section)?.label ?? "Espace refuge");

function ShelterShell({ section, children }: { section: string; children: ReactNode }) {
  const { user } = useSession();
  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[16.5rem_1fr]">
      <header className="flex items-center justify-between gap-3 px-6 py-4 lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:items-stretch lg:justify-start lg:overflow-y-auto lg:border-r lg:border-trait lg:bg-white lg:px-4 lg:py-7">
        <Logo href="#/refuge" />
        <span className="flex lg:mt-1"><Pill tone="sauge">Espace refuge</Pill></span>
        <nav aria-label="Navigation refuge" className="mt-4 hidden flex-col gap-0.5 lg:flex">
          {sections.map((item) => <a key={item.id} href={path(item.id)} className="side-link" aria-current={item.id === section ? "page" : undefined}><Icon name={item.icon} size={18} /><span className="flex-1">{item.label}</span>{item.id === "candidatures" && <span className="pill tinted tone-myrtille !text-xs">6<span className="sr-only"> à traiter</span></span>}</a>)}
        </nav>
        <div className="mt-auto hidden items-center gap-2.5 lg:flex"><Avatar name={user?.name ?? "Refuge"} tone="sauge" /><p className="text-sm font-bold">{user?.name}<span className="hint block font-normal">Équipe du refuge</span></p></div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto flex w-full max-w-[74rem] flex-1 flex-col gap-5 px-6 pt-1 pb-2 lg:gap-6 lg:px-12 lg:py-9">{children}</main>
      <nav aria-label="Navigation refuge" className="sticky bottom-0 z-10 flex gap-1 border-t border-trait bg-white px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        {[...sections.slice(0, 4), { id: "plus", short: "Plus", icon: "list" }].map((item) => {
          const current = item.id === section || (item.id === "plus" && sections.slice(4).some((other) => other.id === section));
          return <a key={item.id} href={path(item.id)} className="tab" aria-current={current ? "page" : undefined}><Icon name={item.icon} size={22} />{item.short}</a>;
        })}
      </nav>
    </div>
  );
}

const priorities: Array<{ name: string; detail: string; tag: string; tone: Tone; score: number; avatar: Tone }> = [
  { name: "Camille M.", detail: "pour Oslo", tag: "Sortie à discuter", tone: "beurre", score: 89, avatar: "myrtille" },
  { name: "Karim B.", detail: "pour Pistache et Noisette", tag: "Dossier complet", tone: "sauge", score: 84, avatar: "ciel" },
  { name: "Gérard L.", detail: "pour Moka · rappel demandé", tag: "Dossier complet", tone: "sauge", score: 91, avatar: "sauge" },
  { name: "Inès D.", detail: "pour Nala", tag: "Solitude à discuter", tone: "beurre", score: 72, avatar: "peche" },
];

function Dashboard() {
  const { user } = useSession();
  const metrics: Array<{ value: number; label: string; short: string; detail: string; icon: string; tone: Tone }> = [
    { value: 6, label: "Candidatures à traiter", short: "À traiter", detail: "2 depuis plus de 3 jours", icon: "inbox", tone: "myrtille" },
    { value: 3, label: "Rencontres cette semaine", short: "Rencontres", detail: "Samedi 14 h · Oslo", icon: "cal", tone: "sauge" },
    { value: 2, label: "Suivis à relancer", short: "Suivis à relancer", detail: "J+21 de Nala et Moka", icon: "heart", tone: "beurre" },
    { value: 9, label: "En attente depuis 6 mois +", short: "Attente 6 mois +", detail: "Mis en avant dans les rencontres", icon: "clock", tone: "peche" },
  ];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><Heading eyebrow="Tableau de bord" title={`Bonjour ${user?.name ?? ""}, 6 candidatures vous attendent.`} /><a href="#/refuge/animaux" className="btn btn-main max-lg:!hidden">Compléter une fiche</a></div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-2.5 lg:grid-cols-4 lg:gap-4">
        {metrics.map((item) => <li key={item.label} className={`tone-${item.tone} rounded-[1.25rem] bg-(--soft) p-4 lg:border lg:border-trait lg:bg-white lg:p-5`}><span className="flex items-start justify-between"><span className="display text-3xl lg:text-4xl" style={{ color: "var(--tone)" }}>{item.value}</span><span className="hidden lg:block"><IconTile icon={item.icon} tone={item.tone} /></span></span><span className="mt-1 block text-sm font-semibold"><span className="lg:hidden">{item.short}</span><span className="max-lg:hidden">{item.label}</span></span><span className="hint hidden lg:block">{item.detail}</span></li>)}
      </ul>
      <div className="grid gap-5 lg:grid-cols-[5fr_3fr] lg:items-start">
        <div className="lg:col-start-2 lg:row-start-1"><Callout tone="beurre" icon="heart" title="Suivi J+21 · Nala"><p>La famille signale des aboiements quand elle s’absente. Proposez un rappel de l’éducatrice.</p></Callout></div>
        <section className="card lg:col-start-1 lg:row-span-2 lg:row-start-1"><div className="flex flex-wrap items-baseline justify-between gap-x-3"><h2 className="text-base lg:text-xl">Candidatures prioritaires</h2><a href="#/refuge/candidatures" className="link whitespace-nowrap">Tout voir</a></div>
          <ul className="mt-2">{priorities.map((item) => <li key={item.name} className="border-t border-trait"><a href="#/refuge/candidatures" className="flex items-center gap-3 py-3"><Avatar name={item.name} tone={item.avatar} /><span className="flex min-w-0 flex-1 flex-col gap-1 lg:flex-row lg:items-center"><span className="flex-1"><span className="block font-bold">{item.name}</span><span className="hint">{item.detail}</span></span><span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Pill tone={item.tone}>{item.tag}</Pill><b>{item.score} %</b></span></span><span className="text-discret"><Icon name="right" size={18} /></span></a></li>)}</ul>
        </section>
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-2">
          <section className="card"><h2 className="!font-sans text-[0.9375rem] !tracking-normal">Nouvelles des familles d’accueil</h2><p className="mt-1 text-sm">Martine a mis à jour la fiche de Plume : « s’entend bien avec un chien calme ».</p></section>
          <section className="card"><h2 className="!font-sans text-[0.9375rem] !tracking-normal">Parrainages ce mois-ci</h2><p className="display text-3xl text-sauge">412 €</p><p className="hint">38 parrains actifs · 80 % reversés au refuge</p></section>
        </div>
      </div>
      <div className="actions lg:!hidden"><a href="#/refuge/animaux" className="btn btn-main">Compléter une fiche</a></div>
    </>
  );
}

const candidates = [
  { name: "Camille M.", city: "Lyon 3e", score: 89, topic: "sortie, 30 min contre 1 h 30", checks: { Rythme: false, Logement: true, Foyer: true, Chats: null }, gap: ["le temps de sortie", "Camille propose un promeneur deux fois par semaine et la garderie le mercredi."], message: "Je télétravaille deux jours par semaine et un voisin promène déjà des chiens. Je voudrais en parler avec vous.", profile: "Appartement 3e avec ascenseur · seule, sans animal · a déjà vécu avec un chien · disponible samedi matin." },
  { name: "Thomas R.", city: "Villeurbanne", score: 81, topic: "absences de 8 h", checks: { Rythme: true, Logement: true, Foyer: false, Chats: null }, gap: ["les absences", "Thomas s’absente 8 h par jour en semaine."], message: "Je cours tous les matins et j’aimerais partager ça avec un chien.", profile: "Maison avec jardin · en couple · premier chien." },
  { name: "Lina et Paul", city: "Bron", score: 78, topic: "enfant de 4 ans", checks: { Rythme: true, Logement: true, Foyer: false, Chats: null }, gap: ["l’âge de l’enfant", "Oslo est conseillé avec des enfants dès 8 ans."], message: "Nous marchons beaucoup en famille, toute l’année.", profile: "Maison · deux adultes, un enfant · expérience avec un border collie." },
  { name: "Marc V.", city: "Monts du Lyonnais", score: 64, topic: "première adoption", checks: { Rythme: true, Logement: true, Foyer: true, Chats: null }, gap: ["l’expérience", "Première adoption : prévoir un accompagnement avec l’éducatrice."], message: "J’ai du temps et de l’espace, je suis prêt à apprendre.", profile: "Maison à la campagne · seul, sans animal · première adoption." },
];
const refusal = "Bonjour, merci pour votre demande. Aujourd’hui, le rythme de votre foyer ne correspond pas assez aux besoins d’Oslo. Ce n’est pas un jugement : d’autres animaux pourraient très bien vous convenir, et nous serions heureux d’en parler.";

type Received = { id: string; animal_name: string; adopter_name: string; adopter_email: string; status: string; compatibility_score: number | null; message: string | null; created_at: string };

/** Demandes réellement envoyées par les adoptants aux animaux de ce refuge. */
function ReceivedRequests() {
  const [items, setItems] = useState<Received[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/applications").then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then(setItems).catch(() => setError("Les demandes reçues n’ont pas pu être chargées."));
  }, []);
  async function change(item: Received, next: string) {
    setStatus("");
    const result = await sendJson(`/api/applications/${item.id}/status`, { status: next }, "PATCH");
    setError(result.error ?? "");
    if (result.error) return;
    setItems((current) => current.map((other) => (other.id === item.id ? { ...other, status: next } : other)));
    setStatus(`Demande de ${item.adopter_name} : ${statusLabels[next].toLowerCase()}.`);
  }
  if (!items.length) return <ErrorText>{error}</ErrorText>;
  return (
    <section className="card flex flex-col gap-3" aria-labelledby="recues">
      <h2 id="recues" className="text-xl">Demandes reçues</h2>
      <Status>{status}</Status>
      <ErrorText>{error}</ErrorText>
      <ul className="divide-y divide-trait">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-bold">{item.adopter_name} pour {item.animal_name}{item.compatibility_score !== null && <Pill tone={item.compatibility_score < DISCUSS_BELOW ? "beurre" : "sauge"}>{`Repère : ${item.compatibility_score} %`}</Pill>}</p>
              <p className="hint break-words">{new Date(item.created_at).toLocaleDateString("fr-FR")} · <a className="link !text-[0.8125rem] underline" href={`mailto:${item.adopter_email}`}>{item.adopter_email}</a></p>
              {item.message && <details className="mt-2 text-sm"><summary className="cursor-pointer font-semibold">Lire sa demande</summary><p className="mt-2 break-words whitespace-pre-line">{item.message}</p></details>}
            </div>
            <label className="text-sm font-semibold">Statut<span className="sr-only"> de la demande de {item.adopter_name} pour {item.animal_name}</span>
              <select className="field mt-1 !min-h-11 font-normal" value={item.status} onChange={(event) => change(item, event.target.value)}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Candidates() {
  const [index, setIndex] = useState(0);
  const [dialog, setDialog] = useState<"" | "reply" | "refuse">("");
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Record<string, string>>({});
  const person = candidates[index];
  const done = (text: string) => { setStatus({ ...status, [person.name]: text }); setDialog(""); };
  return (
    <>
      <Heading eyebrow="Candidatures · Oslo, chien, 4 ans" title={`${candidates.length} familles, triées par compatibilité.`}>Les critères éliminatoires sont déjà appliqués. Le score reste un repère, la décision vous revient.</Heading>
      <ReceivedRequests />
      <Example />
      <div className="grid gap-5 lg:grid-cols-[22rem_1fr] lg:items-start">
        <ul className="flex gap-2 overflow-x-auto p-1 lg:flex-col">
          {candidates.map((item, itemIndex) => <li key={item.name} className="flex-none"><button type="button" aria-pressed={itemIndex === index} onClick={() => setIndex(itemIndex)} className={`w-full rounded-[1.125rem] border-[1.5px] p-3 text-left lg:p-4 ${itemIndex === index ? "border-myrtille bg-myrtille-doux" : "border-trait bg-white"}`}><span className={`flex flex-col font-bold lg:flex-row lg:justify-between ${itemIndex === index ? "text-myrtille" : ""}`}>{item.name}<span>{item.score} %</span></span><span className="hint hidden lg:block">À discuter : {item.topic}</span></button></li>)}
        </ul>
        <section className="card flex flex-col gap-4 lg:!p-7" aria-label={`Candidature de ${person.name}`}>
          <div className="flex flex-wrap items-center gap-3"><Avatar name={person.name} tone="myrtille" size="size-12" /><div className="flex-1"><h2 className="text-xl">{person.name} · {person.city}</h2><p className="hint">Questionnaire complet</p></div><p className="display text-2xl text-sauge">{person.score} %</p></div>
          <dl className="grid gap-2 lg:grid-cols-4">{Object.entries(person.checks).map(([label, ok]) => <div key={label} className="flex items-center justify-between gap-2 lg:flex-col lg:items-start lg:rounded-2xl lg:bg-creme lg:p-3.5"><dt className="font-semibold">{label}</dt><dd><Pill tone={ok === null ? "gris" : ok ? "sauge" : "beurre"}>{ok === null ? "Inconnu" : ok ? "Ça colle" : "À discuter"}</Pill></dd></div>)}</dl>
          <Callout tone="beurre" icon="clock" title={`Écart principal : ${person.gap[0]}`}><p>{person.gap[1]}</p></Callout>
          <div className="rounded-2xl bg-creux p-4 text-[0.9375rem]"><h3 className="font-bold">Son message</h3><p className="italic">« {person.message} »</p></div>
          <p className="hint">Profil de vie : {person.profile}</p>
          <Status>{status[person.name] ?? ""}</Status>
          <div className="actions !mx-0 !p-0 max-lg:!border-0"><button type="button" className="btn btn-main" onClick={() => done(`Rencontre proposée à ${person.name}.`)}>Proposer une rencontre</button><button type="button" className="btn btn-soft" onClick={() => { setDraft(""); setDialog("reply"); }}>Répondre</button><button type="button" className="btn btn-text lg:ml-auto" onClick={() => { setDraft(refusal); setDialog("refuse"); }}>Refuser avec bienveillance</button></div>
          <p className="hint">Le refus s’accompagne toujours d’un message type, modifiable, qui explique la raison à la famille.</p>
        </section>
      </div>
      <Modal open={Boolean(dialog)} onOpenChange={() => setDialog("")} title={dialog === "refuse" ? `Refuser la demande de ${person.name}` : `Répondre à ${person.name}`}>
        <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) done(dialog === "refuse" ? `Refus expliqué à ${person.name}.` : `Réponse envoyée à ${person.name}.`); }}>
          <TextArea label="Votre message" value={draft} onChange={setDraft} max={1000} />
          <button type="submit" className="btn btn-main" disabled={!draft.trim()}>Envoyer</button>
        </form>
      </Modal>
    </>
  );
}

type ShelterAnimal = { id: string; name: string; species: string; age_text: string | null; story: string | null; arrival_reason: string | null; arrived_on: string | null; needs: unknown };
const reasons = ["Abandon", "Trouvé errant", "Sorti de fourrière", "Décès ou hospitalisation du propriétaire", "Déménagement", "Allergie dans la famille", "Saisie ou maltraitance", "Né au refuge"];

/** Le refuge raconte l'histoire de ses vrais animaux, enregistrée en base. */
function AnimalStories() {
  const [animals, setAnimals] = useState<ShelterAnimal[] | null>(null);
  const [id, setId] = useState("");
  const [story, setStory] = useState("");
  const [reason, setReason] = useState("");
  const [arrivedOn, setArrivedOn] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  function choose(list: ShelterAnimal[], next: string) {
    const animal = list.find((item) => item.id === next);
    setId(next);
    setStory(animal?.story ?? "");
    setReason(animal?.arrival_reason ?? "");
    setArrivedOn(animal?.arrived_on ?? "");
    setStatus("");
  }

  useEffect(() => {
    fetch("/api/shelter/animals")
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.message ?? "Vos animaux n’ont pas pu être chargés.");
        return payload as ShelterAnimal[];
      })
      .then((list) => { setAnimals(list); if (list[0]) choose(list, list[0].id); })
      .catch((failure: Error) => { setAnimals([]); setError(failure.message); });
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("");
    setPending(true);
    const result = await sendJson(`/api/animals/${encodeURIComponent(id)}/story`, { story, arrivalReason: reason, arrivedOn }, "PATCH");
    setPending(false);
    if (result.error) return setError(result.error);
    setAnimals((list) => list?.map((item) => (item.id === id ? { ...item, story: story.trim() || null, arrival_reason: reason.trim() || null, arrived_on: arrivedOn || null } : item)) ?? null);
    setStatus("Histoire enregistrée : elle apparaît sur la fiche de l’animal.");
  }

  const animal = animals?.find((item) => item.id === id);
  return (
    <section className="card flex flex-col gap-5" aria-labelledby="histoires">
      <div>
        <h2 id="histoires" className="text-xl">Raconter l’histoire de vos animaux</h2>
        <p className="hint mt-1">Son passé, la raison de son arrivée, l’endroit où il a été trouvé : ce récit s’affiche sur sa fiche, dans l’encart « Mon histoire ».</p>
      </div>
      {animals === null ? <p role="status" className="hint">Chargement de vos animaux…</p> : !animals.length ? (
        error ? <ErrorText>{error}</ErrorText> : <p className="hint">Aucun animal n’est encore rattaché à votre refuge.</p>
      ) : (
        <form className="flex flex-col gap-5" onSubmit={save}>
          <label className="font-semibold">Animal
            <select className="field mt-2 font-normal" value={id} onChange={(event) => choose(animals, event.target.value)}>
              {animals.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.species}{item.story ? " · histoire racontée" : ""}</option>)}
            </select>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="font-semibold">Pourquoi il est au refuge
              <input type="text" list="raisons-arrivee" maxLength={120} className="field mt-2 font-normal" placeholder="Abandon, trouvé errant, fourrière…" value={reason} onChange={(event) => setReason(event.target.value)} />
              <datalist id="raisons-arrivee">{reasons.map((item) => <option key={item} value={item} />)}</datalist>
            </label>
            <label className="font-semibold">Arrivé au refuge le
              <input type="date" max={today} min="1990-01-01" className="field mt-2 font-normal" value={arrivedOn} onChange={(event) => setArrivedOn(event.target.value)} />
            </label>
          </div>
          <TextArea
            label={`Son histoire, à la première personne${animal ? ` : ${animal.name}` : ""}`}
            hint="Écrivez au « je » : d’où il vient, dans quelles conditions il a été trouvé ou confié, ce qu’il aime aujourd’hui. Laissez une ligne vide entre deux paragraphes."
            placeholder="J’ai été trouvé un matin d’hiver près d’une gare…" max={3000} value={story} onChange={setStory}
          />
          <ErrorText>{error}</ErrorText>
          <Status>{status}</Status>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn btn-main" disabled={pending || !id}>{pending ? "Enregistrement…" : "Enregistrer son histoire"}</button>
            {animal && <a href={`#/fiche/${animal.id}`} className="link" onClick={(event) => { event.preventDefault(); window.location.hash = `/fiche/${animal.id}`; window.location.reload(); }}>Voir sa fiche</a>}
          </div>
        </form>
      )}
    </section>
  );
}

type NeedsDraft = Record<keyof Needs, string>;
const numberNeeds = [
  { key: "outing", label: "Sorties par jour, en minutes" },
  { key: "alone", label: "Solitude tolérée, en heures" },
  { key: "cost", label: "Coût mensuel estimé, en euros" },
] as const;
const choiceNeeds = [
  { key: "outdoor", label: "Un extérieur clos", yes: "Indispensable", no: "Pas nécessaire" },
  { key: "experienced", label: "Une personne expérimentée", yes: "Indispensable", no: "Pas nécessaire" },
  { key: "noCats", label: "Vivre avec un chat", yes: "Éliminatoire", no: "Accepté" },
  { key: "noChildrenUnder8", label: "Vivre avec un enfant de moins de 8 ans", yes: "Éliminatoire", no: "Accepté" },
] as const;

function toDraft(value: unknown): NeedsDraft {
  const needs = readNeeds(value);
  const text = (key: keyof Needs) => (needs[key] === undefined ? "" : String(needs[key]));
  return { outing: text("outing"), alone: text("alone"), cost: text("cost"), outdoor: text("outdoor"), experienced: text("experienced"), noCats: text("noCats"), noChildrenUnder8: text("noChildrenUnder8") };
}

/** Besoins réels d'un animal, enregistrés en base : le score des adoptants en est calculé. */
function AnimalNeeds() {
  const [animals, setAnimals] = useState<ShelterAnimal[]>([]);
  const [id, setId] = useState("");
  const [draft, setDraft] = useState<NeedsDraft>(() => toDraft(null));
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function choose(list: ShelterAnimal[], next: string) {
    setId(next);
    setDraft(toDraft(list.find((item) => item.id === next)?.needs));
    setStatus("");
    setError("");
  }
  useEffect(() => {
    // Une erreur de chargement est déjà signalée par la section des histoires.
    fetch("/api/shelter/animals")
      .then((response) => (response.ok ? response.json() : []))
      .then((list: ShelterAnimal[]) => { setAnimals(list); if (list[0]) choose(list, list[0].id); })
      .catch(() => undefined);
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("");
    setPending(true);
    const needs = Object.fromEntries([
      ...numberNeeds.map(({ key }) => [key, draft[key] === "" ? null : Number(draft[key])]),
      ...choiceNeeds.map(({ key }) => [key, draft[key] === "" ? null : draft[key] === "true"]),
    ]);
    const result = await sendJson(`/api/animals/${encodeURIComponent(id)}/needs`, needs, "PATCH");
    setPending(false);
    if (result.error) return setError(result.error);
    setAnimals((list) => list.map((item) => (item.id === id ? { ...item, needs } : item)));
    setStatus("Besoins enregistrés : ils servent au calcul de compatibilité des prochaines demandes.");
  }

  if (!animals.length) return null;
  return (
    <section className="card flex flex-col gap-5" aria-labelledby="besoins">
      <div>
        <h2 id="besoins" className="text-xl">Préciser les besoins de vos animaux</h2>
        <p className="hint mt-1">Le repère de compatibilité est calculé à partir de ces réponses. Laissez vide ce que vous ne savez pas : le critère sort du calcul.</p>
      </div>
      <form className="flex flex-col gap-5" onSubmit={save}>
        <label className="font-semibold">Animal
          <select className="field mt-2 font-normal" value={id} onChange={(event) => choose(animals, event.target.value)}>
            {animals.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.species}</option>)}
          </select>
        </label>
        <div className="grid items-end gap-5 sm:grid-cols-3">
          {numberNeeds.map(({ key, label }) => (
            <label key={key} className="font-semibold">{label}
              <input type="number" min={NEED_LIMITS[key][0]} max={NEED_LIMITS[key][1]} placeholder="Non précisé" className="field mt-2 font-normal" value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
            </label>
          ))}
        </div>
        <div className="grid items-end gap-5 sm:grid-cols-2">
          {choiceNeeds.map(({ key, label, yes, no }) => (
            <label key={key} className="font-semibold">{label}
              <select className="field mt-2 font-normal" value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}>
                <option value="">Non précisé</option><option value="false">{no}</option><option value="true">{yes}</option>
              </select>
            </label>
          ))}
        </div>
        <ErrorText>{error}</ErrorText>
        <Status>{status}</Status>
        <div><button type="submit" className="btn btn-main" disabled={pending || !id}>{pending ? "Enregistrement…" : "Enregistrer ses besoins"}</button></div>
      </form>
    </section>
  );
}

const energies = ["Très calme", "Calme", "Moyenne", "Élevée", "Très élevée"];

function AnimalForm() {
  const [story, setStory] = useState("Je suis arrivé au refuge quand ma famille a changé de vie. J’adore explorer et apprendre avec quelqu’un de patient…");
  const [outing, setOuting] = useState(90);
  const [alone, setAlone] = useState(2);
  const [energy, setEnergy] = useState(5);
  const [budget, setBudget] = useState(60);
  const [status, setStatus] = useState("");
  const [invite, setInvite] = useState(false);
  return (
    <form className="flex flex-col gap-5 lg:gap-6" onSubmit={(event) => { event.preventDefault(); setStatus("Aperçu mis à jour. L’enregistrement dans la base n’est pas encore branché."); }}>
      <div className="flex flex-wrap items-end justify-between gap-4"><Heading eyebrow="Animaux · Fiche" title="Oslo, ce dont il a besoin." /><div className="w-full lg:hidden"><p className="mb-2 flex justify-between gap-2 text-sm font-bold">Fiche complète à 85 %<span className="font-medium text-peche">Manque : chats</span></p><Bar value={85} tone="sauge" /></div><button type="submit" className="btn btn-main hidden lg:inline-flex">Publier les modifications</button></div>
      <Example />
      <Status>{status}</Status>
      <div className="grid gap-5 lg:grid-cols-[5fr_3fr] lg:items-start">
        <div className="flex flex-col gap-5">
          <section className="card"><TextArea label="Son histoire, à la première personne" hint="Écrivez au « je », le besoin avant le défaut : « j’ai besoin d’un foyer calme » plutôt que « craintif »." value={story} onChange={setStory} max={1000} /></section>
          <section className="card flex flex-col gap-5"><h2 className="text-xl">Ses besoins au quotidien</h2>
            <Slider label="Sorties par jour" value={outing} text={duration(outing)} max={180} step={15} hint={outing >= 90 ? "Plusieurs promenades, dont une longue" : "Des promenades courtes"} onChange={setOuting} />
            <Slider label="Solitude tolérée" value={alone} text={`${alone} h`} max={8} hint={alone <= 2 ? "À apprendre progressivement" : "À l’aise quelques heures"} onChange={setAlone} />
            <Slider label="Énergie" value={energy} text={energies[energy - 1]} min={1} max={5} onChange={setEnergy} />
            <Slider label="Budget mensuel estimé" value={budget} text={`${budget} €`} max={150} step={5} hint="Nourriture et prévention, sans traitement" onChange={setBudget} />
          </section>
          <section className="card flex flex-col gap-3"><h2 className="text-xl">Cohabitation et critères éliminatoires</h2><Pills tags={[{ label: "Adultes : oui", tone: "sauge" }, { label: "Enfants : dès 8 ans", tone: "beurre" }, { label: "Chiens : avec présentation", tone: "sauge" }, { label: "Chats : inconnu", tone: "gris" }]} /><Callout tone="peche" title="Critère éliminatoire"><p>Foyer avec chat tant que la cohabitation n’est pas testée : ces foyers ne verront pas Oslo dans leurs rencontres.</p></Callout></section>
        </div>
        <aside className="flex flex-col gap-4" aria-label="Aperçu côté adoptant">
          <p className="eyebrow !text-discret">Aperçu côté adoptant</p>
          <div className="card flex flex-col gap-3"><Illustration label="Oslo" className="h-44" /><p className="display text-xl">Oslo, 4 ans</p><p className="text-[0.9375rem] italic">« {story.slice(0, 120)}{story.length > 120 ? "…" : ""} »</p><Pills tags={[{ label: `Énergie : ${energies[energy - 1].toLowerCase()}`, tone: "peche", icon: "zap" }, { label: `Seul : ${alone} h`, tone: "beurre", icon: "clock" }]} /></div>
          <div className="card max-lg:hidden"><p className="mb-2 flex flex-wrap justify-between gap-2 text-[0.9375rem] font-bold">Fiche complète à 85 %<span className="font-medium text-peche">Manque : chats</span></p><Bar value={85} tone="sauge" /></div>
          <div className="flex flex-col gap-3 rounded-3xl bg-sauge-doux p-5 text-sm"><h2 className="!font-sans text-base !tracking-normal text-sauge">Famille d’accueil</h2><p>Invitez la famille d’accueil à compléter cette fiche depuis son téléphone : c’est elle qui connaît le mieux Oslo.</p><button type="button" className="btn btn-soft" onClick={() => setInvite(true)}>Inviter la famille d’accueil</button></div>
        </aside>
      </div>
      <div className="actions lg:!hidden"><button type="submit" className="btn btn-main">Publier les modifications</button></div>
      <Modal open={invite} onOpenChange={setInvite} title="Inviter la famille d’accueil"><p className="lead">Préparez un e-mail avec les informations à compléter pour Oslo.</p><a className="btn btn-main" href={`mailto:?subject=${encodeURIComponent("La fiche d’Oslo sur Pet’Match")}&body=${encodeURIComponent("Bonjour,\n\nPouvez-vous nous dire comment Oslo se comporte chez vous (chats, solitude, sommeil) ?\n\nMerci !")}`}>Préparer l’e-mail</a></Modal>
    </form>
  );
}

const lists: Record<string, { text: string; rows: Array<[string, string, string, Tone, string]> }> = {
  agenda: { text: "Préparez les rencontres, balades et visites de pré-adoption.", rows: [["cal", "Mercredi 14 h", "Oslo · Balade avec Camille M.", "beurre", "À confirmer"], ["cal", "Vendredi 10 h", "Pistache et Noisette · Visite de Karim B.", "sauge", "Confirmée"], ["cal", "Samedi 15 h", "Moka · Rencontre avec Gérard L.", "sauge", "Confirmée"]] },
  familles: { text: "Les animaux accueillis à la maison et les fiches à compléter.", rows: [["home", "Martine", "Plume · fiche mise à jour", "sauge", "À jour"], ["home", "Famille Diallo", "Minette · nouvelles attendues", "beurre", "À relancer"]] },
  suivi: { text: "Revenez sur les premiers jours, les routines et les difficultés d’installation.", rows: [["heart", "Nala · J+21", "Aboiements en l’absence de la famille", "beurre", "À relancer"], ["heart", "Moka · J+21", "Bilan à demander", "beurre", "À relancer"], ["heart", "Biscotte · J+90", "Tout va bien", "sauge", "Terminé"]] },
  parrainages: { text: "412 € ce mois-ci, 38 parrains actifs. 80 % reversés au refuge.", rows: [["gift", "Oslo", "21 parrains", "sauge", "Nouvelles envoyées"], ["gift", "Biscotte", "17 parrains", "beurre", "Nouvelles à écrire"]] },
};

function Settings() {
  const { user, logout } = useSession();
  const [error, setError] = useState("");
  return <><section className="card"><p className="display text-xl">{user?.name}</p><p className="hint break-all">{user?.email}</p></section><ErrorText>{error}</ErrorText><button type="button" className="btn btn-soft self-start" onClick={async () => setError((await logout()) ?? "")}>Se déconnecter</button></>;
}

export function Shelter({ section = "" }: { section?: string }) {
  const list = lists[section];
  let content: ReactNode;
  if (section === "candidatures") content = <Candidates />;
  else if (section === "animaux") content = <><AnimalForm /><AnimalStories /><AnimalNeeds /></>;
  else if (section === "parametres") content = <><Heading title="Paramètres" /><Settings /></>;
  else if (section === "plus") content = <><Heading title="Plus" /><div className="card">{sections.slice(4).map((item) => <Row key={item.id} icon={item.icon} tone="myrtille" title={item.label} href={path(item.id)} />)}</div></>;
  else if (list) content = <><span className="lg:hidden">{section !== "agenda" && <Back href="#/refuge/plus">Plus</Back>}</span><Heading title={shelterTitle(section)}>{list.text}</Heading><Example /><ul className="card divide-y divide-trait !py-2">{list.rows.map(([icon, title, detail, tone, label]) => <li key={title} className="flex flex-wrap items-center gap-2 py-2"><span className="flex-1"><Row icon={icon} tone={tone} title={title} detail={detail} /></span><Pill tone={tone}>{label}</Pill></li>)}</ul></>;
  else content = <><Dashboard /><Example /></>;
  return <ShelterShell section={section}>{content}</ShelterShell>;
}
