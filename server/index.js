require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const path = require("path");

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT || 3000);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 24) {
  if (isProduction) throw new Error("Configure SESSION_SECRET com pelo menos 24 caracteres.");
  process.env.SESSION_SECRET = crypto.randomBytes(32).toString("hex");
}

app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https:", "data:"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null
    }
  }
}));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }));
app.use("/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));

app.set("trust proxy", isProduction ? 1 : false);
app.use(session({
  name: "portaleb.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: isProduction, sameSite: "lax", maxAge: 3 * 24 * 60 * 60 * 1000 }
}));

app.use(express.static(path.join(__dirname, "..", "public"), { index: "index.html", maxAge: isProduction ? "1h" : 0 }));

app.get("/health", (_req, res) => res.json({ status: "online", portal: "Portal EB" }));
app.get("/api/me", (req, res) => res.json({ connected: Boolean(req.session.robloxUser), user: req.session.robloxUser || null }));

app.get("/auth/roblox", (req, res) => {
  const clientId = process.env.ROBLOX_CLIENT_ID;
  const redirectUri = process.env.ROBLOX_REDIRECT_URI;
  if (!clientId || !redirectUri) return res.status(503).send("A conexão Roblox ainda não foi configurada pelo administrador.");
  const state = crypto.randomBytes(24).toString("hex");
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  req.session.oauthState = state;
  req.session.pkceVerifier = verifier;
  const url = new URL("https://apis.roblox.com/oauth/v1/authorize");
  url.search = new URLSearchParams({
    client_id: clientId, response_type: "code", redirect_uri: redirectUri,
    scope: "openid profile", state, code_challenge: challenge, code_challenge_method: "S256"
  }).toString();
  res.redirect(url.toString());
});

app.get("/auth/roblox/callback", async (req, res) => {
  const { code, state, error } = req.query;
  if (error) return res.status(400).send("A autorização Roblox foi cancelada.");
  const got = Buffer.from(String(state || ""));
  const expected = Buffer.from(String(req.session.oauthState || ""));
  if (!code || !state || !req.session.oauthState || got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) {
    return res.status(400).send("Não foi possível validar a autorização. Tente novamente.");
  }
  const clientId = process.env.ROBLOX_CLIENT_ID;
  const clientSecret = process.env.ROBLOX_CLIENT_SECRET;
  const redirectUri = process.env.ROBLOX_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri || !req.session.pkceVerifier) {
    return res.status(503).send("A conexão Roblox ainda não foi configurada.");
  }
  try {
    const tokenResponse = await fetch("https://apis.roblox.com/oauth/v1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
      body: new URLSearchParams({
        grant_type: "authorization_code", code: String(code), redirect_uri: redirectUri,
        client_id: clientId, client_secret: clientSecret, code_verifier: req.session.pkceVerifier
      })
    });
    if (!tokenResponse.ok) throw new Error("token");
    const token = await tokenResponse.json();
    const userResponse = await fetch("https://apis.roblox.com/oauth/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` }
    });
    if (!userResponse.ok) throw new Error("userinfo");
    const user = await userResponse.json();
    req.session.robloxUser = { id: String(user.sub), name: user.preferred_username || user.name || "Usuário Roblox" };
    delete req.session.oauthState;
    delete req.session.pkceVerifier;
    res.redirect("/conectar.html?status=ok");
  } catch {
    res.status(502).send("Não foi possível concluir a conexão com a Roblox. Tente novamente.");
  }
});

app.post("/auth/roblox/desconectar", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("portaleb.sid");
    res.json({ ok: true });
  });
});

app.get("/api/promocoes", (req, res) => {
  if (!req.session.robloxUser) return res.status(401).json({ error: "Conecte sua conta Roblox primeiro." });
  res.status(501).json({ error: "O sistema de promoções será habilitado após configurar banco de dados e permissões administrativas." });
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, "..", "public", "404.html"));
});

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log(`PORTAL EB ONLINE: ${BASE_URL}`);
  console.log("--------------------------------");
});
