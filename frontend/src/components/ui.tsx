"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { createContext, type CSSProperties, type ReactNode, useContext, useEffect, useId, useRef } from "react";
import { type Animal, type Gauge as GaugeData, type Tag, type Tone, title as animalTitle } from "./data";

export type User = { id: string; name: string; email: string; role: "adopter" | "shelter" };
type Session = {
  /** undefined tant que la session n'a pas été vérifiée. */
  user: User | null | undefined;
  refresh: () => Promise<void>;
  logout: () => Promise<string | null>;
};
export const SessionContext = createContext<Session>({
  user: undefined,
  refresh: async () => {},
  logout: async () => null,
});
export const useSession = () => useContext(SessionContext);

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const style = { "--icon": `url(/icons/${name}.svg)`, width: `${size / 16}rem`, height: `${size / 16}rem` } as CSSProperties;
  return <span className="icon" style={style} aria-hidden="true" />;
}

export function IconTile({ icon, tone, size = 40 }: { icon: string; tone: Tone; size?: number }) {
  return (
    <span
      className={`tinted tone-${tone} grid flex-none place-items-center rounded-xl`}
      style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
    >
      <Icon name={icon} size={size / 2} />
    </span>
  );
}

export function Logo({ href = "#/" }: { href?: string }) {
  return (
    <a href={href} className="flex items-center gap-2.5" aria-label="Pet’Match, accueil">
      <span className="tinted tone-myrtille grid size-9 place-items-center rounded-xl"><Icon name="logo" /></span>
      <span className="display text-xl">Pet’Match</span>
    </a>
  );
}

export function Pill({ tone, icon, children }: { tone: Tone; icon?: string; children: ReactNode }) {
  return <span className={`pill tinted tone-${tone}`}>{icon && <Icon name={icon} size={14} />}{children}</span>;
}

export function Pills({ tags }: { tags: Tag[] }) {
  if (!tags.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((tag) => <li key={tag.label} className="flex"><Pill tone={tag.tone} icon={tag.icon}>{tag.label}</Pill></li>)}
    </ul>
  );
}

/**
 * Emplacement réservé aux illustrations de Leny. Quand elles seront livrées,
 * remplacer le contenu de ce composant par l'image correspondante.
 */
export function Illustration({ label, className = "", mini = false }: { label: string; className?: string; mini?: boolean }) {
  if (mini) return <span className={`placeholder placeholder-mini ${className}`} aria-hidden="true"><small>© Leny</small></span>;
  return (
    <div className={`placeholder ${className}`} role="img" aria-label={`${label}, illustration à venir`}>
      <Icon name="pen" size={24} />
      <span>{label}</span>
      <small>© Illustration : Leny</small>
    </div>
  );
}

export function Callout({ tone, icon = "info", title, children }: { tone: Tone; icon?: string; title: string; children: ReactNode }) {
  return (
    <div className={`tone-${tone} flex gap-3 rounded-[1.125rem] p-4`} style={{ background: "var(--soft)" }}>
      <span style={{ color: "var(--tone)" }}><Icon name={icon} /></span>
      <div className="min-w-0 flex-1 text-sm leading-relaxed">
        <p className="text-[0.9375rem] font-bold" style={{ color: "var(--tone)" }}>{title}</p>
        {children}
      </div>
    </div>
  );
}

export function Gauge({ gauge }: { gauge: GaugeData }) {
  return (
    <li className={`tone-${gauge.tone} flex items-center gap-3`}>
      <IconTile icon={gauge.icon} tone={gauge.tone} />
      <div className="flex-1">
        <p className="flex flex-wrap justify-between gap-x-3 text-[0.9375rem] font-semibold">
          {gauge.label}
          <span className="text-[0.8125rem] font-medium" style={{ color: "var(--tone)" }}>{gauge.text}<span className="sr-only">, {gauge.level} sur 5</span></span>
        </p>
        <Level value={gauge.level} tone={gauge.tone} />
      </div>
    </li>
  );
}

export function Level({ value, tone, compact = false }: { value: number; tone: Tone; compact?: boolean }) {
  return (
    <span className={`tone-${tone} flex ${compact ? "gap-1" : "mt-1.5 gap-1"}`} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className={compact ? "h-1.5 w-1.5 rounded-full lg:w-4" : "h-1.5 flex-1 rounded-full"}
          style={{ background: step <= value ? "var(--tone)" : "var(--color-vide)" }}
        />
      ))}
    </span>
  );
}

