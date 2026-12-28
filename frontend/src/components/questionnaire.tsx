"use client";

import { type ReactNode, useState } from "react";
import { type Animal, duration, isAllowed, rank, type Tag, title, type Tone } from "./data";
import { type Answers, answersStore, go, prefsStore, useStore } from "./store";
import { Callout, Chips, Group, Heading, Icon, IconTile, Illustration, Logo, Modal, Pill, RadioCards, same, Segmented, Slider, Stepper, Switch, TextArea } from "./ui";

const steps: Array<{ name: string; detail: string; icon: string; tone: Tone; minutes: number; why: string }> = [
  { name: "Logement et espace", detail: "Type, étage, extérieur, bail", icon: "home", tone: "myrtille", minutes: 9, why: "Certains animaux ont besoin d’un rez-de-chaussée (âgés, craintifs des escaliers) ou d’un pré. Le refuge précise ses conditions, vous précisez les vôtres." },
  { name: "Rythme et temps", detail: "Temps libre, absences, activités", icon: "clock", tone: "peche", minutes: 7, why: "Le temps de sortie et les absences sont les premières causes de retour au refuge. Mieux vaut en parler avant, et chercher une solution ensemble." },
  { name: "Foyer et cohabitation", detail: "Personnes, enfants, autres animaux", icon: "users", tone: "sauge", minutes: 6, why: "La cohabitation est un critère éliminatoire fixé par le refuge : certains animaux ne supportent pas les jeunes enfants ou les chats. Mieux vaut le savoir avant la rencontre." },
  { name: "Expérience", detail: "Votre vécu, et un petit quiz bienveillant", icon: "book", tone: "ciel", minutes: 4, why: "Certains animaux demandent un adoptant expérimenté (peurs, éducation à reprendre). Le quiz ne bloque rien : il sert à vous proposer les bonnes ressources." },
  { name: "Budget et soins", detail: "Budget mensuel, imprévus, vétérinaire", icon: "wallet", tone: "beurre", minutes: 3, why: "Le refuge indique le coût mensuel estimé de chaque animal. Cela vous évite une mauvaise surprise, et à l’animal un retour au refuge." },
  { name: "Vos envies", detail: "Espèces, âge, distance, adoption à distance", icon: "heart", tone: "myrtille", minutes: 1, why: "Les seniors, les chiens noirs et les NAC restent souvent invisibles. Un profil sur cinq de vos rencontres sera un animal qui attend depuis longtemps." },
];

const or = (value: string, prefix = "") => (value ? [`${prefix}${value}`] : []);

/** Résumé lisible de chaque étape, utilisé dans le bilan. */
function summary(a: Answers): string[][] {
  return fullSummary(a).map((items, index) => (a.steps.includes(index + 1) ? items : []));
}

function fullSummary(a: Answers): string[][] {
  const floor = a.floor === 0 ? "rez-de-chaussée" : a.floor === 1 ? "1er étage" : `${a.floor}e étage`;
  return [
    [...or(a.housing && (a.housing === "Un appartement" ? `Appartement, ${floor}${a.lift ? ", ascenseur" : ""}` : a.housing)), ...or(a.surface), ...a.outside, ...or(a.lease, "Animaux autorisés : ")],
    [`${duration(a.outing)} de sortie par jour`, `${a.absence} h d’absence`, ...or(a.remote, "Télétravail : "), ...or(a.rhythm, "Rythme "), ...a.activities],
    [`${a.adults} adulte${a.adults > 1 ? "s" : ""}`, a.kids ? `${a.kids} enfant${a.kids > 1 ? "s" : ""}` : "Sans enfant", ...a.pets.map((pet) => (pet === "Aucun" ? "Sans animal" : pet)), ...or(a.allergies, "Allergies : "), ...or(a.mood, "Ambiance : ")],
    [...or(a.experience), ...a.known.map((kind) => (kind === "Aucune pour l’instant" ? "Aucune espèce connue" : `Connaît : ${kind.toLowerCase()}`)), ...or(a.trainer, "Éducateur : ")],
    [`${a.budget} € par mois`, ...or(a.emergency, "Imprévu "), ...or(a.treatment, "Traitement : "), ...(a.insurance ? ["Mutuelle envisagée"] : [])],
    [...a.species, ...a.ages, ...or(a.size, "Taille : "), `${a.distance} km`, ...(a.longWait ? ["Longue attente : oui"] : []), ...(a.remoteAdoption ? ["Adoption à distance"] : [])],
  ];
}

