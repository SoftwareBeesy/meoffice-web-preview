(function () {
  "use strict";

  var KEY = "meoffice-demo";
  var REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;
  var TEMPLATES = {
    "orcamento-domestico": {
      name: "Orçamento doméstico",
      rows: [
        ["Categoria", "Previsto", "Real", "Diferença"],
        ["Moradia", "2.200,00", "2.200,00", "0,00"],
        ["Mercado", "1.100,00", "1.245,30", "-145,30"],
        ["Transporte", "450,00", "398,90", "51,10"],
        ["Saúde", "380,00", "380,00", "0,00"],
        ["Lazer", "300,00", "262,50", "37,50"],
        ["Total", "4.430,00", "4.486,70", "-56,70"]
      ]
    },
    "fluxo-de-caixa": {
      name: "Fluxo de caixa",
      rows: [
        ["Data", "Descrição", "Entrada", "Saída", "Saldo"],
        ["01/12", "Saldo inicial", "5.000,00", "", "5.000,00"],
        ["03/12", "Venda balcão", "1.280,00", "", "6.280,00"],
        ["05/12", "Fornecedor", "", "2.150,00", "4.130,00"],
        ["10/12", "Aluguel", "", "1.800,00", "2.330,00"],
        ["15/12", "Serviços", "3.400,00", "", "5.730,00"]
      ]
    },
    "despesas-reembolso": {
      name: "Despesas e reembolso",
      rows: [
        ["Data", "Descrição", "Categoria", "Valor"],
        ["02/12", "Táxi aeroporto", "Transporte", "86,40"],
        ["02/12", "Almoço com cliente", "Alimentação", "142,00"],
        ["03/12", "Hotel", "Hospedagem", "389,00"],
        ["", "", "Total", "617,40"]
      ]
    },
    estoque: {
      name: "Estoque",
      rows: [
        ["Produto", "Código", "Quantidade", "Mínimo", "Situação"],
        ["Caneta azul", "CN-001", "240", "100", "Ok"],
        ["Papel A4", "PA-004", "18", "30", "Repor"],
        ["Grampeador", "GR-010", "12", "5", "Ok"],
        ["Toner", "TN-220", "2", "4", "Repor"]
      ]
    },
    cronograma: {
      name: "Cronograma",
      rows: [
        ["Etapa", "Início", "Fim", "Responsável"],
        ["Planejamento", "01/12", "05/12", "Ana"],
        ["Execução", "08/12", "19/12", "Bruno"],
        ["Testes", "22/12", "26/12", "Carla"],
        ["Entrega", "29/12", "30/12", "Ana"]
      ]
    },
    tarefas: {
      name: "Tarefas",
      rows: [
        ["Tarefa", "Responsável", "Prazo", "Status"],
        ["Enviar proposta", "Ana", "02/12", "Feito"],
        ["Revisar contrato", "Bruno", "04/12", "Feito"],
        ["Agendar reunião", "Carla", "06/12", "A fazer"],
        ["Fechar orçamento", "Ana", "09/12", "A fazer"]
      ]
    },
    "folha-de-horas": {
      name: "Folha de horas",
      rows: [
        ["Dia", "Entrada", "Saída", "Intervalo", "Horas"],
        ["Seg", "08:00", "17:00", "1:00", "8:00"],
        ["Ter", "08:10", "17:05", "1:00", "7:55"],
        ["Qua", "08:00", "17:30", "1:00", "8:30"],
        ["Qui", "08:05", "17:00", "1:00", "7:55"],
        ["Sex", "08:00", "16:00", "1:00", "7:00"],
        ["Total", "", "", "", "39:20"]
      ]
    }
  };

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function save(patch) {
    var state = load();
    Object.keys(patch).forEach(function (k) {
      state[k] = patch[k];
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      return;
    }
  }

  function displayName(email) {
    var local = String(email || "").split("@")[0].split(/[._-]/)[0];
    if (!local) {
      return "Gabriel";
    }
    return local.charAt(0).toUpperCase() + local.slice(1);
  }

  function editorUrl(params) {
    return "../editor/?" + new URLSearchParams(params);
  }

  function route(next) {
    var url;
    try {
      url = new URL(next, "https://meoffice.invalid");
    } catch (e) {
      return "../inicio/";
    }
    var template = url.searchParams.get("modelo");
    if (url.pathname === "/app/novo") {
      return editorUrl(TEMPLATES[template] ? { template: template } : { novo: "1" });
    }
    if (url.pathname === "/app/carregar") {
      return "../carregar/";
    }
    return "../inicio/";
  }

  function fillUser() {
    var state = load();
    var name = displayName(state.email);
    document.querySelectorAll("[data-user-name]").forEach(function (el) {
      el.textContent = name;
    });
    document.querySelectorAll("[data-user-initial]").forEach(function (el) {
      el.textContent = name.charAt(0);
    });
    document.querySelectorAll("[data-company]").forEach(function (el) {
      el.textContent = state.empresa || "Empresa A";
    });
    document.querySelectorAll("[data-logout]").forEach(function (el) {
      el.addEventListener("click", function () {
        try {
          localStorage.removeItem(KEY);
        } catch (e) {
          /* nothing stored */
        }
        location.assign("../../meplan/");
      });
    });
  }

  function initLogin() {
    var params = new URLSearchParams(location.search);
    var state = load();
    if (state.conectadoAte > Date.now()) {
      location.replace(route(params.get("next") || "/app/"));
      return;
    }
    var company = params.get("empresa") || state.empresa || "Empresa A";
    save({ empresa: company });
    document.getElementById("company").textContent = company;
    document.getElementById("user").value = state.email || "";
    document.getElementById("login-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var user = document.getElementById("user").value.trim();
      var error = document.getElementById("login-error");
      if (!user || !document.getElementById("password").value) {
        error.textContent = "Preencha usuário e senha para entrar.";
        error.hidden = false;
        return;
      }
      if (user.indexOf("@") > 0) {
        save({ email: user });
      }
      save({ conectadoAte: Date.now() + REMEMBER_MS });
      location.assign(route(params.get("next") || "/app/"));
    });
  }

  function initHome() {
    fillUser();
    var last = load().last || { arquivo: "Orçamento 2027.xlsx", template: "orcamento-domestico" };
    var button = document.getElementById("last");
    button.href = editorUrl(last);
    document.getElementById("last-name").textContent = last.arquivo;
  }

  function initUpload() {
    fillUser();
    var input = document.getElementById("file");
    var zone = document.getElementById("dropzone");
    var picked = document.getElementById("picked");
    var error = document.getElementById("upload-error");
    var file = null;

    function pick(f) {
      if (!f) {
        return;
      }
      if (!/\.(xlsx|xlsm|ods|csv)$/i.test(f.name)) {
        error.textContent = "Esse tipo de arquivo não abre no mePlan. Escolha um .xlsx, .xlsm, .ods ou .csv.";
        error.hidden = false;
        return;
      }
      file = f;
      error.hidden = true;
      document.getElementById("picked-name").textContent = f.name;
      document.getElementById("picked-size").textContent = Math.max(1, Math.round(f.size / 1024)) + " KB";
      picked.hidden = false;
    }

    input.addEventListener("change", function () {
      pick(input.files[0]);
    });
    ["dragenter", "dragover"].forEach(function (type) {
      zone.addEventListener(type, function (event) {
        event.preventDefault();
        zone.classList.add("over");
      });
    });
    ["dragleave", "drop"].forEach(function (type) {
      zone.addEventListener(type, function (event) {
        event.preventDefault();
        zone.classList.remove("over");
      });
    });
    zone.addEventListener("drop", function (event) {
      pick(event.dataTransfer.files[0]);
    });

    document.getElementById("upload-form").addEventListener("submit", function (event) {
      event.preventDefault();
      if (!file) {
        error.textContent = "Escolha um arquivo para enviar.";
        error.hidden = false;
        return;
      }
      var bar = document.getElementById("progress");
      var fill = bar.querySelector("span");
      var send = document.getElementById("send");
      send.disabled = true;
      send.textContent = "Enviando…";
      bar.hidden = false;
      var pct = 0;
      var timer = setInterval(function () {
        pct += 20;
        fill.style.width = pct + "%";
        bar.setAttribute("aria-valuenow", String(pct));
        if (pct >= 100) {
          clearInterval(timer);
          location.assign(editorUrl({ arquivo: file.name, pasta: document.getElementById("folder").value }));
        }
      }, 200);
    });
  }

  function colName(i) {
    return String.fromCharCode(65 + i);
  }

  function initEditor() {
    fillUser();
    var params = new URLSearchParams(location.search);
    var template = TEMPLATES[params.get("template")];
    var file = params.get("arquivo") || (template ? template.name + ".xlsx" : "Planilha sem título.xlsx");
    var rows = template ? template.rows : [];
    var status = document.getElementById("status");
    document.getElementById("file-name").textContent = file;
    document.title = file + " — mePlan | meOffice";
    status.textContent = (params.get("arquivo") ? "Salvo no meWork · " : "Criado no meWork · ") + (params.get("pasta") || "Documentos");
    save({ last: params.get("template") ? { arquivo: file, template: params.get("template") } : { arquivo: file } });

    var cols = 8;
    var total = 30;
    var head = document.querySelector(".ed-grid thead tr");
    var body = document.querySelector(".ed-grid tbody");
    for (var c = 0; c < cols; c++) {
      var th = document.createElement("th");
      th.scope = "col";
      th.textContent = colName(c);
      head.append(th);
    }
    for (var r = 0; r < total; r++) {
      var tr = document.createElement("tr");
      if (r === 0 && rows.length) {
        tr.className = "head";
      }
      var rh = document.createElement("th");
      rh.scope = "row";
      rh.className = "rowh";
      rh.textContent = String(r + 1);
      tr.append(rh);
      for (var k = 0; k < cols; k++) {
        var td = document.createElement("td");
        var value = rows[r] && rows[r][k] ? rows[r][k] : "";
        td.textContent = value;
        td.contentEditable = "true";
        td.dataset.ref = colName(k) + (r + 1);
        if (r > 0 && /^-?[\d.]+(,\d+)?$|^\d+:\d+$/.test(value)) {
          td.className = "num";
        }
        tr.append(td);
      }
      body.append(tr);
    }

    var ref = document.getElementById("cellref");
    var fx = document.getElementById("fx");
    var edits = 0;
    var saved = 0;
    var saving = false;
    var UNSAVED = "Alterações não salvas · Ctrl+S para salvar";

    function saveNow() {
      if (edits === saved || saving) {
        return;
      }
      var version = edits;
      saving = true;
      status.textContent = "Salvando…";
      setTimeout(function () {
        saving = false;
        saved = version;
        if (edits !== saved) {
          status.textContent = UNSAVED;
          return;
        }
        var now = new Date();
        status.textContent = "Salvo no meWork às " + now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      }, 700);
    }

    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveNow();
      }
    });
    window.addEventListener("beforeunload", function (event) {
      if (edits !== saved) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
    body.addEventListener("focusin", function (event) {
      if (event.target.dataset.ref) {
        ref.textContent = event.target.dataset.ref;
        fx.textContent = event.target.textContent;
      }
    });
    body.addEventListener("input", function (event) {
      fx.textContent = event.target.textContent;
      edits += 1;
      if (!saving) {
        status.textContent = UNSAVED;
      }
    });
    var first = body.querySelector("td");
    if (first) {
      fx.textContent = first.textContent;
      first.focus({ preventScroll: true });
    }
  }

  var page = document.body.dataset.page;
  var init = { login: initLogin, inicio: initHome, carregar: initUpload, editor: initEditor }[page];
  if (init) {
    init();
  }
})();
