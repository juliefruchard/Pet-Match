"use client";

import { type FormEvent, useState } from "react";
import { sendJson } from "./api";
import type { Animal } from "./data";
import { go } from "./store";
import { AnimalCard, Back, ErrorText, Icon, IconTile, Illustration, Logo, Pill, useSession } from "./ui";

export function Home({ animals }: { animals: Animal[] }) {
  const { user } = useSession();
  const order = ["biscotte", "moka", "pistache", "oslo"];
  const preview = order.flatMap((id) => animals.filter((animal) => animal.id === id));
  const space = user?.role === "shelter" ? "#/refuge" : "#/rencontres";
  return (
    <>
      <header className="bg-creme lg:border-b lg:border-trait lg:bg-white">
        <div className="mx-auto flex max-w-[78rem] items-center gap-2 px-6 py-4 lg:py-6">
          <Logo />
          <nav aria-label="Navigation principale" className="ml-8 hidden gap-1 lg:flex">
            <a href="#comment" className="side-link"><Icon name="spark" size={18} />Comment ça marche</a>
            <a href="#/refuge" className="side-link"><Icon name="home" size={18} />Les refuges</a>
            <a href="#/parrainer/kalou" className="side-link"><Icon name="gift" size={18} />Parrainer</a>
          </nav>
          <div className="ml-auto flex items-center gap-5"><a href={user ? space : "#/connexion"} className="link">{user ? "Mon espace" : "Se connecter"}</a><a href="#/questionnaire" className="btn btn-main !hidden lg:!inline-flex">Commencer</a></div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto flex max-w-[78rem] flex-col gap-6 px-6 pb-10 lg:gap-14 lg:pt-8">
        <section className="card grid gap-5 lg:grid-cols-2 lg:items-center lg:gap-14 lg:!border-0 lg:!bg-transparent lg:!p-0">
          <Illustration label="Accueil · chien et chat" className="h-43 lg:order-2 lg:h-105" />
          <div className="flex flex-col gap-4 lg:gap-5">
            <p className="eyebrow hidden lg:block">Adopter autrement</p>
            <h1 className="text-[2rem] lg:text-[3.5rem]">Trouvons l’animal fait pour votre quotidien.</h1>
            <p className="lead">Pet’Match part des besoins de chaque animal et de votre rythme de vie. Pas de coup de cœur sur photo : une vraie rencontre, accompagnée par le refuge.</p>
            <div className="flex flex-wrap gap-3"><a href="#/questionnaire" className="btn btn-main flex-1 sm:whitespace-nowrap lg:flex-none">Commencer mon profil · 8 min</a><a href="#/parrainer/kalou" className="btn btn-soft !hidden lg:!inline-flex">Parrainer un animal</a></div>
            <div className="hidden gap-2 lg:flex"><Pill tone="sauge" icon="check">Gratuit</Pill><Pill tone="ciel" icon="check">Hors-ligne</Pill><Pill tone="myrtille" icon="check">RGAA AA visé</Pill></div>
          </div>
        </section>
        <section id="comment" aria-labelledby="comment-titre" className="flex scroll-mt-6 flex-col gap-4 lg:gap-7"><h2 id="comment-titre" className="text-xl lg:text-[1.75rem]">Comment ça marche</h2>
          <ol className="grid gap-4 lg:grid-cols-3 lg:gap-5">
            {([["home", "myrtille", "Racontez votre quotidien", "Logement, rythme, foyer, budget : 8 minutes, sans bonne ni mauvaise réponse."], ["paw", "sauge", "Découvrez leurs besoins", "Énergie, sociabilité, soins et compatibilité, critère par critère."], ["chat", "beurre", "Échangez avec le refuge", "Messagerie, rencontre ou visio : le refuge décide et vous explique."]] as const).map(([icon, tone, title, text], index) => <li key={title} className="card flex items-center gap-3.5 lg:flex-col lg:items-start lg:!p-6"><IconTile icon={icon} tone={tone} size={46} /><div><h3 className="font-bold lg:text-lg">{index + 1}. {title}</h3><p className="hint lg:mt-2 lg:!text-[0.9375rem]">{text}</p></div></li>)}
          </ol>
        </section>
        <section aria-labelledby="attendent" className="flex flex-col gap-4 lg:gap-7"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="attendent" className="text-xl lg:text-[1.75rem]">Ils attendent près de vous</h2><a href="#/rencontres" className="link">Voir toutes les rencontres →</a></div>
          <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-3 lg:grid-cols-4 lg:gap-5">{preview.map((animal) => <li key={animal.id}><AnimalCard animal={animal} /></li>)}</ul>
        </section>
        <section className="flex flex-col gap-4 rounded-3xl bg-peche-doux p-5 lg:flex-row lg:items-center lg:p-8"><div className="flex-1"><h2 className="text-lg text-peche lg:text-[1.625rem]">Vous ne pouvez pas adopter ?</h2><p className="mt-1.5 leading-relaxed">Parrainez un animal en attendant sa famille. 80 % de votre don va à son refuge.</p></div><a href="#/parrainer/kalou" className="btn btn-soft">Parrainer un animal</a></section>
      </main>
      <footer className="border-t border-trait bg-white"><nav aria-label="Pied de page" className="mx-auto flex max-w-[78rem] flex-wrap gap-x-6 gap-y-3 px-6 py-6"><a href="#/refuge" className="link">Espace refuge</a><a href="#/boutique" className="link">Boutique solidaire</a><a href="mailto:contact@petmatch.fr" className="link">Nous écrire</a></nav></footer>
    </>
  );
}

