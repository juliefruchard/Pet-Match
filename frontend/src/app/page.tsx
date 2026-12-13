"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Role = "adopter" | "shelter" | "support";

const fallbackAnimals = [
  {
    id: "demo-oslo",
    name: "Oslo",
    meta: "Croisé berger · 4 ans",
    place: "Refuge Les Pattes ouvertes",
    match: 89,
    species: "Chien",
  },
  {
    id: "demo-pistache",
    name: "Pistache",
    meta: "Lapine · 2 ans",
    place: "Les Petites Oreilles",
    match: 87,
    species: "Lapin",
  },
  {
    id: "demo-minette",
    name: "Minette",
    meta: "Chat européen · 11 ans",
    place: "Les Moustaches",
    match: 84,
    species: "Chat",
  },
];

function AnimalIllustration({ species, name, size = "large" }: { species: string; name?: string; size?: "large" | "small" }) {
  const normalized = species.toLowerCase();
  const positions: Record<string, [number, number]> = {
    chien: [0, 0],
    chat: [1, 0],
    lapin: [2, 0],
    cochondinde: [0, 1],
    hamster: [1, 1],
    rat: [2, 1],
    furet: [0, 2],
    perruche: [1, 2],
    tortue: [2, 2],
  };
  const key = normalized.replace(/[-' ]/g, "");
  const [column, row] = positions[key] ?? positions.chien;
  const variantSeed = [...(name ?? species)].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 3;
  const variantClass = `species-variant-${variantSeed}`;
  return (
    <div className={`animal-illustration species-sheet ${size} ${variantClass}`} role="img" aria-label={`Illustration de ${species}`}>
      <div className="species-sheet-window">
        <Image
          src="/illustrations/especes-petmatch.jpg"
          alt=""
          width={768}
          height={768}
          unoptimized
          priority={size === "large"}
          draggable="false"
          style={{
            width: "300%",
            height: "300%",
            left: `${column * -100}%`,
            top: `${row * -100}%`,
          }}
        />
      </div>
    </div>
  );
}

function PawMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 58c-13 0-20-7-20-16 0-8 8-13 20-13s20 5 20 13c0 9-7 16-20 16Z"
        fill="#B4532F"
      />
      <ellipse cx="15" cy="20" rx="7" ry="9" fill="#B4532F" />
      <ellipse cx="49" cy="20" rx="7" ry="9" fill="#B4532F" />
      <ellipse cx="27" cy="11" rx="7" ry="9" fill="#B4532F" />
      <ellipse cx="38" cy="11" rx="7" ry="9" fill="#B4532F" />
      <path
        d="M32 49c-5-4-8-7-8-11 0-4 3-7 8-3 5-4 8-1 8 3 0 4-3 7-8 11Z"
        fill="#FFF8EF"
      />
    </svg>
  );
}