/** Résumé joint aux demandes : le budget exact n'est jamais transmis. */
export function summaryForShelter(a: Answers) {
  if (!a.steps.length) return "";
  const parts = summary(a);
  parts[4] = parts[4].slice(1);
  return parts.map((items, index) => (items.length ? `${steps[index].name} : ${items.join(", ")}` : "")).filter(Boolean).join("\n");
}

function TextSize() {
  const prefs = useStore(prefsStore);
  return (
    <Segmented
      legend="Taille du texte" hideLegend value={prefs.text} onChange={(text) => prefsStore.set({ text })}
      options={[{ value: "1", label: "A" }, { value: "2", label: "A+" }, { value: "3", label: "A++" }]}
    />
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-trait bg-white px-6 py-4 lg:px-12">
        <Logo />
        <span className="hidden text-[0.9375rem] font-medium text-discret sm:block">Questionnaire de vie</span>
        <span className="ml-auto text-sm font-semibold text-sauge">Enregistré <span aria-hidden="true">✓</span></span>
        <TextSize />
        <a href="#/" className="link">Reprendre plus tard</a>
      </header>
      {children}
    </>
  );
}

function Stepbar({ current, done }: { current: number; done: number[] }) {
  return (
    <nav aria-label="Étapes du questionnaire" className="card self-start !p-4">
      <ol className="flex gap-1 lg:flex-col">
        {steps.map((step, index) => {
          const number = index + 1;
          const active = number === current;
          const validated = done.includes(number) && !active;
          return (
            <li key={step.name} className="flex-1">
              <a href={`#/questionnaire/${number}`} className="side-link justify-center !px-0 lg:justify-start lg:!px-2.5" aria-current={active ? "step" : undefined}>
                <span className={`grid size-6 flex-none place-items-center rounded-full text-xs font-bold ${active ? "bg-myrtille text-white" : validated ? "bg-sauge text-white" : "bg-creux"}`}>
                  {validated ? <><Icon name="check" size={14} /><span className="sr-only">Fait :</span></> : number}
                </span>
                <span className="sr-only lg:not-sr-only">{step.name}</span>
              </a>
            </li>
          );
        })}
      </ol>
      <p className="hint mt-2 lg:px-2.5">{done.length === 6 ? "Questionnaire terminé ✓" : current > 6 ? `${6 - done.length} étape${done.length === 5 ? "" : "s"} à compléter` : `≈ ${steps[current - 1].minutes} min restantes`}</p>
    </nav>
  );
}

function Live({ animals, answers, step }: { animals: Animal[]; answers: Answers; step: number }) {
  const allowed = rank(animals, answers, "Envies");
  return (
    <aside className="flex flex-col gap-4" aria-label="Animaux correspondants">
      <div className="card">
        <p className="eyebrow !text-sauge">En direct</p>
        <p role="status" className="my-3 flex items-center gap-3 text-sm font-semibold text-sauge">
          <span className="display text-4xl">{allowed.length}</span> {allowed.length > 1 ? "animaux vous correspondent" : "animal vous correspond"}
        </p>
        <ul className="flex flex-col gap-3">
          {allowed.slice(0, 3).map((animal) => (
            <li key={animal.id} className="flex items-center gap-3">
              <Illustration label={animal.name} mini className="!size-12" />
              <span className="flex flex-col items-start gap-1 text-sm font-semibold">{title(animal)}{animal.traits[0] && <Pills1 tag={animal.traits[0]} />}</span>
            </li>
          ))}
        </ul>
      </div>
      {step <= 6 && <Callout tone="ciel" title="Pourquoi on vous demande ça ?"><p>{steps[step - 1].why}</p></Callout>}
    </aside>
  );
}

