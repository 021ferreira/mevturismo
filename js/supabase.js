import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

export const SUPABASE_URL = "https://zdovfejktugswnsioloo.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_t8WcHm2CxIO30fOMPmDrxQ_JXOd5jYB";
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export const money = value => new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL"
}).format(Number(value || 0));

export const dateTime = value => new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long", timeStyle: "short"
}).format(new Date(value));

export const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[char]));

export async function requireUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    if (location.hostname === "admin.mevturismo.com.br") {
      location.href = "/login?next=" + encodeURIComponent(location.pathname + location.search);
    } else {
      location.href = "/login.html?next=" + encodeURIComponent(location.pathname + location.search);
    }
    return null;
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user) return null;
  if (!["admin", "super_admin"].includes(user.app_metadata?.role)) {
    document.body.innerHTML = '<main class="account-shell"><section class="account-panel"><h1>Acesso restrito</h1><p>Esta área é exclusiva da equipe administrativa da MEV Turismo.</p><a class="button button-dark" href="https://mevturismo.com.br">Voltar ao site</a></section></main>';
    return null;
  }
  return user;
}

export function showMessage(target, message, type = "info") {
  if (!target) return;
  target.textContent = message;
  target.className = "form-message " + type;
  target.hidden = false;
}
