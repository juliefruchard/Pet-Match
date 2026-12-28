export async function sendJson(
  url: string,
  body: unknown,
  method = "POST",
): Promise<{ status: number; error: string | null }> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    if (response.ok) return { status: response.status, error: null };
    const payload = await response.json().catch(() => ({}));
    return { status: response.status, error: payload.message ?? "Une erreur est survenue. Réessayez." };
  } catch {
    return { status: 0, error: "Connexion au serveur impossible. Vérifiez votre réseau puis réessayez." };
  }
}