function Icon({
  name,
  size = 20,
}: {
  name: "heart" | "compass" | "message" | "paw" | "profile" | "grid" | "home" | "users" | "calendar" | "hand" | "search";
  size?: number;
}) {
  const paths: Record<typeof name, React.ReactNode> = {
    heart: <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78a5.5 5.5 0 0 0 1.06-8.84Z" />,
    compass: <><circle cx="12" cy="12" r="9" /><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" /></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" /><path d="M8 9h8M8 13h5" /></>,
    paw: <><path d="M11 7.5c0 1.38-1.12 2.5-2.5 2.5S6 8.88 6 7.5 7.12 5 8.5 5 11 6.12 11 7.5ZM18 7.5c0 1.38-1.12 2.5-2.5 2.5S13 8.88 13 7.5 14.12 5 15.5 5 18 6.12 18 7.5Z" /><path d="M12 10c-4 0-7 3-7 7 0 2.2 1.8 4 4 4 1.3 0 2.1-.8 3-.8s1.7.8 3 .8c2.2 0 4-1.8 4-4 0-4-3-7-7-7Z" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    hand: <><path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v7M10 11V6a2 2 0 0 0-4 0v8" /><path d="M6 14c-2-1-4 1-3 3l4 4h8a5 5 0 0 0 5-5v-3a2 2 0 0 0-4 0v1" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function AdoptantView({ onHome }: { onHome: () => void }) {
  const [selected, setSelected] = useState(0);
  const [view, setView] = useState<"meetings" | "profile" | "heart" | "messages" | "adoption" | "detail" | "application" | "sponsor">("profile");
  const [filterOpen, setFilterOpen] = useState(false);
  const [applicationSent, setApplicationSent] = useState(false);
  const [animals, setAnimals] = useState(fallbackAnimals);
  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [housing, setHousing] = useState("Appartement");
  const [experience, setExperience] = useState("Déjà adopté");

  async function submitAdopterAuth() {
    setAuthError("");
    const body = authMode === "register"
      ? { name: authName, email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword };
    const response = await fetch(
      `/api/auth/${authMode}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      },
    );
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setAuthError(payload.message ?? "Connexion impossible");
      return;
    }
    setAuthenticated(true);
  }

  async function submitApplication() {
    if (animal.id.startsWith("api-") || animal.id.startsWith("demo-")) {
      setApplicationSent(true);
      return;
    }
    await fetch(`/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        animalId: animal.id,
        compatibilityScore: animal.match,
        message: "Je souhaite rencontrer cet animal.",
      }),
    }).catch(() => undefined);
    setApplicationSent(true);
  }

  useEffect(() => {
    fetch(`/api/animals?limit=24`)
      .then((response) => {
        if (!response.ok) throw new Error("API indisponible");
        return response.json();
      })
      .then((rows: Array<Record<string, unknown>>) => {
        if (!rows.length) return;
        setAnimals(
          rows.slice(0, 24).map((row, index) => {
            const rawSpecies = `${String(row.species ?? "")} ${String(row.breed ?? "")}`.toLowerCase();
            const species =
              rawSpecies.includes("lapin") ? "Lapin" :
              rawSpecies.includes("chat") || rawSpecies.includes("européen") || rawSpecies.includes("siamois") || rawSpecies.includes("bengal") ? "Chat" :
              rawSpecies.includes("furet") ? "Furet" :
              rawSpecies.includes("hamster") ? "Hamster" :
              rawSpecies.includes("rat") ? "Rat" :
              rawSpecies.includes("perruche") || rawSpecies.includes("oiseau") ? "Perruche" :
              rawSpecies.includes("tortue") ? "Tortue" :
              rawSpecies.includes("cochon") ? "Cochon d'Inde" :
              "Chien";
            return {
              id: String(row.id ?? `api-${index}`),
              name: String(row.name ?? "Animal"),
              meta: `${species} · ${String(row.age_text ?? "Âge à confirmer")}`,
              place: String(row.shelter_name ?? "Association partenaire"),
              match: [89, 87, 84, 82, 79, 76][index % 6],
              species,
            };
          }),
        );
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((response) => response.ok ? response.json() : { user: null })
      .then((payload: { user?: { role?: string } | null }) => {
        if (payload.user?.role === "adopter") setAuthenticated(true);
      })
      .catch(() => undefined);
  }, []);

  const animal = animals[selected % animals.length];

  if (!authenticated) {
    return (
      <div className="login-shell adopter-login">
        <section className="login-brand">
          <button className="brand login-brand-button" onClick={onHome} aria-label="Retour à l'accueil">
            <PawMark size={54} />
            <span>Pet&apos;Match</span>
          </button>
          <p>Partez d’un quotidien réel pour rencontrer les animaux qui peuvent vraiment vous convenir.</p>
        </section>
        <main className="login-card">
          <p className="eyebrow">Espace adoptant</p>
          <h1>{authMode === "register" ? "Créer mon profil" : "Me connecter"}</h1>
          {authMode === "register" && (
            <label><span>Prénom</span><input value={authName} onChange={(event) => setAuthName(event.target.value)} placeholder="Camille" /></label>
          )}
          <label><span>Adresse e-mail</span><input type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="camille@example.fr" /></label>
          <label><span>Mot de passe</span><input type="password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="8 caractères minimum" /></label>
          {authError && <p className="auth-error">{authError}</p>}
          <button className="primary-full" onClick={submitAdopterAuth}>{authMode === "register" ? "Créer mon compte" : "Me connecter"}</button>
          <button className="text-full" onClick={() => setAuthMode(authMode === "register" ? "login" : "register")}>
            {authMode === "register" ? "J’ai déjà un compte" : "Créer un compte"}
          </button>
        </main>
      </div>
    );
  }

  if (view === "profile") {
    return (
      <div className="flow-shell">
        <header className="flow-header"><button onClick={() => setView("meetings")} aria-label="Retour">‹</button><h1>Mon bilan de vie</h1><span>Corrigible</span></header>
        <main className="profile-flow">
          <section className="welcome-card"><PawMark size={44} /><div><p>Les bases sont posées</p><h2>Votre quotidien réel</h2></div></section>
          <div className="life-form">
            <label><span>Temps disponible pour les sorties</span><strong>30 min / jour</strong><input type="range" min="0" max="180" defaultValue="30" /></label>
            <label><span>Absence en semaine</span><strong>6 h / jour</strong><input type="range" min="0" max="12" defaultValue="6" /></label>
            <label><span>Logement</span><strong>{housing}</strong><div className="option-row"><button className={housing === "Appartement" ? "selected" : ""} onClick={() => setHousing("Appartement")}>Appartement</button><button className={housing === "Maison" ? "selected" : ""} onClick={() => setHousing("Maison")}>Maison</button></div></label>
            <label><span>Expérience avec les chiens</span><strong>{experience}</strong><div className="option-row"><button className={experience === "Débutante" ? "selected" : ""} onClick={() => setExperience("Débutante")}>Débutante</button><button className={experience === "Déjà adopté" ? "selected" : ""} onClick={() => setExperience("Déjà adopté")}>Déjà adopté</button></div></label>
          </div>
          <button className="primary-full" onClick={() => setView("meetings")}>Mettre à jour mon bilan</button>
        </main>
        <AdoptantNav view={view} setView={setView} />
      </div>
    );
  }

  if (view === "detail") {
    return (
      <div className="flow-shell detail-shell">
        <header className="flow-header"><button onClick={() => setView("meetings")} aria-label="Retour">‹</button><h1>{animal.name}</h1><button className="share-button" aria-label="Partager" onClick={() => {
          if (navigator.share) {
            navigator.share({ title: `${animal.name} · Pet'Match`, text: `Découvrez ${animal.name} sur Pet'Match.`, url: window.location.href }).catch(() => undefined);
          } else {
            navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
          }
        }}>↗</button></header>
        <main className="animal-detail">
          <div className="detail-photo"><AnimalIllustration species={animal.species} name={animal.name} /><span>89 % compatible</span></div>
          <section className="detail-copy"><p className="eyebrow">Je suis {animal.name}</p><h2>J’aime explorer, renifler et apprendre.</h2><p>Les changements brusques m’inquiètent. Les routines m’aident à prendre confiance. Un appartement peut me convenir si mes sorties sont assurées.</p></section>
          <section className="need-comparison">
            <p className="eyebrow">Notre rythme</p>
            <div className="comparison-row"><span>Vous pouvez sortir</span><strong>30 min <small>/ jour</small></strong></div>
            <div className="comparison-track"><span style={{ width: "20%" }} /></div>
            <div className="comparison-row need"><span>{animal.name} a besoin de</span><strong>1 h 30 <small>/ jour</small></strong></div>
            <div className="comparison-track large"><span style={{ width: "100%" }} /></div>
            <p className="need-note">Un extérieur sécurisé ne remplace pas les promenades.</p>
          </section>
          <section className="detail-needs"><div><span>Logement</span><strong>Appartement possible</strong></div><div><span>Solitude</span><strong>À construire</strong></div><div><span>Foyer</span><strong>Calme</strong></div></section>
          <button className="primary-full" onClick={() => setView("application")}>Demander une rencontre</button>
          <button className="text-full" onClick={() => setView("meetings")}>Pas pour moi aujourd’hui</button>
        </main>
      </div>
    );
  }

  if (view === "application") {
    return (
      <div className="flow-shell">
        <header className="flow-header"><button onClick={() => setView("detail")} aria-label="Retour">‹</button><h1>{applicationSent ? "Demande envoyée" : "Votre demande"}</h1><span /></header>
        <main className="application-flow">
          {applicationSent ? (
            <section className="sent-state"><div className="sent-mark"><Icon name="heart" size={34} /></div><h2>Votre demande a été envoyée</h2><p>Le refuge pourra prendre rendez-vous pour une première rencontre.</p><strong>Prochaine étape · La réponse de Sophie</strong><button className="primary-full" onClick={() => setView("messages")}>Voir ma candidature</button></section>
          ) : (
            <>
              <section className="application-animal"><AnimalIllustration species={animal.species} size="small" /><div><span>Demande pour</span><strong>{animal.name}</strong><small>{animal.place}</small></div></section>
              <label className="message-field"><span>Votre message au refuge</span><textarea defaultValue="Je télétravaille deux jours par semaine et connais un voisin qui peut aider aux promenades les jours où je suis absente." /></label>
              <section className="shared-balance"><span>Informations partagées</span><strong>Bilan de vie · 30 min / jour · 6 h d’absence</strong></section>
              <p className="application-disclaimer">Une demande ouvre un échange. Elle ne réserve pas l’animal.</p>
              <button className="primary-full" onClick={submitApplication}>Envoyer ma demande</button>
            </>
          )}
        </main>
      </div>
    );
  }

  if (view === "heart" || view === "messages" || view === "adoption" || view === "sponsor") {
    const titles = { heart: "Mes coups de cœur", messages: "Mes conversations", adoption: "Mon adoption", sponsor: "Mes filleuls" };
    return (
      <div className="flow-shell">
        <header className="flow-header simple"><h1>{titles[view]}</h1></header>
        <main className="simple-flow">
          {view === "heart" && <button className="saved-row" onClick={() => setView("detail")}><AnimalIllustration species={animals[0].species} size="small" /><div><strong>{animals[0].name}</strong><span>89 % compatible</span></div><b>›</b></button>}
          {view === "messages" && <button className="saved-row" onClick={() => setView("messages")}><div className="conversation-avatar">SO</div><div><strong>Sophie · Les Pattes ouvertes</strong><span>Comment le relais pourrait-il fonctionner ?</span></div><b>›</b></button>}
          {view === "adoption" && <section className="adoption-timeline"><p>Suivi post-adoption</p><h2>Oslo prend ses marques</h2>{["J+3 · Premiers jours", "J+21 · Les routines", "J+90 · Bilan"].map((step, i) => <div className={i === 0 ? "done" : ""} key={step}><span>{i + 1}</span><strong>{step}</strong></div>)}</section>}
          {view === "sponsor" && <button className="saved-row" onClick={() => setView("meetings")}><AnimalIllustration species="Chien" size="small" /><div><strong>Kalou</strong><span>Guadeloupe · Ti Chien Solidarité</span></div><b>›</b></button>}
        </main>
        <AdoptantNav view={view} setView={setView} />
      </div>
    );
  }

  return (
    <div className="adoptant-shell">
      <header className="adoptant-header">
        <button className="brand brand-button" onClick={onHome} aria-label="Retour à l'accueil">
          <PawMark />
          <span>Pet&apos;Match</span>
        </button>
        <button className="filter-button" aria-label="Ouvrir les filtres" onClick={() => setFilterOpen(true)}>
          <Icon name="search" size={18} />
          <span>Filtres</span>
        </button>
      </header>

      <main className="meetings">
        <div className="meeting-progress">
          <span>Rencontres du jour</span>
          <strong>6 sur 15</strong>
        </div>

        <article className="animal-card">
          <div className="animal-photo">
            <AnimalIllustration species={animal.species} name={animal.name} />
            <div className="photo-badges">
              {selected === 0 && <span>Longtemps en attente</span>}
              {selected === 1 && <span>À adopter en binôme</span>}
              {selected === 2 && <span>Senior</span>}
            </div>
            <button className="photo-detail" aria-label={`Voir l'histoire de ${animal.name}`} onClick={() => setView("detail")}>
              Voir mon histoire
            </button>
          </div>

          <div className="animal-content">
            <div className="animal-heading">
              <div>
                <h1>{animal.name}</h1>
                <p>{animal.meta}</p>
              </div>
              <div className="match-score" aria-label={`${animal.match} pour cent compatible`}>
                <strong>{animal.match}%</strong>
                <span>compatible</span>
              </div>
            </div>

            <p className="animal-quote">
              « J’ai besoin d’un foyer calme pour prendre confiance. »
            </p>

            <div className="criteria">
              <span><b>1 h</b> rythme</span>
              <span><b>Zen</b> logement</span>
              <span><b>Calme</b> foyer</span>
            </div>
          </div>

          <div className="card-actions">
            <button
              className="round-action pass"
              aria-label="Pas pour moi aujourd'hui"
              onClick={() => setSelected((selected + 1) % animals.length)}
            >
              <span>×</span>
            </button>
            <button className="round-action sponsor" aria-label="Parrainer cet animal" onClick={() => setView("sponsor")}>
              <Icon name="hand" size={23} />
            </button>
            <button
              className="round-action meet"
              aria-label="Je veux rencontrer cet animal"
              onClick={() => setView("application")}
            >
              <Icon name="heart" size={23} />
            </button>
          </div>
        </article>
      </main>

      <AdoptantNav view="meetings" setView={setView} />
      {filterOpen && <div className="modal-backdrop" onClick={() => setFilterOpen(false)}><section className="filter-sheet" onClick={(event) => event.stopPropagation()}><header><h2>Affiner les rencontres</h2><button onClick={() => setFilterOpen(false)}>×</button></header><div className="filter-options"><button>Chiens</button><button>Chats</button><button>NAC</button><button className="selected">Tous les animaux</button></div><label><span>Espèce</span></label><label><span>Distance maximum</span><strong>50 km</strong></label><button className="primary-full" onClick={() => setFilterOpen(false)}>Voir les rencontres</button></section></div>}
      <button className="detail-access" onClick={() => setView("detail")}>Voir le détail</button>
    </div>
  );
}

function AdoptantNav({
  view,
  setView,
}: {
  view: string;
  setView: (
    view:
      | "meetings"
      | "profile"
      | "heart"
      | "messages"
      | "adoption"
      | "detail"
      | "application"
      | "sponsor",
  ) => void;
}) {
  return (
    <nav className="adopter-nav" aria-label="Navigation adoptant">
      <button className={view === "meetings" ? "active" : ""} onClick={() => setView("meetings")}><Icon name="compass" /><span>Rencontres</span></button>
      <button className={view === "heart" ? "active" : ""} onClick={() => setView("heart")}><Icon name="heart" /><span>Coups de cœur</span></button>
      <button className={view === "messages" ? "active" : ""} onClick={() => setView("messages")}><Icon name="message" /><span>Messages</span></button>
      <button className={view === "adoption" ? "active" : ""} onClick={() => setView("adoption")}><Icon name="paw" /><span>Mon adoption</span></button>
      <button className={view === "profile" ? "active" : ""} onClick={() => setView("profile")}><Icon name="profile" /><span>Profil</span></button>
    </nav>
  );
}

function RefugeSectionView({
  section,
  setSection,
  onHome,
}: {
  section: "applications" | "agenda" | "animals" | "followup";
  setSection: (section: "dashboard" | "applications" | "agenda" | "animals" | "followup" | "conversation") => void;
  onHome: () => void;
}) {
  const copy = {
    applications: {
      eyebrow: "Candidatures",
      title: "Dossiers à examiner",
      text: "Les demandes complètes sont classées selon leur compatibilité avec les besoins de l’animal.",
    },
    animals: {
      eyebrow: "Animaux",
      title: "Fiches des adoptés",
      text: "Centralisez les histoires, besoins, médias et statuts de chaque animal.",
    },
    agenda: {
      eyebrow: "Rencontres",
      title: "Agenda des visites",
      text: "Préparez les rencontres, balades et visites de pré-adoption.",
    },
    followup: {
      eyebrow: "Post-adoption",
      title: "Suivi des familles",
      text: "Revenez sur les premiers jours, les routines et les difficultés d’installation.",
    },
  }[section];

  const rows =
    section === "applications"
      ? [
          ["Inès M.", "Oslo", "89 %", "À examiner"],
          ["Louis R.", "Kalou", "88 %", "Entretien"],
          ["Claire D.", "Pistache", "86 %", "Nouveau"],
        ]
      : section === "animals"
        ? [
            ["Oslo", "Chien · 4 ans", "Disponible", "89 %"],
            ["Pistache", "Lapine · 2 ans", "Disponible", "87 %"],
            ["Minette", "Chat · 11 ans", "Longue attente", "84 %"],
          ]
        : section === "agenda"
          ? [
              ["Mercredi 14 h", "Oslo · Balade", "Camille M.", "À confirmer"],
              ["Vendredi 10 h", "Pistache · Visite", "Claire D.", "Confirmée"],
              ["Samedi 15 h", "Minette · Rencontre", "Gérard P.", "Confirmée"],
            ]
          : [
              ["J+3", "Oslo", "Camille M.", "À compléter"],
              ["J+21", "Minette", "Gérard P.", "À prévoir"],
              ["J+90", "Kalou", "Louis R.", "Terminé"],
            ];

  return (
    <div className="refuge-shell refuge-section-shell">
      <aside className="refuge-sidebar">
        <button className="brand refuge-brand brand-button" onClick={onHome} aria-label="Retour à l'accueil">
          <PawMark size={32} /><span>Pet&apos;Match</span>
        </button>
        <nav aria-label="Navigation refuge">
          <button onClick={() => setSection("dashboard")}><Icon name="grid" /><span>Tableau de bord</span></button>
          <button className={section === "animals" ? "active" : ""} onClick={() => setSection("animals")}><Icon name="paw" /><span>Animaux</span></button>
          <button className={section === "applications" ? "active" : ""} onClick={() => setSection("applications")}><Icon name="users" /><span>Candidatures</span><b>12</b></button>
          <button className={section === "agenda" ? "active" : ""} onClick={() => setSection("agenda")}><Icon name="calendar" /><span>Agenda</span></button>
          <button onClick={() => setSection("applications")}><Icon name="home" /><span>Familles d&apos;accueil</span></button>
          <button className={section === "followup" ? "active" : ""} onClick={() => setSection("followup")}><Icon name="hand" /><span>Suivi post-adoption</span></button>
        </nav>
      </aside>
      <main className="refuge-main">
        <header className="refuge-header">
          <div><p>{copy.eyebrow}</p><h1>{copy.title}</h1></div>
          <div className="header-actions">
            {section === "animals" && <button className="add-button" onClick={() => setSection("animals")}>+ Ajouter un animal</button>}
            {section === "agenda" && <button className="add-button" onClick={() => setSection("agenda")}>+ Proposer un créneau</button>}
          </div>
        </header>
        <section className="refuge-list-view">
          <p>{copy.text}</p>
          <div className="refuge-list">
            {rows.map((row) => (
              <article key={row.join("-")}>
                <div className="avatar">{row[0].slice(0, 2).toUpperCase()}</div>
                <div><strong>{row[0]}</strong><span>{row[1]}</span></div>
                <span>{row[2]}</span>
                <b>{row[3]}</b>
                <button onClick={() => section === "applications" ? setSection("applications") : setSection(section)} aria-label={`Ouvrir ${row[0]}`}>›</button>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function RefugeView({ onHome }: { onHome: () => void }) {
  const [refugeView, setRefugeView] = useState<"dashboard" | "applications" | "agenda" | "animals" | "followup" | "conversation">("dashboard");
  const [loggedIn, setLoggedIn] = useState(false);
  const [shelterEmail, setShelterEmail] = useState("");
  const [shelterPassword, setShelterPassword] = useState("");
  const [shelterAuthError, setShelterAuthError] = useState("");
  const [chatMessage, setChatMessage] = useState("");
  const [chatSent, setChatSent] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((response) => response.ok ? response.json() : { user: null })
      .then((payload: { user?: { role?: string } | null }) => {
        if (payload.user?.role === "shelter") setLoggedIn(true);
      })
      .catch(() => undefined);
  }, []);

  async function loginShelter() {
    setShelterAuthError("");
    const response = await fetch(`/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: shelterEmail, password: shelterPassword, role: "shelter" }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setShelterAuthError(payload.message ?? "Connexion refuge impossible");
      return;
    }
    setLoggedIn(true);
  }

  if (!loggedIn) {
    return (
      <div className="login-shell">
        <section className="login-brand">
          <button className="brand login-brand-button" onClick={onHome} aria-label="Retour à l'accueil">
            <PawMark size={54} />
            <span>Pet&apos;Match</span>
          </button>
          <p>L’espace des structures qui mettent les besoins de l’animal au premier plan.</p>
        </section>
        <main className="login-card">
          <p className="eyebrow">Espace refuge</p>
          <h1>Bienvenue, Sandrine</h1>
          <p>Connectez-vous pour gérer vos animaux et leurs candidatures.</p>
          <label><span>Adresse e-mail</span><input type="email" value={shelterEmail} onChange={(event) => setShelterEmail(event.target.value)} placeholder="sandrine@refuge.fr" /></label>
          <label><span>Mot de passe</span><input type="password" value={shelterPassword} onChange={(event) => setShelterPassword(event.target.value)} placeholder="8 caractères minimum" /></label>
          {shelterAuthError && <p className="auth-error">{shelterAuthError}</p>}
          <button className="primary-full" onClick={loginShelter}>Accéder au tableau de bord</button>
        </main>
      </div>
    );
  }

  if (refugeView === "applications" || refugeView === "agenda" || refugeView === "animals" || refugeView === "followup") {
    return (
      <RefugeSectionView
        section={refugeView}
        setSection={setRefugeView}
        onHome={onHome}
      />
    );
  }

  if (refugeView === "conversation") {
    return (
      <div className="refuge-conversation">
        <header className="conversation-header"><button onClick={() => setRefugeView("applications")} aria-label="Retour">‹</button><div><span>Dossier adoptant</span><strong>Camille avec Oslo</strong></div><button aria-label="Informations">···</button></header>
        <main className="conversation-layout">
          <aside className="conversation-profile"><div className="avatar large">CM</div><h2>Camille M.</h2><p>Appartement · 30 min / jour · 6 h d’absence</p><dl><div><dt>Expérience</dt><dd>Déjà adopté</dd></div><div><dt>Foyer</dt><dd>Calme, seule</dd></div><div><dt>Statut</dt><dd>Demande reçue</dd></div></dl></aside>
          <section className="chat-panel">
            <div className="chat-messages">
              <article className="message theirs"><span>Camille</span><p>Je télétravaille deux jours par semaine et connais un voisin qui peut aider aux promenades.</p></article>
              {chatSent && <article className="message ours"><span>Sophie</span><p>{chatMessage || "Je propose une balade au refuge pour faire connaissance."}</p></article>}
              {!chatSent && <article className="message ours"><span>Sophie</span><p>Comment ce relais fonctionnerait-il les jours où vous êtes absente ?</p></article>}
            </div>
            <div className="chat-actions"><button onClick={() => { setChatMessage("Pouvez-vous préciser comment le relais fonctionnera les jours où vous êtes absente ?"); setChatSent(true); }}>Demander des précisions</button><button onClick={() => { setChatMessage("Je propose une balade au refuge pour faire connaissance."); setChatSent(true); }}>Proposer une balade</button></div>
            <form className="chat-input" onSubmit={(event) => { event.preventDefault(); if (chatMessage.trim()) setChatSent(true); }}>
              <input aria-label="Message" value={chatMessage} onChange={(event) => setChatMessage(event.target.value)} placeholder="Écrire à Camille…" />
              <button type="submit">Envoyer</button>
            </form>
          </section>
        </main>
      </div>
    );
  }

  const refugeActiveView = refugeView as string;

  return (
    <div className="refuge-shell">
      <aside className="refuge-sidebar">
        <button className="brand refuge-brand brand-button" onClick={onHome} aria-label="Retour à l'accueil">
          <PawMark size={32} />
          <span>Pet&apos;Match</span>
        </button>
        <nav aria-label="Navigation refuge">
          <button className={refugeActiveView === "dashboard" ? "active" : ""} onClick={() => setRefugeView("dashboard")}><Icon name="grid" /><span>Tableau de bord</span></button>
          <button className={refugeActiveView === "animals" ? "active" : ""} onClick={() => setRefugeView("animals")}><Icon name="paw" /><span>Animaux</span></button>
          <button className={refugeActiveView === "applications" ? "active" : ""} onClick={() => setRefugeView("applications")}><Icon name="users" /><span>Candidatures</span><b>12</b></button>
          <button className={refugeActiveView === "agenda" ? "active" : ""} onClick={() => setRefugeView("agenda")}><Icon name="calendar" /><span>Agenda</span></button>
          <button onClick={() => setRefugeView("applications")}><Icon name="home" /><span>Familles d&apos;accueil</span></button>
          <button className={refugeActiveView === "followup" ? "active" : ""} onClick={() => setRefugeView("followup")}><Icon name="hand" /><span>Suivi post-adoption</span></button>
        </nav>
        <div className="refuge-profile">
          <div className="avatar">RT</div>
          <div><strong>Refuge des Tilleuls</strong><span>Sandrine · Responsable</span></div>
        </div>
      </aside>

      <main className="refuge-main">
        <header className="refuge-header">
          <div>
            <p>Bonjour Sandrine,</p>
            <h1>Votre tableau de bord</h1>
          </div>
          <div className="header-actions">
            <button className="search-button" aria-label="Rechercher" onClick={() => setRefugeView("applications")}><Icon name="search" /></button>
            <button className="add-button" onClick={() => setRefugeView("animals")}>+ Ajouter un animal</button>
          </div>
        </header>

        <section className="metrics" aria-label="Indicateurs">
          <article><span>À traiter</span><strong>12</strong><small>+3 aujourd&apos;hui</small></article>
          <article><span>Rencontres</span><strong>8</strong><small>Cette semaine</small></article>
          <article><span>Suivis en retard</span><strong>3</strong><small>À contacter</small></article>
          <article><span>En attente</span><strong>6</strong><small>Depuis 6 mois</small></article>
        </section>

        <section className="refuge-grid">
          <article className="applications-panel">
            <div className="panel-heading">
              <div><p>Candidatures prioritaires</p><h2>Familles compatibles</h2></div>
              <button onClick={() => setRefugeView("applications")}>Voir tout</button>
            </div>

            {[
              ["Inès M.", "Biscotte", "91%", "En attente", "IM"],
              ["Louis R.", "Kalou", "88%", "À confirmer", "LR"],
              ["Claire D.", "Pistache", "86%", "Nouveau", "CD"],
            ].map(([name, animalName, score, status, initials]) => (
              <div className="application-row" key={name}>
                <div className="avatar">{initials}</div>
                <div className="application-person"><strong>{name}</strong><span>Pour {animalName}</span></div>
                <div className="application-score"><strong>{score}</strong><span>compatible</span></div>
                <span className={`status ${status === "Nouveau" ? "new" : ""}`}>{status}</span>
                <button aria-label={`Ouvrir la candidature de ${name}`} onClick={() => setRefugeView(name === "Inès M." ? "conversation" : "applications")}>›</button>
              </div>
            ))}
          </article>

          <article className="alerts-panel">
            <div className="panel-heading">
              <div><p>Suivi post-adoption</p><h2>À surveiller</h2></div>
            </div>
            <div className="alert-item">
              <div className="alert-dot"></div>
              <div><strong>Biscotte</strong><p>Suivi J+21 à prévoir</p></div>
              <button onClick={() => setRefugeView("followup")}>Voir</button>
            </div>
            <div className="alert-item">
              <div className="alert-dot blue"></div>
              <div><strong>Minette</strong><p>Famille d&apos;accueil à relancer</p></div>
              <button onClick={() => setRefugeView("followup")}>Voir</button>
            </div>
            <div className="followup-card">
              <PawMark size={28} />
              <div><strong>50 adoptions</strong><span>Objectif pilote de 2027</span></div>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

const supportProducts = [
  { name: "Planche de stickers", type: "stickers", price: "8 €", description: "8 stickers illustrés de la Bande à Match." },
  { name: "Tote bag câlin", type: "bag", price: "18 €", description: "Coton 220 g, grand format quotidien." },
  { name: "T-shirt adopté", type: "shirt", price: "24 €", description: "Coton doux, coupe unisexe." },
  { name: "Porte-clés empreinte", type: "key", price: "7 €", description: "Empreinte-cœur en métal brossé." },
  { name: "Distributeur de sacs", type: "poop", price: "12 €", description: "Compact, clipsable à la laisse." },
  { name: "Gamelle Pet'Match", type: "bowl", price: "15 €", description: "Acier émaillé, antidérapante." },
  { name: "Laisse avec cœur", type: "leash", price: "22 €", description: "Sangle résistante, poignée confortable." },
  { name: "Lumière balade", type: "light", price: "14 €", description: "Bande lumineuse rechargeable pour les sorties." },
];

function SupportIllustration({ type }: { type: string }) {
  return (
    <svg viewBox="0 0 220 180" fill="none" stroke="#3E2C23" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {type === "stickers" && (
        <>
          <rect x="34" y="28" width="152" height="124" rx="12" fill="#FFF8EF" />
          <circle cx="70" cy="70" r="22" fill="#F4A582" /><circle cx="132" cy="70" r="22" fill="#A9C7E3" /><circle cx="98" cy="116" r="22" fill="#8FB39A" />
          <path d="M62 70c5 5 11 5 16 0M124 70c5 5 11 5 16 0M90 116c5 5 11 5 16 0" />
        </>
      )}
      {type === "bag" && (
        <>
          <path d="M64 64h92l10 92H54l10-92Z" fill="#FFF8EF" /><path d="M82 66c0-27 56-27 56 0" /><path d="M78 112c18-18 46-18 64 0M110 84c-14 14-22 18-22 18 19 5 39 5 58 0 0 0-8-4-22-18" fill="#F4A582" />
        </>
      )}
      {type === "shirt" && (
        <>
          <path d="M82 42 58 56l-20 34 28 16 18-22v70h92v-70l18 22 28-16-20-34-24-14-32 14H82Z" fill="#FFF8EF" />
          <path d="M110 84c-10 10-16 16-16 16 21 7 42 7 63 0 0 0-6-6-16-16M110 84c0-17 31-17 31 0" fill="#F4A582" />
        </>
      )}
      {type === "key" && (
        <>
          <circle cx="110" cy="70" r="30" fill="#FFF8EF" /><circle cx="110" cy="70" r="30" /><circle cx="110" cy="70" r="10" fill="#F6CF6B" /><path d="M110 100v45h20" /><ellipse cx="110" cy="150" rx="44" ry="16" fill="#A9C7E3" />
        </>
      )}
      {type === "poop" && (
        <>
          <rect x="72" y="44" width="76" height="92" rx="38" fill="#FFF8EF" /><circle cx="110" cy="82" r="28" fill="#F4A582" /><path d="M98 84c8 8 16 8 24 0M110 84l-8 12h16l-8-12Z" /><path d="M88 136h44" />
        </>
      )}
      {type === "bowl" && (
        <>
          <ellipse cx="110" cy="70" rx="72" ry="22" fill="#FFF8EF" /><path d="M38 70c5 68 139 68 144 0" fill="#A9C7E3" /><path d="M82 118h56M110 84c-14 14-22 18-22 18 19 5 39 5 58 0 0 0-8-4-22-18" fill="#F4A582" />
        </>
      )}
      {type === "leash" && (
        <>
          <path d="M42 42c56 6 92 30 126 82" /><rect x="118" y="112" width="56" height="34" rx="17" fill="#F4A582" /><circle cx="146" cy="129" r="8" /><path d="M42 42c-10 15 10 30 22 17" />
        </>
      )}
      {type === "light" && (
        <>
          <rect x="54" y="62" width="112" height="38" rx="19" fill="#FFF8EF" /><rect x="54" y="62" width="112" height="38" rx="19" /><circle cx="82" cy="81" r="8" fill="#F6CF6B" /><circle cx="110" cy="81" r="8" fill="#F6CF6B" /><circle cx="138" cy="81" r="8" fill="#F6CF6B" /><path d="M110 100v38M92 138h36" />
        </>
      )}
    </svg>
  );
}

function SupportView({ onBack }: { onBack: () => void }) {
  const [cartItems, setCartItems] = useState<Array<(typeof supportProducts)[number]>>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const cartCount = cartItems.length;
  const cartTotal = cartItems.reduce((total, item) => total + Number(item.price.replace(/[^0-9]/g, "")), 0);

  return (
    <main className="support-shell">
      <header className="support-header">
        <button className="support-back" onClick={onBack} aria-label="Retour à l'accueil">‹ Retour</button>
        <button className="brand brand-button" onClick={onBack} aria-label="Retour à l'accueil"><PawMark size={32} /><span>Pet&apos;Match</span></button>
        <button className="support-cart" onClick={() => setCartOpen(true)} aria-label={`Panier : ${cartCount} article${cartCount > 1 ? "s" : ""}`}>Panier <strong>{cartCount}</strong></button>
      </header>

      <section className="support-hero">
        <div>
          <p className="eyebrow">Solidarité utile</p>
          <h1>Soutenez-nous</h1>
          <p>Chaque objet aide concrètement les refuges partenaires : soins, stérilisation, transport et accompagnement.</p>
        </div>
        <PawMark size={86} />
      </section>

      <section className="support-products" aria-label="Objets solidaires">
        {supportProducts.map((product) => (
          <article className="support-card" key={product.name}>
            <div className="support-art"><SupportIllustration type={product.type} /><span>Solidaire</span></div>
            <div className="support-card-copy">
              <h2>{product.name}</h2>
              <p>{product.description}</p>
              <div><strong>{product.price}</strong><button onClick={() => setCartItems((items) => [...items, product])} aria-label={`Ajouter ${product.name} au panier`}>Ajouter</button></div>
            </div>
          </article>
        ))}
      </section>

      <section className="support-impact">
        <PawMark size={44} />
        <div><p className="eyebrow">Notre promesse</p><h2>80 % financent les soins des adoptés</h2></div>
      </section>

      {cartOpen && (
        <div className="modal-backdrop support-cart-backdrop" role="presentation" onMouseDown={() => setCartOpen(false)}>
          <aside className="support-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" onMouseDown={(event) => event.stopPropagation()}>
            <header><h2 id="cart-title">Mon panier</h2><button onClick={() => setCartOpen(false)} aria-label="Fermer le panier">×</button></header>
            {cartItems.length === 0 ? (
              <p className="cart-empty">Votre panier est prêt à accueillir un objet solidaire.</p>
            ) : (
              <>
                <ul>
                  {cartItems.map((item, index) => (
                    <li key={`${item.name}-${index}`}><SupportIllustration type={item.type} /><div><strong>{item.name}</strong><span>{item.price}</span></div><button onClick={() => setCartItems((items) => items.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Retirer ${item.name}`}>Retirer</button></li>
                  ))}
                </ul>
                <div className="cart-total"><span>Total</span><strong>{cartTotal} €</strong></div>
                <a className="primary-full cart-checkout" href={`mailto:contact@petmatch.fr?subject=${encodeURIComponent("Commande solidaire Pet'Match")}&body=${encodeURIComponent(`Bonjour,\n\nJe souhaite commander :\n${cartItems.map((item) => `- ${item.name} — ${item.price}`).join("\n")}\n\nTotal : ${cartTotal} €\n`)}`}>Envoyer ma demande</a>
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}

export default function Home() {
  const [role, setRole] = useState<Role | null>(null);
  const [landingOpen, setLandingOpen] = useState(true);
  const [installPrompt, setInstallPrompt] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }) | null
  >(null);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> });
    };
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
  }, []);

  async function installApplication() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  if (role === "adopter") return <AdoptantView onHome={() => { setRole(null); setLandingOpen(true); }} />;
  if (role === "shelter") return <RefugeView onHome={() => { setRole(null); setLandingOpen(true); }} />;
  if (role === "support") return <SupportView onBack={() => { setRole(null); setLandingOpen(true); }} />;

  if (landingOpen) {
    return (
      <main className="landing-shell">
        <header className="landing-header">
          <button className="landing-brand" onClick={() => setLandingOpen(true)} aria-label="Pet'Match, accueil">
            <PawMark size={38} /><span>Pet&apos;Match</span>
          </button>
          <nav aria-label="Navigation principale">
            <a href="#solution">La solution</a>
            <a href="#fonctionnement">Comment ça marche</a>
            <a href="#acteurs">Pour qui ?</a>
          </nav>
          <div className="landing-actions">
            <button className="landing-support" onClick={() => setRole("support")}>Soutenir</button>
            <button className="landing-enter" onClick={() => setLandingOpen(false)}>Entrer dans l&apos;app</button>
          </div>
        </header>

        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-copy">
            <p className="eyebrow">Adoption responsable</p>
            <h1 id="landing-title">Trouver la bonne famille,<br /><em>pas juste une famille.</em></h1>
            <p className="landing-intro">Pet&apos;Match part des besoins réels de chaque adopté pour préparer des rencontres plus sereines, durables et adaptées.</p>
            <div className="landing-hero-actions">
              <button className="landing-primary" onClick={() => setLandingOpen(false)}>Découvrir l&apos;application</button>
              <a className="landing-secondary" href="#fonctionnement">Voir comment ça marche</a>
            </div>
            <div className="landing-trust">
              <span><strong>30 min</strong> contre 1 h 30</span>
              <span><strong>89 %</strong> explicables</span>
              <span><strong>J+3</strong> à J+90</span>
            </div>
          </div>
          <div className="landing-hero-art" aria-label="Illustration Pet'Match">
            <div className="hero-orbit orbit-one"><AnimalIllustration species="Chien" size="small" /></div>
            <div className="hero-orbit orbit-two"><AnimalIllustration species="Chat" size="small" /></div>
            <div className="hero-main-animal"><AnimalIllustration species="Chien" /></div>
            <div className="hero-match"><PawMark size={25} /><strong>89 %</strong><span>Compatible</span></div>
          </div>
        </section>

        <section className="landing-proof" id="solution" aria-labelledby="proof-title">
          <p className="eyebrow">Une autre façon d’adopter</p>
          <h2 id="proof-title">Le coup de cœur attire l’œil.<br />Le quotidien décide de l’adoption.</h2>
          <div className="landing-proof-grid">
            <article><span>01</span><h3>On écoute l’adopté</h3><p>Rythme, logement, solitude, santé, cohabitation et expérience rendent visibles les besoins réels.</p></article>
            <article><span>02</span><h3>On comprend l’adoptant</h3><p>Un bilan simple raconte le quotidien tel qu’il est, sans juger ni demander de se perfectionner.</p></article>
            <article><span>03</span><h3>On prépare la rencontre</h3><p>Le score ouvre la discussion : il n’impose jamais une décision ni ne remplace le refuge.</p></article>
          </div>
        </section>

        <section className="landing-process" id="fonctionnement" aria-labelledby="process-title">
          <div className="landing-section-heading">
            <div><p className="eyebrow">Simple et transparent</p><h2 id="process-title">Du quotidien à la rencontre</h2></div>
            <button onClick={() => setLandingOpen(false)}>Je commence</button>
          </div>
          <div className="landing-steps">
            <article><div className="step-number">1</div><AnimalIllustration species="Chat" /><h3>Présentez votre quotidien</h3><p>Un questionnaire court sur votre rythme, votre logement et votre foyer.</p></article>
            <article><div className="step-number">2</div><AnimalIllustration species="Chien" /><h3>Découvrez des rencontres compatibles</h3><p>Les besoins de l’adopté apparaissent avant une simple liste d’animaux.</p></article>
            <article><div className="step-number">3</div><AnimalIllustration species="Lapin" /><h3>Échangez avec le refuge</h3><p>Une demande ouvre une conversation, une rencontre et un suivi après l’adoption.</p></article>
          </div>
        </section>

        <section className="landing-actors" id="acteurs" aria-labelledby="actors-title">
          <div className="landing-actors-copy">
            <p className="eyebrow">Pensé pour toutes les familles</p>
            <h2 id="actors-title">Une solution utile aux deux côtés du lien.</h2>
          </div>
          <div className="landing-actor-grid">
            <article>
              <div className="actor-icon">Adopter</div>
              <h3>Adoptants</h3>
              <p>Fiches compréhensibles, score explicable, candidature visible et accompagnement J+3, J+21, J+90.</p>
              <button onClick={() => setLandingOpen(false)}>Trouver un compagnon</button>
            </article>
            <article>
              <div className="actor-icon">Gérer</div>
              <h3>Refuges</h3>
              <p>Fiches centralisées, candidatures présélectionnées, agenda des rencontres et suivi post-adoption.</p>
              <button onClick={() => { setLandingOpen(false); setRole("shelter"); }}>Accéder au refuge</button>
            </article>
            <article>
              <div className="actor-icon">Aider</div>
              <h3>Parrains</h3>
              <p>Objets solidaires et parrainages pour soutenir les soins en attendant une famille définitive.</p>
              <button onClick={() => setRole("support")}>Soutenir le projet</button>
            </article>
          </div>
        </section>

        <section className="landing-cta">
          <PawMark size={64} />
          <div><p className="eyebrow">Une adoption, pas une vente</p><h2>Partons des besoins de l’adopté.</h2></div>
          <button onClick={() => setLandingOpen(false)}>Entrer dans Pet&apos;Match</button>
        </section>

        <footer className="landing-footer">
          <div className="brand"><PawMark size={30} /><span>Pet&apos;Match</span></div>
          <p>Une adoption plus sereine pour les animaux, les familles et les refuges.</p>
          <button onClick={() => setLandingOpen(false)}>Accéder à l&apos;application</button>
        </footer>
      </main>
    );
  }

  return (
    <main className="entry-shell">
      <section className="entry-brand">
        <button className="entry-brand-button" onClick={() => setLandingOpen(true)} aria-label="Retour à la page d'accueil">
          <PawMark size={48} /><div><span>Pet&apos;Match</span><small>Trouver la bonne famille, pas juste une famille.</small></div>
        </button>
      </section>
      <section className="entry-content">
        <div className="entry-sticker">
          <AnimalIllustration species="Chien" size="small" />
          <span>Bienvenue chez<br />Pet&apos;Match</span>
        </div>
        <p className="eyebrow">Votre aventure commence ici</p>
        <h1>Qui êtes-vous ?</h1>
        <p className="entry-intro">Choisissez votre espace pour découvrir une adoption fondée sur la compatibilité.</p>
        <div className="entry-options">
          <button className="entry-card adopter-entry" onClick={() => setRole("adopter")}><span className="entry-icon"><Icon name="heart" size={28} /></span><div><strong>Je suis adoptant</strong><p>Présentez-moi votre mode de vie et trouvez des animaux compatibles.</p></div><b>›</b></button>
          <button className="entry-card shelter-entry" onClick={() => setRole("shelter")}><span className="entry-icon"><Icon name="grid" size={28} /></span><div><strong>Je suis un refuge</strong><p>Gérez vos fiches, vos candidatures et les suivis post-adoption.</p></div><b>›</b></button>
          <button className="entry-card support-entry" onClick={() => setRole("support")}><span className="entry-icon"><Icon name="hand" size={28} /></span><div><strong>Soutenez-nous</strong><p>Objets solidaires, stickers, accessoires utiles et initiatives locales.</p></div><b>›</b></button>
        </div>
        <button className="install-app-button" onClick={installApplication} disabled={!installPrompt}>
          {installPrompt ? "Télécharger l’application" : "Application installable sur cet appareil"}
        </button>
      </section>
    </main>
  );
}
