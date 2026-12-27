"use client";

import { type FormEvent, Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { ErrorText, Icon, Modal } from "./ui";

type ChatMessage = { role: "user" | "assistant"; content: string };

const suggestions = ["Quel animal pour un appartement ?", "Quel budget prévoir ?", "Comment se passe une adoption ?"];

/** Seuls le gras et les liens internes sont mis en forme ; le reste est du texte. */
function Reply({ content, onNavigate }: { content: string; onNavigate: () => void }): ReactNode {
  return content.split(/(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(#\/[\w/-]*\))/).map((part, index) => {
    const link = /^\[(.+)\]\((#\/[\w/-]*)\)$/.exec(part);
    if (link) return <a key={index} href={link[2]} className="font-semibold text-myrtille underline" onClick={onNavigate}>{link[1].replaceAll("**", "")}</a>;
    const bold = /^\*\*(.+)\*\*$/.exec(part);
    if (bold) return <strong key={index}><Reply content={bold[1]} onNavigate={onNavigate} /></strong>;
    return <Fragment key={index}>{part.replace(/^- /gm, "• ")}</Fragment>;
  });
}

export function Assistant({ raised }: { /** Laisse la place à la barre d'onglets sur mobile. */ raised: boolean }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const navigating = useRef(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [open, messages, pending]);

  async function send(content: string) {
    if (!content || pending) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    setError("");
    setPending(true);
    let reply = "";
    let problem = "Une erreur est survenue. Réessayez.";
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        // Les derniers échanges suffisent ; le premier message envoyé est toujours une question.
        body: JSON.stringify({ messages: next.slice(-9).map((item) => ({ ...item, content: item.content.slice(0, 1500) })) }),
      });
      const payload = await response.json().catch(() => ({}));
      if (response.ok) reply = payload.reply ?? "";
      else problem = payload.message ?? problem;
    } catch {
      problem = "L’assistant a besoin d’une connexion internet. Vérifiez votre réseau puis réessayez.";
    }
    if (reply) setMessages([...next, { role: "assistant", content: reply }]);
    else {
      // La question revient dans le champ, prête à être renvoyée.
      setMessages(messages);
      setDraft(content);
      setError(problem);
    }
    setPending(false);
  }

  function navigate() {
    navigating.current = true;
    setOpen(false);
  }

  return (
    <>
      <button
        type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
        className={`btn btn-main fixed right-4 z-20 !rounded-full max-lg:size-14 max-lg:!p-0 lg:right-6 lg:bottom-6 ${raised ? "bottom-[calc(7rem+env(safe-area-inset-bottom))]" : "bottom-[calc(1rem+env(safe-area-inset-bottom))]"}`}
      >
        <Icon name="chat" size={22} /><span className="max-lg:sr-only">Une question ?</span>
      </button>
      <Modal
        open={open} onOpenChange={setOpen} title="Assistant Pet’Match"
        onCloseAutoFocus={(event) => {
          // Après un lien, le focus va au titre du nouvel écran, pas à ce bouton.
          if (navigating.current) event.preventDefault();
          navigating.current = false;
        }}
      >
        <p className="hint">Réponses générées par une IA, qui peut se tromper : le refuge a toujours le dernier mot. N’écrivez pas d’informations personnelles.</p>
        <div role="log" aria-label="Conversation" tabIndex={0} className="flex max-h-[45vh] min-h-40 flex-col gap-3 overflow-y-auto">
          <p className="card self-start !rounded-[1.125rem] !p-3.5 text-[0.9375rem] leading-relaxed">Bonjour ! Je peux vous aider à préparer une adoption ou à comprendre les besoins d’un animal. Que souhaitez-vous savoir ?</p>
          {messages.map((message, index) => (
            <div key={index} className={`max-w-[88%] rounded-[1.125rem] p-3.5 text-[0.9375rem] leading-relaxed whitespace-pre-wrap ${message.role === "user" ? "self-end bg-myrtille text-white" : "self-start border border-trait bg-white"}`}>
              <span className="sr-only">{message.role === "user" ? "Vous : " : "Assistant : "}</span>
              {message.role === "user" ? message.content : <Reply content={message.content} onNavigate={navigate} />}
            </div>
          ))}
          {pending && <p className="hint self-start">L’assistant écrit…</p>}
          <div ref={end} />
        </div>
        {!messages.length && !pending && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((item) => <button key={item} type="button" className="pill tinted tone-myrtille min-h-10 text-left" onClick={() => send(item)}>{item}</button>)}
          </div>
        )}
        <ErrorText>{error}</ErrorText>
        <form className="flex gap-2" onSubmit={(event: FormEvent) => { event.preventDefault(); void send(draft.trim()); }}>
          <input type="text" className="field min-w-0 flex-1" aria-label="Votre question" placeholder="Votre question…" autoComplete="off" maxLength={800} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button type="submit" className="btn btn-main !px-4" aria-label="Envoyer" disabled={pending}><Icon name="send" /></button>
        </form>
      </Modal>
    </>
  );
}