export function Bar({ value, tone }: { value: number; tone: Tone }) {
  return (
    <span className={`tone-${tone} block h-1.5 overflow-hidden rounded-full bg-vide`} aria-hidden="true">
      <span className="block h-full rounded-full" style={{ width: `${value}%`, background: "var(--tone)" }} />
    </span>
  );
}

export function Back({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="flex min-h-8 items-center gap-1.5 self-start font-semibold lg:text-sm lg:text-myrtille">
      <Icon name="back" size={18} />{children}
    </a>
  );
}

export function Heading({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="title">{title}</h1>
      {children && <p className="lead">{children}</p>}
    </div>
  );
}

/** Ligne « icône, titre, détail » ; lien, bouton ou simple information. */
export function Row({ icon, tone, title, detail, href, onClick, boxed = false }: {
  icon: string; tone: Tone; title: string; detail?: string; href?: string; onClick?: () => void; boxed?: boolean;
}) {
  const className = `flex w-full items-center gap-3 text-left ${boxed ? "card !rounded-[1.125rem] !p-4" : "py-1.5"}`;
  const content = (
    <>
      <IconTile icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-semibold">{title}</span>
        {detail && <span className="hint block">{detail}</span>}
      </span>
      {(href || onClick) && <span className="text-discret"><Icon name="right" size={18} /></span>}
    </>
  );
  if (href) return <a href={href} className={className}>{content}</a>;
  if (onClick) return <button type="button" onClick={onClick} className={className}>{content}</button>;
  return <div className={className}>{content}</div>;
}