export function Auth({ mode, shelter = false, onDone }: { mode: "connexion" | "inscription"; shelter?: boolean; onDone?: () => void }) {
  const { refresh } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [choice, setChoice] = useState(mode);
  const register = choice === "inscription" && !shelter;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    const result = await sendJson(register ? "/api/auth/register" : "/api/auth/login", register ? { name, email, password } : { email, password, role: shelter ? "shelter" : "adopter" });
    if (!result.error) await refresh();
    setPending(false);
    if (result.error) return setError(result.error);
    onDone?.();
  }

  const title = shelter ? "Espace refuge" : register ? "Créer mon compte" : "Me connecter";
  return (
    <>
      <header className="px-6 py-4"><Logo /></header>
      <main id="main-content" tabIndex={-1} className="mx-auto flex max-w-[28rem] flex-col gap-5 px-6 pb-12 lg:pt-8">
        <Back href="#/">Accueil</Back>
        <div className="flex flex-col gap-2"><p className="eyebrow">{shelter ? "Refuges et associations" : "Espace adoptant"}</p><h1 className="title">{title}</h1><p className="lead">{shelter ? "Connectez-vous pour gérer vos animaux et leurs candidatures." : "Votre compte sert à envoyer vos demandes et à suivre les réponses des refuges."}</p></div>
        <form onSubmit={submit} className="card flex flex-col gap-4">
          {register && <label className="font-semibold">Prénom<input type="text" autoComplete="given-name" required maxLength={80} className="field mt-2 font-normal" value={name} onChange={(event) => setName(event.target.value)} /></label>}
          <label className="font-semibold">Adresse e-mail<input type="email" autoComplete="email" required maxLength={254} className="field mt-2 font-normal" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="font-semibold">Mot de passe{register && <span className="hint font-normal"> (8 caractères minimum)</span>}<input type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : undefined} maxLength={128} className="field mt-2 font-normal" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <ErrorText>{error}</ErrorText>
          <button type="submit" className="btn btn-main" disabled={pending}>{pending ? "Envoi en cours…" : register ? "Créer mon compte" : "Me connecter"}</button>
        </form>
        {!shelter && <button type="button" className="btn btn-text" onClick={() => { setError(""); if (onDone) setChoice(register ? "connexion" : "inscription"); else go(register ? "connexion" : "inscription"); }}>{register ? "J’ai déjà un compte" : "Créer un compte"}</button>}
      </main>
    </>
  );
}
