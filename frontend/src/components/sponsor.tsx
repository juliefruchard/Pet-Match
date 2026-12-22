"use client";

import { useState } from "react";
import { AdopterShell } from "./adopter";
import { afterTax, type Animal, de, euros, plans, title } from "./data";
import { activityStore, go, useStore } from "./store";
import { Back, Callout, Heading, Icon, Illustration, Modal, Pill, Pills, Row, Status, useSession } from "./ui";

const period = (once: boolean) => (once ? "une fois" : "par mois");

export function Sponsor({ animal }: { animal: Animal }) {
  const [planId, setPlanId] = useState("calin");
  const plan = plans.find((item) => item.id === planId) ?? plans[1];
  return (
    <AdopterShell tab="rencontres" sub>
      <Back href="#/rencontres">Rencontres</Back>
      <form className="grid gap-6 lg:grid-cols-[4fr_5fr] lg:items-start lg:gap-10" onSubmit={(event) => { event.preventDefault(); go(`parrainer/${animal.id}/paiement/${plan.id}`); }}>
        <div className="flex flex-col gap-4">
          <Illustration label={`Portrait · ${animal.name}`} className="h-50 lg:h-80" />
          <Heading eyebrow="Parrainage" title="« Merci de m’aider en attendant ma famille. »">{animal.sponsorText ?? `${title(animal)}, attend sa famille (${animal.shelter}). Votre parrainage aide à financer ses soins.`}</Heading>
          <Pills tags={animal.traits} />
        </div>
        <div className="flex flex-col gap-5">
          <fieldset><legend className="display mb-3 text-xl lg:text-2xl">Choisissez votre formule</legend>
            <div className="flex flex-col gap-2.5">
              {plans.map((item) => (
                <label key={item.id} className="choice !items-start">
                  <input type="radio" name="plan" className="choice-input" checked={item.id === plan.id} onChange={() => setPlanId(item.id)} />
                  <span className="choice-dot" aria-hidden="true" />
                  <span className="flex flex-1 flex-col items-start gap-1">
                    <span className="flex w-full flex-wrap justify-between gap-x-3"><span className="choice-title">{item.name}</span><span className="font-bold">{item.amount} € {item.once ? "une fois" : "/ mois"}</span></span>
                    <span className="hint">{item.detail(animal.name)}</span>
                    <span className="text-[0.8125rem] font-semibold text-sauge">{euros(afterTax(item.amount))} après réduction d’impôt</span>
                    {item.id === "calin" && <span className="pill bg-myrtille !py-1 !text-xs text-white">Le plus choisi</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <section className="flex flex-col gap-2.5 rounded-3xl bg-sauge-doux p-5 text-sm" aria-labelledby="argent">
            <h2 id="argent" className="!font-sans text-base !tracking-normal text-sauge">Où va votre argent</h2>
            <span className="flex h-2.5 overflow-hidden rounded-full" aria-hidden="true"><span className="w-4/5 bg-sauge" /><span className="flex-1 bg-myrtille" /></span>
            <p className="font-medium">80 % au refuge {de(animal.name)} · 20 % à Pet’Match (hébergement et maintenance)</p>
            <p className="text-texte">Réduction d’impôt de 66 % sur les 80 % versés au refuge, sous réserve d’éligibilité.</p>
          </section>
          <div className="actions"><button type="submit" className="btn btn-main lg:w-full">Parrainer {animal.name} · {plan.amount} € {period(plan.once)}</button><p className="hint w-full text-center">Sans engagement : arrêtez quand vous voulez depuis votre profil.</p></div>
        </div>
      </form>
      <p className="hint">Envie d’aider autrement ? Découvrez la <a href="#/boutique" className="link !text-[0.8125rem] underline">boutique solidaire</a>.</p>
    </AdopterShell>
  );
}

export function Payment({ animal, planId }: { animal: Animal; planId?: string }) {
  const { user } = useSession();
  const { sponsorships } = useStore(activityStore);
  const [email, setEmail] = useState(user?.email ?? "");
  const plan = plans.find((item) => item.id === planId) ?? plans[1];
  const lines = [
    ["Montant", `${plan.amount} € ${period(plan.once)}`],
    ["Dont au refuge (80 %)", euros(plan.amount * 0.8)],
    ["Dont à Pet’Match (20 %)", euros(plan.amount * 0.2)],
    ["Coût réel après impôt", `${euros(afterTax(plan.amount))} ${period(plan.once)}`],
  ];
  return (
    <AdopterShell tab="rencontres" className="lg:!max-w-[44rem]" sub>
      <Back href={`#/parrainer/${animal.id}`}>Formules</Back>
      <Heading eyebrow="Paiement" title="Récapitulatif de votre parrainage" />
      <form className="flex flex-col gap-5" onSubmit={(event) => {
        event.preventDefault();
        activityStore.set({ sponsorships: [...sponsorships.filter((item) => item.animalId !== animal.id), { animalId: animal.id, plan: plan.id }] });
        go(`parrainer/${animal.id}/merci/${plan.id}`);
      }}>
        <div className="card">
          <div className="flex items-center gap-3 pb-3"><Illustration label={animal.name} mini className="!size-14" /><div><p className="font-bold">Formule {plan.name} · {animal.name}</p><p className="hint">{plan.once ? "Un seul versement" : "Mensuel, sans engagement"}</p></div></div>
          <dl>{lines.map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-t border-trait py-2.5"><dt className="text-discret">{label}</dt><dd className="font-bold">{value}</dd></div>)}</dl>
        </div>
        <Callout tone="beurre" title="Version de démonstration"><p>Le paiement HelloAsso n’est pas encore branché : aucun montant ne sera prélevé et aucun reçu ne sera envoyé.</p></Callout>
        <label className="font-semibold">E-mail pour le reçu fiscal<input type="email" autoComplete="email" required maxLength={254} className="field mt-2 font-normal" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <div className="actions"><button type="submit" className="btn btn-main">Simuler le don de {plan.amount} €</button><a href={`#/parrainer/${animal.id}`} className="btn btn-text">Changer de formule</a></div>
      </form>
    </AdopterShell>
  );
}

export function Thanks({ animal, planId }: { animal: Animal; planId?: string }) {
  const [message, setMessage] = useState("");
  const plan = plans.find((item) => item.id === planId) ?? plans[1];
  async function share() {
    const data = { title: "Pet’Match", text: `Je parraine ${animal.name} sur Pet’Match.`, url: `${window.location.origin}/#/parrainer/${animal.id}` };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        setMessage("Lien copié.");
      }
    } catch {
      // Partage annulé par la personne.
    }
  }
  return (
    <AdopterShell tab="rencontres" className="lg:!max-w-[60rem]">
      <div className="tone-peche mx-auto grid size-36 place-content-center justify-items-center gap-2 rounded-full border-[1.5px] border-dashed border-peche bg-peche-doux text-center font-mono text-xs text-peche"><Icon name="star" size={28} />Sticker<br />© Leny</div>
      <div className="flex flex-col gap-3 text-center"><h1 className="title">Merci, vous parrainez {animal.name} !</h1><p className="lead mx-auto max-w-xl">{animal.name} vous remercie à sa façon : avec beaucoup de queue qui remue. (Démonstration : aucun don n’a été prélevé.)</p></div>
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr] lg:items-start">
        <section className="card"><h2 className="mb-2 text-xl">Ce qui vous attend</h2>
          <Row icon="mail" tone="ciel" title="Votre reçu fiscal" detail="Par e-mail, à garder pour votre déclaration" />
          <Row icon="chat" tone="myrtille" title={`Des nouvelles ${de(animal.name)}`} detail="Photos et petits mots du refuge, une fois par mois" />
          <Row icon="gift" tone="peche" title="Votre sticker de la Bande à Match" detail="Par la poste, sous 10 jours" />
          <Row icon="star" tone="sauge" title="La carte « Mission accomplie »" detail={`Quand ${animal.name} trouvera sa famille, vous le saurez en premier`} />
        </section>
        <dl className="flex flex-col gap-2.5 rounded-3xl bg-creux p-5 text-[0.9375rem]">
          {[["Formule", `${plan.name} · ${plan.amount} € ${period(plan.once)}`], ["Coût réel après impôt", `${euros(afterTax(plan.amount))} ${period(plan.once)}`]].map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-discret">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
        </dl>
      </div>
      <Status>{message}</Status>
      <div className="actions justify-center"><a href="#/parrainages" className="btn btn-main">Voir mes parrainages</a><a href="#/rencontres" className="btn btn-soft">Continuer mes rencontres</a><button type="button" className="btn btn-text" onClick={share}><Icon name="share" size={16} />Partager le parrainage</button></div>
    </AdopterShell>
  );
}

export function Sponsorships({ animals }: { animals: Animal[] }) {
  const { sponsorships } = useStore(activityStore);
  const [dialog, setDialog] = useState("");
  const items = sponsorships.flatMap((item) => {
    const animal = animals.find((candidate) => candidate.id === item.animalId);
    const plan = plans.find((candidate) => candidate.id === item.plan);
    return animal && plan ? [{ animal, plan }] : [];
  });
  const monthly = items.filter(({ plan }) => !plan.once).reduce((sum, { plan }) => sum + plan.amount, 0);
  return (
    <AdopterShell tab="profil" className="lg:!max-w-[48rem]" sub>
      <Back href="#/profil">Profil</Back>
      <Heading eyebrow="Mes parrainages" title={items.length ? `Vous aidez ${items.length} ${items.length > 1 ? "animaux" : "animal"}` : "Vous n’avez pas encore de filleul"} />
      {!items.length ? <div className="actions"><a href="#/parrainer/kalou" className="btn btn-main">Parrainer un animal</a></div> : (
        <>
          <dl className="grid grid-cols-2 gap-2.5"><div className="rounded-2xl bg-myrtille-doux p-4"><dt className="text-sm text-myrtille">Chaque mois</dt><dd className="text-2xl font-bold">{euros(monthly)}</dd></div><div className="rounded-2xl bg-sauge-doux p-4"><dt className="text-sm text-sauge">Coût réel</dt><dd className="text-2xl font-bold">{euros(afterTax(monthly))}</dd></div></dl>
          <ul className="flex flex-col gap-3">
            {items.map(({ animal, plan }) => (
              <li key={animal.id}><a href={`#/parrainages/${animal.id}`} className="card flex items-center gap-3 !p-3.5"><Illustration label={animal.name} mini /><span className="flex-1"><span className="block font-bold">{animal.name}</span><span className="hint block">{plan.name} · {plan.amount} € {period(plan.once)}</span><span className="text-sm">Voir ses nouvelles</span></span>{animal.id === "oslo" && <span className="pill bg-myrtille text-white">Nouveau</span>}{animal.id === "kalou" && <Pill tone="ciel">À distance</Pill>}<span className="text-discret"><Icon name="right" size={18} /></span></a></li>
            ))}
          </ul>
          <h2 className="text-lg">Gérer</h2>
          <div className="flex flex-col gap-2.5">
            <Row boxed icon="cal" tone="myrtille" title="Prochain prélèvement" detail="Aucun : le paiement n’est pas encore branché" />
            <Row boxed icon="file" tone="sauge" title="Mes reçus fiscaux" detail="Aucun reçu pour le moment" />
            <Row boxed icon="x" tone="peche" title="Arrêter un parrainage" detail="Sans frais, à tout moment" onClick={() => setDialog("stop")} />
          </div>
        </>
      )}
      <Modal open={Boolean(dialog)} onOpenChange={() => setDialog("")} title="Arrêter un parrainage">
        <p className="lead">Choisissez le parrainage à arrêter. L’arrêt est immédiat et sans frais.</p>
        {items.map(({ animal }) => <button key={animal.id} type="button" className="btn btn-soft" onClick={() => { activityStore.set({ sponsorships: sponsorships.filter((item) => item.animalId !== animal.id) }); setDialog(""); }}>Arrêter pour {animal.name}</button>)}
      </Modal>
    </AdopterShell>
  );
}

export function News({ animal }: { animal: Animal }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [status, setStatus] = useState("");
  if (animal.id !== "oslo") return (
    <AdopterShell tab="profil" className="lg:!max-w-[48rem]" sub>
      <Back href="#/parrainages">Mes parrainages</Back>
      <Heading eyebrow="Nouvelles" title={`Bientôt des nouvelles ${de(animal.name)}`}>Le refuge partage des photos et quelques mots une fois par mois. Vous serez prévenu·e.</Heading>
      <Illustration label={animal.name} className="h-55" />
    </AdopterShell>
  );
  return (
    <AdopterShell tab="profil" className="lg:!max-w-[48rem]" sub>
      <Back href="#/parrainages">Mes parrainages</Back>
      <Heading eyebrow="Nouvelles de janvier" title="« J’ai appris à attendre seul 3 heures ! »" />
      <Illustration label="Oslo au refuge" className="h-55 lg:h-80" />
      <p className="leading-relaxed">Ce mois-ci, j’ai fait 4 séances avec l’éducatrice et j’ai gagné une heure de calme quand je suis seul. Grâce à vous, j’ai aussi un promeneur deux fois par semaine. Je me sens prêt pour ma famille !</p>
      <p className="hint">Écrit avec Sophie, Les Pattes ouvertes · 2 janvier 2027</p>
      <section><h2 className="mb-2 text-lg">Ce que votre don a financé</h2><dl>{[["Séances d’éducation", "4"], ["Sorties avec un promeneur", "8"], ["Vaccin de rappel", "Fait"]].map(([label, value]) => <div key={label} className="flex justify-between border-t border-trait py-2.5"><dt className="text-discret">{label}</dt><dd className="font-bold">{value}</dd></div>)}</dl></section>
      <Status>{status}</Status>
      <div className="flex flex-col gap-3 sm:flex-row"><button type="button" className="btn btn-soft sm:flex-1" onClick={() => setOpen(true)}>Envoyer un mot à Oslo</button><a href="#/parrainages/oslo/mission" className="btn btn-text">Voir la suite de son histoire</a></div>
      <Modal open={open} onOpenChange={setOpen} title="Un mot pour Oslo">
        <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); setOpen(false); setWord(""); setStatus("Merci ! Sophie lira votre mot à Oslo."); }}>
          <label className="font-semibold">Votre mot<textarea required maxLength={300} className="field mt-2 min-h-24 font-normal" value={word} onChange={(event) => setWord(event.target.value)} /></label>
          <button type="submit" className="btn btn-main">Envoyer</button>
        </form>
      </Modal>
    </AdopterShell>
  );
}

export function Mission() {
  const { sponsorships } = useStore(activityStore);
  const stop = () => activityStore.set({ sponsorships: sponsorships.filter((item) => item.animalId !== "oslo") });
  return (
    <AdopterShell tab="profil" className="lg:!max-w-[48rem]">
      <Illustration label="Oslo dans sa nouvelle famille" className="h-55 lg:h-80" />
      <Heading eyebrow="Mission accomplie" title="Oslo a trouvé sa famille !">Après 6 mois au refuge, Oslo est parti vivre avec Marc, près des monts du Lyonnais. Votre parrainage l’a aidé à être prêt. Votre carte « Mission accomplie » arrive par la poste.</Heading>
      <section className="card"><h2 className="mb-1.5 !font-sans text-base !tracking-normal">Et maintenant ?</h2><p className="lead !text-[0.9375rem]">Votre parrainage s’arrête automatiquement. Vous pouvez le reporter sur un animal qui attend depuis longtemps.</p></section>
      <div className="actions"><a href="#/parrainer/biscotte" className="btn btn-main" onClick={stop}>Parrainer Biscotte · 14 mois d’attente</a><a href="#/parrainages" className="btn btn-text" onClick={stop}>Arrêter là, merci !</a></div>
    </AdopterShell>
  );
}