export function Group({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  const hintId = useId();
  return (
    <fieldset aria-describedby={hint ? hintId : undefined} className="min-w-0">
      <legend className="mb-2.5 text-[1.0625rem] font-bold">{legend}</legend>
      {hint && <p id={hintId} className="hint -mt-1.5 mb-2.5">{hint}</p>}
      {children}
    </fieldset>
  );
}

export type Option = { label: string; detail?: string };

export function RadioCards({ legend, hint, options, value, onChange, columns = "" }: {
  legend: string; hint?: string; options: Option[]; value: string; onChange: (value: string) => void; columns?: string;
}) {
  const name = useId();
  return (
    <Group legend={legend} hint={hint}>
      <div className={`grid gap-2.5 ${columns}`}>
        {options.map((option) => (
          <label key={option.label} className="choice">
            <input type="radio" className="choice-input" name={name} checked={value === option.label} onChange={() => onChange(option.label)} />
            <span className="choice-dot" aria-hidden="true" />
            <span className="min-w-0">
              <span className="choice-title block leading-tight">{option.label}</span>
              {option.detail && <span className="hint mt-0.5 block">{option.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </Group>
  );
}

export function Chips({ legend, hint, options, value, onChange, exclusive }: {
  legend: string; hint?: string; options: string[]; value: string[]; onChange: (value: string[]) => void;
  /** Réponse incompatible avec les autres (« Aucun »). */
  exclusive?: string;
}) {
  function toggle(option: string) {
    if (value.includes(option)) onChange(value.filter((item) => item !== option));
    else if (option === exclusive) onChange([option]);
    else onChange([...value.filter((item) => item !== exclusive), option]);
  }
  return (
    <Group legend={legend} hint={hint}>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="chip">
            <input type="checkbox" className="choice-input" checked={value.includes(option)} onChange={() => toggle(option)} />
            <Icon name="check" size={16} />{option}
          </label>
        ))}
      </div>
    </Group>
  );
}

export function Segmented({ legend, options, value, onChange, hideLegend = false, className = "" }: {
  legend: string; options: Array<{ value: string; label: string; icon?: string }>; value: string;
  onChange: (value: string) => void; hideLegend?: boolean; className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className={hideLegend ? "sr-only" : "mb-2.5 text-[1.0625rem] font-bold"}>{legend}</legend>
      <div className="segmented">
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" className="choice-input" name={name} checked={value === option.value} onChange={() => onChange(option.value)} />
            {option.icon && <Icon name={option.icon} size={16} />}{option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const same = (...labels: string[]) => labels.map((label) => ({ value: label, label }));

export function Switch({ label, detail, checked, onChange }: {
  label: string; detail?: string; checked: boolean; onChange: (checked: boolean) => void;
}) {
  const detailId = useId();
  return (
    <label className="flex items-center gap-3 rounded-[1.125rem] border-[1.5px] border-contour bg-white p-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {detail && <span id={detailId} className="hint block">{detail}</span>}
      </span>
      <input type="checkbox" role="switch" className="switch" checked={checked} aria-describedby={detail ? detailId : undefined} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

export function Stepper({ label, detail, value, min = 0, max = 20, onChange }: {
  label: string; detail?: string; value: number; min?: number; max?: number; onChange: (value: number) => void;
}) {
  const button = "tinted tone-myrtille grid size-9 place-items-center rounded-full text-lg font-bold disabled:cursor-not-allowed";
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-3 rounded-[1.125rem] border-[1.5px] border-contour bg-white p-3.5">
      <div className="min-w-20 flex-1">
        <p className="font-semibold">{label}</p>
        {detail && <p className="hint">{detail}</p>}
      </div>
      <button type="button" className={button} disabled={value <= min} aria-label={`${label} : diminuer`} onClick={() => onChange(value - 1)}>−</button>
      <output className="min-w-6 text-center text-lg font-semibold" aria-live="polite">{value}</output>
      <button type="button" className={button} disabled={value >= max} aria-label={`${label} : augmenter`} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function Slider({ label, value, text, min = 0, max, step = 1, onChange, ends, hint }: {
  label: string; value: number; text: string; min?: number; max: number; step?: number;
  onChange: (value: number) => void; ends?: [string, string]; hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-medium">{label}</label>
        <span className="pill tinted tone-myrtille !text-[0.9375rem]" aria-hidden="true">{text}</span>
      </div>
      <input
        id={id} type="range" className="slider mt-2" min={min} max={max} step={step} value={value} aria-valuetext={text}
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {ends && <p className="hint flex justify-between" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></p>}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function TextArea({ label, hint, value, onChange, placeholder, max = 500 }: {
  label: string; hint?: string; value: string; onChange: (value: string) => void; placeholder?: string; max?: number;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2.5 block text-[1.0625rem] font-bold">{label}</label>
      {hint && <p id={`${id}-hint`} className="hint -mt-1.5 mb-2.5">{hint}</p>}
      <textarea id={id} className="field min-h-28 leading-relaxed" maxLength={max} placeholder={placeholder} value={value} aria-describedby={`${hint ? `${id}-hint ` : ""}${id}-count`} onChange={(event) => onChange(event.target.value)} />
      <p id={`${id}-count`} className="hint text-right">{value.length} / {max}</p>
    </div>
  );
}

export function Modal({ open, onOpenChange, title, children, onCloseAutoFocus }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; children: ReactNode;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-back">
          <Dialog.Content className="dialog flex flex-col gap-5" aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className="text-xl">{title}</Dialog.Title>
              <Dialog.Close className="grid size-11 place-items-center rounded-full bg-white" aria-label="Fermer"><Icon name="x" /></Dialog.Close>
            </div>
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Signale les contenus fictifs repris des maquettes, en attendant leur branchement. */
export function Example() {
  return <p className="hint flex items-center gap-1.5"><Icon name="info" size={14} />Données d’exemple : rien n’est envoyé ni enregistré sur le serveur.</p>;
}

export const statusLabels: Record<string, string> = {
  received: "Demande envoyée", complete: "Dossier complet", interview: "Échange avec le refuge", visit: "Rencontre prévue",
  validated: "Demande acceptée", refused: "Demande non retenue", withdrawn: "Demande retirée",
};

export function ErrorText({ children }: { children: string }) {
  return children ? <p role="alert" className="tinted tone-peche rounded-xl px-4 py-3 text-sm font-semibold">{children}</p> : null;
}

export function Status({ children }: { children: string }) {
  return <p role="status" className={children ? "tinted tone-sauge rounded-xl px-4 py-3 text-sm font-semibold" : "sr-only"}>{children}</p>;
}

export function AnimalCard({ animal }: { animal: Animal }) {
  return (
    <a href={`#/fiche/${animal.id}`} className="card flex h-full flex-col gap-2.5 !rounded-[1.375rem] !p-3">
      <Illustration label={animal.name} className="h-32 lg:h-36" />
      <span className="px-1.5">
        <span className="display block text-lg">{animalTitle(animal)}</span>
        <span className="hint block">{animal.place}</span>
      </span>
      <span className="px-1.5 pb-1.5"><Pills tags={animal.traits} /></span>
    </a>
  );
}

/**
 * Met à jour le titre de l'onglet et place le focus sur le titre de l'écran à
 * chaque changement d'écran, pour les lecteurs d'écran et le clavier.
 */
export function useScreen(title: string, key: string) {
  const previous = useRef(key);
  useEffect(() => {
    document.title = title ? `${title} · Pet’Match` : "Pet’Match";
  }, [title]);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>("h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  }, [key]);
}