const Pills1 = ({ tag }: { tag: Tag }) => <Pill tone={tag.tone} icon={tag.icon}>{tag.label}</Pill>;

function Effect({ children }: { children: string }) {
  return (
    <p role="status" className={children ? "tinted tone-sauge flex gap-3 rounded-2xl p-4 text-sm font-medium" : "sr-only"}>
      {children && <Icon name="spark" size={18} />}<span>{children}</span>
    </p>
  );
}

function effect(step: number, a: Answers, animals: Animal[]): string {
  const hidden = animals.filter((animal) => !isAllowed(animal, a)).map((animal) => animal.name);
  switch (step) {
    case 1:
      if (!a.housing) return "";
      if (a.housing === "Un appartement") return a.lift || a.floor <= 1 ? "Appartement facile d’accès : chats, lapins, petits et moyens chiens calmes, chiens âgés." : "Appartement en étage sans ascenseur : on évite les animaux âgés ou fragiles des articulations.";
      return "De l’espace, c’est un plus. Il ne remplace pas les sorties : le rythme compte davantage.";
    case 2:
      return a.outing >= 90 ? "Vous pouvez rencontrer des animaux très actifs, comme Oslo." : `Avec ${duration(a.outing)} de sortie par jour, les chiens très sportifs restent visibles, marqués « à discuter ».`;
    case 3:
      return hidden.length ? `Critère éliminatoire du refuge : ${hidden.join(", ")} n’apparaîtra pas dans vos rencontres.` : a.mood === "Plutôt calme" ? "Maison calme : idéal pour les animaux qui ont besoin de tranquillité, comme Biscotte." : "";
    case 4:
      return a.experience === "Ce serait ma première fois" ? "Première adoption : on met en avant les animaux « faciles à vivre » et le guide des 3 premières semaines." : "";
    case 5:
      return `Avec ${a.budget} € par mois : ${a.budget >= 60 ? "chats, lapins et chiens de taille moyenne" : a.budget >= 35 ? "chats et lapins" : "parlons-en avec le refuge, des aides existent"}.`;
    default:
      return a.longWait ? "Merci : les animaux qui attendent depuis longtemps apparaîtront en premier." : "";
  }
}

const three = "sm:grid-cols-3";
const two = "sm:grid-cols-2";

