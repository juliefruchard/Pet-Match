"use client";

import { useState } from "react";
import { AdopterShell } from "./adopter";
import { Back, Heading, Modal } from "./ui";

const supportProducts = [
  { name: "Planche de stickers", type: "stickers", price: "8 €", description: "8 stickers illustrés de la Bande à Match." },
  { name: "Tote bag câlin", type: "bag", price: "18 €", description: "Coton 220 g, grand format quotidien." },
  { name: "T-shirt adopté", type: "shirt", price: "24 €", description: "Coton doux, coupe unisexe." },
  { name: "Porte-clés empreinte", type: "key", price: "7 €", description: "Empreinte-cœur en métal brossé." },
  { name: "Distributeur de sacs", type: "poop", price: "12 €", description: "Compact, clipsable à la laisse." },
  { name: "Gamelle Pet'Match", type: "bowl", price: "15 €", description: "Acier émaillé, antidérapante." },
  { name: "Laisse avec cœur", type: "leash", price: "22 €", description: "Sangle résistante, poignée confortable." },
  { name: "Lumière balade", type: "light", price: "14 €", description: "Bande lumineuse rechargeable pour les sorties." },
];

function SupportIllustration({ type }: { type: string }) {
  return (
    <svg viewBox="0 0 220 180" className="h-full w-full" fill="none" stroke="#2B2838" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {type === "stickers" && (
        <>
          <rect x="34" y="28" width="152" height="124" rx="12" fill="#FFFFFF" />
          <circle cx="70" cy="70" r="22" fill="#F6C3AE" /><circle cx="132" cy="70" r="22" fill="#BBD7F0" /><circle cx="98" cy="116" r="22" fill="#A9D0B8" />
          <path d="M62 70c5 5 11 5 16 0M124 70c5 5 11 5 16 0M90 116c5 5 11 5 16 0" />
        </>
      )}
      {type === "bag" && (
        <>
          <path d="M64 64h92l10 92H54l10-92Z" fill="#FFFFFF" /><path d="M82 66c0-27 56-27 56 0" /><path d="M78 112c18-18 46-18 64 0M110 84c-14 14-22 18-22 18 19 5 39 5 58 0 0 0-8-4-22-18" fill="#F6C3AE" />
        </>
      )}
      {type === "shirt" && (
        <>
          <path d="M82 42 58 56l-20 34 28 16 18-22v70h92v-70l18 22 28-16-20-34-24-14-32 14H82Z" fill="#FFFFFF" />
          <path d="M110 84c-10 10-16 16-16 16 21 7 42 7 63 0 0 0-6-6-16-16M110 84c0-17 31-17 31 0" fill="#F6C3AE" />
        </>
      )}
      {type === "key" && (
        <>
          <circle cx="110" cy="70" r="30" fill="#FFFFFF" /><circle cx="110" cy="70" r="30" /><circle cx="110" cy="70" r="10" fill="#F2DC8C" /><path d="M110 100v45h20" /><ellipse cx="110" cy="150" rx="44" ry="16" fill="#BBD7F0" />
        </>
      )}
      {type === "poop" && (
        <>
          <rect x="72" y="44" width="76" height="92" rx="38" fill="#FFFFFF" /><circle cx="110" cy="82" r="28" fill="#F6C3AE" /><path d="M98 84c8 8 16 8 24 0M110 84l-8 12h16l-8-12Z" /><path d="M88 136h44" />
        </>
      )}
      {type === "bowl" && (
        <>
          <ellipse cx="110" cy="70" rx="72" ry="22" fill="#FFFFFF" /><path d="M38 70c5 68 139 68 144 0" fill="#BBD7F0" /><path d="M82 118h56M110 84c-14 14-22 18-22 18 19 5 39 5 58 0 0 0-8-4-22-18" fill="#F6C3AE" />
        </>
      )}
      {type === "leash" && (
        <>
          <path d="M42 42c56 6 92 30 126 82" /><rect x="118" y="112" width="56" height="34" rx="17" fill="#F6C3AE" /><circle cx="146" cy="129" r="8" /><path d="M42 42c-10 15 10 30 22 17" />
        </>
      )}
      {type === "light" && (
        <>
          <rect x="54" y="62" width="112" height="38" rx="19" fill="#FFFFFF" /><rect x="54" y="62" width="112" height="38" rx="19" /><circle cx="82" cy="81" r="8" fill="#F2DC8C" /><circle cx="110" cy="81" r="8" fill="#F2DC8C" /><circle cx="138" cy="81" r="8" fill="#F2DC8C" /><path d="M110 100v38M92 138h36" />
        </>
      )}
    </svg>
  );
}

const price = (product: (typeof supportProducts)[number]) => Number(product.price.replace(/[^0-9]/g, ""));

export function Shop() {
  const [cart, setCart] = useState<Array<(typeof supportProducts)[number]>>([]);
  const [open, setOpen] = useState(false);
  const total = cart.reduce((sum, item) => sum + price(item), 0);
  const count = `${cart.length} article${cart.length > 1 ? "s" : ""}`;
  const order = `Bonjour,\n\nJe souhaite commander :\n${cart.map((item) => `- ${item.name} — ${item.price}`).join("\n")}\n\nTotal : ${total} €\n`;
  return (
    <AdopterShell tab="" header={<button type="button" className="btn btn-soft !min-h-11 !px-4 !py-2" onClick={() => setOpen(true)} aria-label={`Panier : ${count}`}>Panier <strong>{cart.length}</strong></button>}>
      <Back href="#/">Accueil</Back>
      <Heading eyebrow="Solidarité utile" title="La boutique solidaire">Chaque objet aide concrètement les refuges partenaires : 80 % financent les soins des animaux.</Heading>
      <p role="status" className="sr-only">{cart.length ? `Panier : ${count}, total ${total} €` : ""}</p>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {supportProducts.map((product) => (
          <li key={product.name} className="card flex flex-col gap-3">
            <div className="grid h-40 place-items-center rounded-2xl bg-vide p-3"><SupportIllustration type={product.type} /></div>
            <h2 className="text-lg">{product.name}</h2>
            <p className="hint flex-1">{product.description}</p>
            <div className="flex items-center justify-between"><strong>{product.price}</strong><button type="button" className="btn btn-main !min-h-11 !px-4 !py-2" aria-label={`Ajouter ${product.name} au panier`} onClick={() => setCart([...cart, product])}>Ajouter</button></div>
          </li>
        ))}
      </ul>
      <Modal open={open} onOpenChange={setOpen} title="Mon panier">
        {!cart.length ? <p className="lead">Votre panier est prêt à accueillir un objet solidaire.</p> : (
          <>
            <ul className="divide-y divide-trait">{cart.map((item, index) => <li key={`${item.name}-${index}`} className="flex items-center gap-3 py-2.5"><span className="flex-1 font-semibold">{item.name}</span><span>{item.price}</span><button type="button" className="link min-h-11" aria-label={`Retirer ${item.name}`} onClick={() => setCart(cart.filter((_, other) => other !== index))}>Retirer</button></li>)}</ul>
            <p className="flex justify-between text-lg font-bold"><span>Total</span><span>{total} €</span></p>
            <a className="btn btn-main" href={`mailto:contact@petmatch.fr?subject=${encodeURIComponent("Commande solidaire Pet’Match")}&body=${encodeURIComponent(order)}`}>Envoyer ma demande</a>
          </>
        )}
      </Modal>
    </AdopterShell>
  );
}
