import { supabase, showMessage } from "./supabase.js";

const form = document.querySelector("#auth-form");
const field = name => form.elements.namedItem(name);
const message = document.querySelector("#auth-message");
const params = new URLSearchParams(location.search);
const next = params.get("next");
const safeNext = next && !next.startsWith("//") && !next.includes(":") ? next : "conta.html";

document.querySelectorAll("[data-auth-tab]").forEach(tab => tab.addEventListener("click", () => {
  const signup = tab.dataset.authTab === "signup";
  document.querySelectorAll("[data-auth-tab]").forEach(item => item.classList.toggle("active", item === tab));
  document.querySelector("#signup-fields").hidden = !signup;
  field("full_name").required = signup;
  document.querySelector("#auth-submit").textContent = signup ? "Criar minha conta" : "Entrar";
  document.querySelector("#auth-title").textContent = signup ? "Crie sua conta" : "Bem-vindo de volta";
  document.querySelector("#auth-subtitle").textContent = signup
    ? "Cadastre-se para acompanhar suas reservas e próximas viagens."
    : "Entre para acompanhar suas viagens e reservas.";
  document.querySelector("#auth-mode").value = signup ? "signup" : "login";
}));

field("full_name").required = false;

form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = document.querySelector("#auth-submit");
  button.disabled = true;
  const mode = document.querySelector("#auth-mode").value;
  const email = field("email").value.trim();
  const password = field("password").value;
  let error;
  if (mode === "signup") {
    const fullName = field("full_name").value.trim();
    const phone = field("phone").value.trim();
    const result = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: fullName, phone }, emailRedirectTo: new URL("conta.html", location.href).href }
    });
    error = result.error;
    if (!error && result.data.user && result.data.session) {
      await supabase.from("profiles").update({ phone }).eq("id", result.data.user.id);
      location.href = safeNext;
      return;
    }
    if (!error) showMessage(message, "Conta criada! Confira seu e-mail para confirmar o cadastro antes de entrar.", "success");
  } else {
    const result = await supabase.auth.signInWithPassword({ email, password });
    error = result.error;
    if (!error) { location.href = safeNext; return; }
  }
  if (error) showMessage(message, error.message, "error");
  button.disabled = false;
});

const { data: { user } } = await supabase.auth.getUser();
if (user) location.href = safeNext;