function StepFields({ step, a, set }: { step: number; a: Answers; set: (patch: Partial<Answers>) => void }) {
  if (step === 1) return (
    <>
      <RadioCards legend="Votre logement" columns={three} value={a.housing} onChange={(housing) => set({ housing })} options={[{ label: "Un appartement", detail: "Étage et ascenseur juste après." }, { label: "Une maison" }, { label: "Un autre logement", detail: "Colocation, péniche…" }]} />
      <Group legend="Étage et accès">
        <div className={`grid gap-2.5 ${two}`}>
          <Stepper label="Étage" detail="Rez-de-chaussée = 0" value={a.floor} max={60} onChange={(floor) => set({ floor })} />
          <Switch label="Ascenseur" detail="Utile pour les animaux âgés." checked={a.lift} onChange={(lift) => set({ lift })} />
        </div>
      </Group>
      <Segmented legend="Surface habitable" options={same("< 40 m²", "40–70 m²", "70–100 m²", "> 100 m²")} value={a.surface} onChange={(surface) => set({ surface })} />
      <Chips legend="Accès à l’extérieur" hint="Plusieurs réponses possibles." exclusive="Pas d’extérieur" options={["Jardin clôturé", "Jardin non clôturé", "Balcon", "Terrasse", "Cour", "Pré ou terrain", "Parc à moins de 5 min", "Pas d’extérieur"]} value={a.outside} onChange={(outside) => set({ outside })} />
      <Segmented legend="Votre bail ou votre copropriété autorise-t-il les animaux ?" options={same("Oui", "Non", "Je ne sais pas")} value={a.lease} onChange={(lease) => set({ lease })} />
    </>
  );
  if (step === 2) return (
    <>
      <div className="card"><Slider label="Temps de sortie par jour" value={a.outing} text={duration(a.outing)} max={180} step={15} ends={["0 min", "3 h et +"]} onChange={(outing) => set({ outing })} /></div>
      <div className="card"><Slider label="Absence un jour de semaine" value={a.absence} text={`${a.absence} h`} max={12} ends={["0 h", "12 h"]} onChange={(absence) => set({ absence })} /></div>
      <Segmented legend="Télétravail" options={same("Jamais", "1 à 2 jours", "3 jours et +")} value={a.remote} onChange={(remote) => set({ remote })} />
      <RadioCards legend="Votre rythme de vie" columns={three} value={a.rhythm} onChange={(rhythm) => set({ rhythm })} options={[{ label: "tranquille", detail: "Plutôt à la maison." }, { label: "équilibré", detail: "Des sorties, du repos." }, { label: "sportif", detail: "Dehors dès que possible." }]} />
      <Chips legend="Ce que vous aimeriez partager" hint="Plusieurs réponses possibles." options={["Balades en ville", "Randonnée", "Course à pied", "Jeux à la maison", "Câlins au calme"]} value={a.activities} onChange={(activities) => set({ activities })} />
    </>
  );
  if (step === 3) return (
    <>
      <Group legend="Les personnes qui vivent chez vous">
        <div className={`grid gap-2.5 ${two}`}>
          <Stepper label="Adultes" min={1} value={a.adults} onChange={(adults) => set({ adults })} />
          <Stepper label="Enfants" detail="Au foyer ou souvent présents" value={a.kids} onChange={(kids) => set({ kids })} />
        </div>
      </Group>
      <Chips legend="Âge des enfants" hint="Laissez vide s’il n’y en a pas." options={["Moins de 3 ans", "3 à 7 ans", "8 à 12 ans", "13 ans et +", "Petits-enfants en visite"]} value={a.kidsAge} onChange={(kidsAge) => set({ kidsAge })} />
      <Chips legend="Des animaux vivent déjà chez vous ?" exclusive="Aucun" options={["Aucun", "Chien", "Chat", "Lapin ou rongeur", "Oiseau", "Autre"]} value={a.pets} onChange={(pets) => set({ pets })} />
      <Switch label="Visites régulières d’autres animaux" detail="Le chien d’un proche, un chat de la famille…" checked={a.visits} onChange={(visits) => set({ visits })} />
      <Segmented legend="Allergies dans le foyer" options={same("Non", "Oui", "Je ne sais pas")} value={a.allergies} onChange={(allergies) => set({ allergies })} />
      <RadioCards legend="L’ambiance de la maison" columns={three} value={a.mood} onChange={(mood) => set({ mood })} options={[{ label: "Plutôt calme", detail: "Peu de bruit, peu de visites." }, { label: "Animée", detail: "Enfants, visites, musique." }, { label: "Variable", detail: "Calme en semaine, animée le week-end." }]} />
    </>
  );
  if (step === 4) return (
    <>
      <RadioCards legend="Votre expérience" columns={two} value={a.experience} onChange={(experience) => set({ experience })} options={[{ label: "Ce serait ma première fois", detail: "On vous accompagne pas à pas." }, { label: "J’ai déjà vécu avec un animal", detail: "En famille, chez mes parents…" }, { label: "J’ai déjà adopté et éduqué", detail: "Un chien, un chat, un NAC." }, { label: "Expérience pro ou bénévole", detail: "Refuge, famille d’accueil, soins." }]} />
      <Chips legend="Les espèces que vous connaissez" exclusive="Aucune pour l’instant" options={["Chien", "Chat", "Lapin", "Rongeur", "Oiseau", "Cheval, âne", "Aucune pour l’instant"]} value={a.known} onChange={(known) => set({ known })} />
      <Segmented legend="Prêt·e à suivre quelques séances avec un éducateur ?" options={same("Oui", "Peut-être", "Non")} value={a.trainer} onChange={(trainer) => set({ trainer })} />
      <div className="card flex flex-col gap-3">
        <p className="eyebrow !text-ciel">Petit quiz, sans note</p>
        <RadioCards legend="Un lapin peut-il vivre seul ?" columns={two} value={a.quiz} onChange={(quiz) => set({ quiz })} options={[{ label: "Oui, s’il a beaucoup d’attention" }, { label: "Non, il a besoin d’un congénère" }]} />
        <p role="status" className={a.quiz ? "tinted tone-sauge flex gap-2.5 rounded-2xl p-3.5 text-sm font-medium" : "sr-only"}>
          {a.quiz && <><Icon name="check" size={18} />{a.quiz.startsWith("Non") ? "Exactement." : "Pas tout à fait."} Les lapins vivent en groupe : c’est pour ça que les refuges les proposent souvent en binôme.</>}
        </p>
      </div>
    </>
  );
  if (step === 5) return (
    <>
      <Group legend="Budget mensuel pour l’animal" hint="Nourriture, litière, prévention. Repères : chat ≈ 40 €, chien moyen ≈ 60 €, lapin ≈ 35 €.">
        <div className="card"><Slider label="Par mois" value={a.budget} text={`${a.budget} €`} max={150} step={5} ends={["0 €", "150 € et +"]} onChange={(budget) => set({ budget })} /></div>
      </Group>
      <div className={`grid items-end gap-6 ${two}`}>
        <Segmented legend="Pour un imprévu vétérinaire, vous pourriez avancer" options={same("< 200 €", "200–500 €", "> 500 €")} value={a.emergency} onChange={(emergency) => set({ emergency })} />
        <Segmented legend="Un vétérinaire près de chez vous ?" options={same("Oui", "Je chercherai", "Non")} value={a.vet} onChange={(vet) => set({ vet })} />
      </div>
      <Switch label="J’envisage une mutuelle animale" detail="Elle rembourse une partie des frais vétérinaires." checked={a.insurance} onChange={(insurance) => set({ insurance })} />
      <RadioCards legend="Accueillir un animal malade ou handicapé" columns={three} value={a.sick} onChange={(sick) => set({ sick })} options={[{ label: "Oui, je suis prêt·e" }, { label: "À discuter avec le refuge", detail: "Selon le traitement." }, { label: "Pas pour le moment" }]} />
      <Segmented legend="Donner un traitement quotidien (comprimé, collyre)" options={same("Possible", "À discuter", "Non")} value={a.treatment} onChange={(treatment) => set({ treatment })} />
    </>
  );
  return (
    <>
      <Chips legend="Les espèces" hint="Plusieurs réponses possibles." exclusive="Toutes, je suis ouvert·e" options={["Chien", "Chat", "Lapins et rongeurs", "Oiseaux", "Équidés (pré nécessaire)", "Toutes, je suis ouvert·e"]} value={a.species} onChange={(species) => set({ species })} />
      <div className={`grid gap-6 ${two}`}>
        <Chips legend="L’âge" options={["Jeune", "Adulte", "Senior, 8 ans et +"]} value={a.ages} onChange={(ages) => set({ ages })} />
        <Segmented legend="La taille (chiens)" options={same("Petit", "Moyen", "Grand", "Toutes")} value={a.size} onChange={(size) => set({ size })} />
      </div>
      <Switch label="Ouvert·e aux animaux qui attendent depuis longtemps" detail="Seniors, chiens noirs, animaux handicapés : ils apparaîtront plus souvent dans vos rencontres." checked={a.longWait} onChange={(longWait) => set({ longWait })} />
      <div className="card"><Slider label="Distance du refuge" value={a.distance} text={`${a.distance} km`} max={200} step={10} ends={["0", "200 km et +"]} onChange={(distance) => set({ distance })} /></div>
      <Switch label="Adoption à distance" detail="Refuges d’Outre-mer : rencontre en visio, transfert organisé par l’association." checked={a.remoteAdoption} onChange={(remoteAdoption) => set({ remoteAdoption })} />
      <TextArea label="Un mot pour le refuge" hint="Facultatif. Il sera joint à vos demandes." placeholder="Ce qui compte pour vous, comment vous imaginez vos journées ensemble…" value={a.note} onChange={(note) => set({ note })} />
    </>
  );
}

