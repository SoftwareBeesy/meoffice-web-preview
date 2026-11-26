(function () {
  "use strict";

  var APPS = ["meplan"];
  var INTENTS = ["home", "new", "upload", "template"];
  var TEMPLATES = [
    "orcamento-domestico",
    "fluxo-de-caixa",
    "despesas-reembolso",
    "estoque",
    "cronograma",
    "tarefas",
    "folha-de-horas"
  ];
  var DEMO_KEY = "meoffice-demo";

  var $ = function (id) {
    return document.getElementById(id);
  };

  var apiBase = (document.querySelector('meta[name="meoffice-discovery-api"]') || {}).content || "";
  apiBase = apiBase.replace(/\/+$/, "");
  var isLocal = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  var demoPreview = (document.querySelector('meta[name="meoffice-demo"]') || {}).content === "on";
  var demo = !apiBase && (isLocal || demoPreview);
  var authStart = (document.querySelector('meta[name="meoffice-auth-start"]') || {}).content || "/auth/start";

  var request = readIntent(new URLSearchParams(location.search));
  var email = "";

  function readIntent(params) {
    var app = APPS.indexOf(params.get("app")) >= 0 ? params.get("app") : "meplan";
    var intent = INTENTS.indexOf(params.get("intent")) >= 0 ? params.get("intent") : "home";
    var template = params.get("template");
    if (intent === "template" && TEMPLATES.indexOf(template) < 0) {
      intent = "new";
      template = null;
    }
    return { app: app, intent: intent, template: intent === "template" ? template : null };
  }

  function nextPath(req) {
    if (req.intent === "home") {
      return "/app/";
    }
    if (req.intent === "upload") {
      return "/app/carregar";
    }
    if (req.template) {
      return "/app/novo?" + new URLSearchParams({ modelo: req.template });
    }
    return "/app/novo";
  }

  function authTarget(tenant) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(tenant.id))) {
      return null;
    }
    return authStart + "?" + new URLSearchParams({ tenant: tenant.id, next: nextPath(request) });
  }

  function show(step) {
    ["step-email", "step-tenants", "step-none"].forEach(function (id) {
      $(id).hidden = id !== step;
    });
    if (step === "step-email") {
      $("email").focus({ preventScroll: true });
    }
  }

  function setError(id, text) {
    $(id).textContent = text || "";
    $(id).hidden = !text;
  }

  function busy(button, on, label) {
    button.disabled = on;
    if (label) {
      button.textContent = label;
    }
  }

  function post(path, body) {
    if (demo) {
      return demoPost(path, body);
    }
    if (!apiBase) {
      return Promise.resolve({ status: 503 });
    }
    return fetch(apiBase + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (res.status !== 200) {
        return { status: res.status };
      }
      return res.json().then(function (data) {
        return { status: 200, data: data };
      });
    });
  }

  function demoPost(path, body) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        var user = body.email.split("@")[0];
        if (user === "sem-empresa") {
          resolve({ status: 200, data: { tenants: [] } });
          return;
        }
        var tenants = [{ id: "empresa-a", name: "Empresa A" }];
        if (user !== "uma-empresa") {
          tenants.push({ id: "empresa-b", name: "Empresa B" });
        }
        resolve({ status: 200, data: { tenants: tenants } });
      }, 400);
    });
  }

  function demoState() {
    try {
      return JSON.parse(localStorage.getItem(DEMO_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function failureText(status) {
    if (status === 429) {
      return "Muitas tentativas. Espere alguns minutos e tente de novo.";
    }
    if (status === 503) {
      return "O login por e-mail está indisponível agora. Tente de novo mais tarde.";
    }
    return "Não deu para falar com o meWork. Confira sua internet e tente de novo.";
  }

  function goTo(tenant) {
    var target = authTarget(tenant);
    if (!target) {
      setError("email-error", "Não deu para abrir o login dessa empresa. Avise o suporte meWork.");
      show("step-email");
      return;
    }
    $("tenant-list").querySelectorAll("button").forEach(function (button) {
      button.disabled = true;
    });
    if (demo) {
      try {
        localStorage.setItem(DEMO_KEY, JSON.stringify({ email: email, empresa: tenant.name }));
      } catch (e) {
        /* demo only: the login screen falls back to defaults */
      }
      var demoLogin = new URLSearchParams({ empresa: tenant.name, next: nextPath(request) });
      location.assign("../demo/login/?" + demoLogin);
      return;
    }
    location.assign(target);
  }

  function showTenants(tenants) {
    var list = $("tenant-list");
    list.replaceChildren();
    tenants.forEach(function (tenant) {
      var item = document.createElement("li");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "tenant";
      var avatar = document.createElement("span");
      avatar.className = "tenant-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = initials(tenant.name);
      var text = document.createElement("span");
      text.className = "tenant-text";
      var name = document.createElement("span");
      name.className = "tenant-name";
      name.textContent = tenant.name;
      text.append(name);
      button.append(avatar, text);
      button.addEventListener("click", function () {
        goTo(tenant);
      });
      item.append(button);
      list.append(item);
    });
    $("tenants-email").textContent = email;
    show("step-tenants");
  }

  function openTenants(tenants) {
    if (tenants.length === 0) {
      show("step-none");
    } else if (tenants.length === 1) {
      goTo(tenants[0]);
    } else {
      showTenants(tenants);
    }
  }

  function initials(name) {
    return String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (word) {
        return word.charAt(0).toUpperCase();
      })
      .join("");
  }

  $("form-email").addEventListener("submit", function (event) {
    event.preventDefault();
    var value = $("email").value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      setError("email-error", "Digite um e-mail válido, como voce@empresa.com.br.");
      return;
    }
    email = value;
    var button = $("email-submit");
    busy(button, true, "Procurando…");
    post("/lookup", { email: email })
      .then(function (res) {
        if (res.status !== 200) {
          setError("email-error", failureText(res.status));
          return;
        }
        var tenants = (res.data && Array.isArray(res.data.tenants) ? res.data.tenants : []).filter(function (t) {
          return t && typeof t.name === "string" && (typeof t.id === "string" || typeof t.id === "number");
        });
        openTenants(tenants);
      })
      .catch(function () {
        setError("email-error", failureText(0));
      })
      .then(function () {
        busy(button, false, "Continuar");
      });
  });

  function backToEmail() {
    setError("email-error", "");
    show("step-email");
  }

  $("tenants-change").addEventListener("click", backToEmail);
  $("none-retry").addEventListener("click", backToEmail);
  $("email").addEventListener("input", function () {
    setError("email-error", "");
  });

  if (demo && demoState().conectadoAte > Date.now()) {
    location.replace("../demo/login/?" + new URLSearchParams({ next: nextPath(request) }));
    return;
  }
  show("step-email");
})();
