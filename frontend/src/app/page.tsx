"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";
import { AnimalSheet, Decline, Explain, Favorites, Followup, Meetings, Messages, Profile, Progress, Request } from "@/components/adopter";
import { sendJson } from "@/components/api";
import { Assistant } from "@/components/assistant";
import { de, demoAnimals, fromApi } from "@/components/data";
import { Auth, Home } from "@/components/public";
import { Questionnaire, questionnaireTitle } from "@/components/questionnaire";
import { Shelter, shelterTitle } from "@/components/shelter";
import { Shop } from "@/components/shop";
import { Mission, News, Payment, Sponsor, Sponsorships, Thanks } from "@/components/sponsor";
import { clearPersonalData, go, prefsStore, useRoute, useStore } from "@/components/store";
import { Logo, SessionContext, type User, useScreen } from "@/components/ui";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };

const titles: Record<string, string> = {
  rencontres: "Vos rencontres", favoris: "Mes favoris", messages: "Messages", adoption: "Mon adoption", profil: "Mon profil",
  parrainages: "Mes parrainages", boutique: "La boutique solidaire", connexion: "Me connecter", inscription: "Créer mon compte",
};
/** Écrans où l'assistant est proposé : ni formulaire, ni paiement, ni espace refuge. */
const assistantScreens = ["", "rencontres", "favoris", "fiche", "repere", "adoption", "profil", "parrainages"];
/** Écrans contenant des informations personnelles. */
const privateScreens = ["demande", "messages", "adoption", "profil", "parrainages"];

function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <header className="px-6 py-4"><Logo /></header>
      <main id="main-content" tabIndex={-1} className="mx-auto flex max-w-xl flex-col items-start gap-5 px-6 py-10"><h1 className="title">{title}</h1>{children}</main>
    </>
  );
}

export default function App() {
  const route = useRoute();
  const [screen = "", id, part, extra] = route;
  const prefs = useStore(prefsStore);
  const [animals, setAnimals] = useState(demoAnimals);
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [install, setInstall] = useState<InstallEvent | null>(null);

  const refresh = useCallback(async () => {
    const payload = await fetch("/api/auth/me").then((response) => (response.ok ? response.json() : { user: null })).catch(() => ({ user: null }));
    setUser(payload.user ?? null);
  }, []);

  const logout = useCallback(async () => {
    const { error } = await sendJson("/api/auth/logout", {});
    if (error) return error;
    clearPersonalData();
    setUser(null);
    go("");
    return null;
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => (response.ok ? response.json() : { user: null }))
      .then((payload) => setUser(payload.user ?? null))
      .catch(() => setUser(null));
    fetch("/api/animals?limit=24")
      .then((response) => (response.ok ? response.json() : []))
      .then((rows: Array<Record<string, unknown>>) => setAnimals([...demoAnimals, ...rows.map(fromApi)]))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);

  useEffect(() => {
    const { dataset } = document.documentElement;
    dataset.text = prefs.text;
    dataset.contrast = String(prefs.contrast);
    dataset.reading = String(prefs.reading);
    dataset.calm = String(prefs.calm);
  }, [prefs]);

  const animal = animals.find((item) => item.id === id);
  const locked = privateScreens.includes(screen) && user?.role !== "adopter";
  const shelterLocked = screen === "refuge" && user?.role !== "shelter";
  const waiting = (locked || shelterLocked) && user === undefined;

  const animalTitles: Record<string, string> = {
    fiche: animal?.name ?? "", repere: `Comprendre le repère ${de(animal?.name ?? "")}`, renoncer: "Pas pour moi aujourd’hui",
    demande: `Rencontrer ${animal?.name}`, parrainer: `Parrainer ${animal?.name}`,
  };
  const title = locked || shelterLocked ? "Me connecter" : screen === "questionnaire" ? questionnaireTitle(id) : screen === "refuge" ? shelterTitle(id) : animalTitles[screen] ?? titles[screen] ?? "";
  useScreen(title, `${route.join("/")}|${locked || shelterLocked}|${waiting}`);

  function render() {
    if (!screen) return <Home animals={animals} />;
    if (waiting) return <Message title="Chargement…" />;
    if (shelterLocked) return <Auth key="refuge" shelter mode="connexion" />;
    if (locked) return <Auth key="prive" mode="inscription" onDone={() => undefined} />;

    switch (screen) {
      case "connexion":
      case "inscription":
        return <Auth key={screen} mode={screen} onDone={undefined} />;
      case "questionnaire": return <Questionnaire part={id} animals={animals} />;
      case "rencontres": return <Meetings animals={animals} />;
      case "favoris": return <Favorites animals={animals} />;
      case "messages": return <Messages key={id} id={id} />;
      case "adoption": return id === "suivi" ? <Followup /> : <Progress />;
      case "profil": return <Profile onInstall={install && (async () => { await install.prompt(); await install.userChoice; setInstall(null); })} />;
      case "boutique": return <Shop />;
      case "refuge": return <Shelter key={id} section={id} />;
      case "parrainages":
        if (!id) return <Sponsorships animals={animals} />;
        if (part === "mission") return <Mission />;
        if (animal) return <News animal={animal} />;
    }
    if (animal) {
      switch (screen) {
        case "fiche": return <AnimalSheet key={id} animal={animal} />;
        case "repere": return <Explain key={id} animal={animal} />;
        case "renoncer": return <Decline key={id} animal={animal} />;
        case "demande": return <Request key={id} animal={animal} />;
        case "parrainer":
          if (part === "paiement") return <Payment key={id} animal={animal} planId={extra} />;
          if (part === "merci") return <Thanks key={id} animal={animal} planId={extra} />;
          return <Sponsor key={id} animal={animal} />;
      }
    }
    if (!loaded) return <Message title="Chargement…" />;
    return <Message title="Cette page n’existe pas"><p className="lead">L’animal a peut-être trouvé sa famille.</p><a href="#/rencontres" className="btn btn-main">Voir les rencontres</a></Message>;
  }

  // Une personne connectée n'a plus rien à faire sur les écrans de connexion.
  useEffect(() => {
    if (user && (screen === "connexion" || screen === "inscription")) go(user.role === "shelter" ? "refuge" : "rencontres");
  }, [user, screen]);

  return (
    <SessionContext value={{ user, refresh, logout }}>
      <a
        className="skip-link" href="#main-content"
        onClick={(event) => {
          event.preventDefault(); // le hash de l'URL sert à la navigation entre écrans
          const main = document.getElementById("main-content");
          main?.focus();
          main?.scrollIntoView();
        }}
      >
        Aller au contenu principal
      </a>
      {render()}
      {assistantScreens.includes(screen) && !locked && <Assistant key={user?.id ?? "visiteur"} raised={Boolean(screen)} />}
    </SessionContext>
  );
}