const headings: Array<[string, string]> = [
  ["Où vivez-vous aujourd’hui ?", "Le logement aide à comprendre le calme, la sécurité et les sorties possibles. La taille seule ne décide de rien."],
  ["À quoi ressemblent vos journées ?", "Votre semaine réelle, pas la semaine idéale. C’est elle que l’animal partagera."],
  ["Qui partage votre quotidien ?", "Humains et animaux : certains adoptés ont besoin d’un foyer calme, d’autres adorent la compagnie."],
  ["Et vous, les animaux, vous connaissez ?", "Être débutant n’est pas un frein. Cela nous aide à vous proposer des animaux faciles à vivre et le bon accompagnement."],
  ["Prendre soin, ça se prévoit.", "On ne vous demande jamais vos revenus. Seulement ce que vous pouvez consacrer à l’animal."],
  ["Qui aimeriez-vous rencontrer ?", "Vos envies comptent, mais passent après les besoins de l’animal : elles ordonnent vos rencontres, elles n’excluent personne en silence."],
];

export const questionnaireTitle = (part?: string) => (part === "bilan" ? "Votre bilan" : steps[Number(part) - 1]?.name ?? "Questionnaire de vie");

function Intro() {
  const [phone, setPhone] = useState(false);
  const answers = useStore(answersStore);
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto grid max-w-[75rem] gap-10 px-6 py-10 lg:grid-cols-[1fr_30rem] lg:items-center lg:py-14">
      <div className="flex flex-col gap-5">
        <p className="eyebrow">Votre questionnaire de vie</p>
        <h1 className="text-4xl lg:text-5xl">Parlons de votre quotidien, pas de vos goûts.</h1>
        <p className="lead">Vos réponses permettent de vous présenter des animaux dont les besoins collent à votre vie. Elles ne servent jamais à vous juger.</p>
        <div className="flex flex-wrap gap-2">
          <Pill tone="myrtille">8 à 10 min</Pill><Pill tone="sauge">Enregistré à chaque réponse</Pill><Pill tone="beurre">Aucune mauvaise réponse</Pill>
        </div>
        <Callout tone="ciel" icon="lock" title="Vos réponses restent à vous"><p>Elles sont gardées sur cet appareil. Un résumé est joint à chacune de vos demandes. Vous pouvez tout modifier à tout moment.</p></Callout>
        <div className="flex flex-wrap items-center gap-4">
          <a href="#/questionnaire/1" className="btn btn-main">{answers.done ? "Revoir mes réponses" : "Commencer"}</a>
          <button type="button" className="btn btn-text" onClick={() => setPhone(true)}><Icon name="phone" size={18} />Répondre par téléphone avec un bénévole</button>
        </div>
      </div>
      <ol className="card divide-y divide-trait !py-2">
        {steps.map((step, index) => (
          <li key={step.name} className="flex items-center gap-3.5 py-3.5">
            <IconTile icon={step.icon} tone={step.tone} size={42} />
            <span><span className="block font-bold">{index + 1}. {step.name}</span><span className="hint">{step.detail}</span></span>
          </li>
        ))}
      </ol>
      <Modal open={phone} onOpenChange={setPhone} title="Répondre par téléphone">
        <p className="lead">Écrivez-nous votre numéro et vos disponibilités : un bénévole vous rappelle et remplit le questionnaire avec vous.</p>
        <a className="btn btn-main" href={`mailto:contact@petmatch.fr?subject=${encodeURIComponent("Questionnaire par téléphone")}`}>Demander un rappel par e-mail</a>
      </Modal>
    </main>
  );
}

