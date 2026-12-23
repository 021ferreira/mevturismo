import { supabase, showMessage } from "../js/supabase.js";

const form = document.querySelector("#admin-login-form");
const message = document.querySelector("#admin-login-message");
const button = document.querySelector("#admin-login-submit");
const params = new URLSearchParams(location.search);
const allowedRoutes = new Set(["/dashboardadm", "/viagensadm", "/reservasadm", "/relatosadm", "/galeriaadm", "/configuracoesadm"]);
const requestedNext = params.get("next") || "/dashboardadm";
const nextPath = requestedNext.split("?")[0];
const next = allowedRoutes.has(nextPath) ? requestedNext : "/dashboardadm";

const { data: { user: existingUser } } = await supabase.auth.getUser();
if (existingUser && ["admin", "super_admin"].includes(existingUser.app_metadata?.role)) {
  location.replace(next);
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  button.disabled = true;
  message.hidden = true;

  const email = form.elements.namedItem("email").value.trim().toLowerCase();
  const password = form.elements.namedItem("password").value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    showMessage(message, "Não foi possível entrar. Confira seu e-mail e senha.", "error");
    button.disabled = false;
    return;
  }

  if (!["admin", "super_admin"].includes(data.user?.app_metadata?.role)) {
    await supabase.auth.signOut();
    showMessage(message, "Esta conta não possui permissão para acessar a administração.", "error");
    button.disabled = false;
    return;
  }

  location.replace(next);
});