function Review() {
  const answers = useStore(answersStore);
  const parts = summary(answers);
  return (
    <>
      <Heading eyebrow="Votre bilan" title="Voici ce que nous avons compris.">Relisez, corrigez si besoin : ce résumé sera joint à chacune de vos demandes.</Heading>
      <div className="grid gap-4 sm:grid-cols-2">
        {steps.map((step, index) => (
          <section key={step.name} className="card flex flex-col gap-3" aria-labelledby={`bilan-${index}`}>
            <div className="flex items-center gap-3">
              <IconTile icon={step.icon} tone={step.tone} size={36} />
              <h2 id={`bilan-${index}`} className="!font-sans flex-1 !text-[0.9375rem] !font-bold !tracking-normal">{index + 1}. {step.name}</h2>
              <a href={`#/questionnaire/${index + 1}`} className="link !text-sm" aria-label={`Modifier : ${step.name}`}>Modifier</a>
            </div>
            <ul className="flex flex-wrap gap-1.5">
              {parts[index].length ? parts[index].map((item) => <li key={item} className="rounded-full bg-creux px-2.5 py-1 text-[0.8125rem]">{item}</li>) : <li className="hint">À compléter</li>}
            </ul>
          </section>
        ))}
        {answers.steps.includes(2) && answers.outing < 90 && <Callout tone="beurre" title="Un point à discuter"><p>Les chiens très sportifs demanderont plus que {duration(answers.outing)} par jour. Ils restent visibles, marqués « à discuter ».</p></Callout>}
        <Callout tone="ciel" icon="lock" title="Confidentialité"><p>Le refuge ne voit jamais votre budget exact : il sert seulement à calculer votre repère de compatibilité, et n’est pas enregistré avec vos demandes.</p></Callout>
      </div>
    </>
  );
}

export function Questionnaire({ part, animals }: { part?: string; animals: Animal[] }) {
  const answers = useStore(answersStore);
  if (!part) return <Shell><Intro /></Shell>;

  const review = part === "bilan";
  const step = review ? 7 : Math.min(Math.max(Number(part) || 1, 1), 6);

  function next() {
    if (!review) {
      const done = [...new Set([...answers.steps, step])];
      answersStore.set({ steps: done, done: done.length === 6 });
    }
    go(review ? "rencontres" : step === 6 ? "questionnaire/bilan" : `questionnaire/${step + 1}`);
  }

  return (
    <Shell>
      <div className="mx-auto grid max-w-[75rem] gap-6 px-6 py-6 lg:grid-cols-[14.5rem_1fr_18.5rem] lg:gap-8 lg:py-10">
        <Stepbar current={step} done={answers.steps} />
        <main id="main-content" tabIndex={-1} className="min-w-0">
          <form className="flex flex-col gap-7" onSubmit={(event) => { event.preventDefault(); next(); }}>
            {review ? <Review /> : (
              <>
                <Heading eyebrow={`Étape ${step} sur 6 · ${steps[step - 1].name}`} title={headings[step - 1][0]}>{headings[step - 1][1]}</Heading>
                <StepFields step={step} a={answers} set={(patch) => answersStore.set(patch)} />
                <Effect>{effect(step, answers, animals)}</Effect>
              </>
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <a href={step === 1 ? "#/questionnaire" : `#/questionnaire/${step - 1}`} className="btn btn-soft">Étape précédente</a>
              <button type="submit" className="btn btn-main">{review ? "Voir mes rencontres" : step === 6 ? "Voir mon bilan" : "Continuer"}</button>
            </div>
          </form>
        </main>
        <Live animals={animals} answers={answers} step={step} />
      </div>
    </Shell>
  );
}
