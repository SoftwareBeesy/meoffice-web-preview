(function () {
  "use strict";

  var KEY = "meoffice-demo";
  var SCREEN_WIDTH = 1280;
  var ADDRESSES = [
    [/^\/meplan\//, "/meplan/"],
    [/^\/entrar\//, "/entrar/"],
    [/^\/demo\/login\//, "meWork da empresa · login"],
    [/^\/demo\/inicio\//, "/app/"],
    [/^\/demo\/carregar\//, "/app/carregar"],
    [/^\/demo\/editor\//, "/app/editar"]
  ];

  function connected() {
    try {
      var state = JSON.parse(localStorage.getItem(KEY)) || {};
      return state.conectadoAte > Date.now() ? state : null;
    } catch (e) {
      return null;
    }
  }

  function clear() {
    try {
      localStorage.removeItem(KEY);
    } catch (e) {
      /* nothing stored */
    }
  }

  function render() {
    var state = connected();
    document.getElementById("bp-state").textContent = state
      ? "Conectado na demonstração · " + (state.empresa || "Empresa A")
      : "Visitante";
    document.getElementById("bp-reset").hidden = !state;
  }

  var screens = Array.prototype.slice.call(document.querySelectorAll(".screen"));

  function frameOf(screen) {
    return screen.querySelector("iframe");
  }

  function start(screen) {
    var frame = frameOf(screen);
    var url = new URL(frame.dataset.src, location.href).href;
    if (frame.contentWindow && frame.getAttribute("src")) {
      frame.contentWindow.location.replace(url);
    } else {
      frame.src = url;
    }
  }

  function addressOf(path) {
    for (var i = 0; i < ADDRESSES.length; i++) {
      if (ADDRESSES[i][0].test(path)) {
        return ADDRESSES[i][1];
      }
    }
    return path;
  }

  function autofill(screen, doc) {
    var email = screen.dataset.email;
    var form = doc.getElementById("form-email");
    var input = doc.getElementById("email");
    var step = doc.getElementById("step-email");
    if (!email || !form || !input || !step || step.hidden) {
      return;
    }
    input.value = email;
    form.requestSubmit();
  }

  function onLoad(screen) {
    var frame = frameOf(screen);
    var doc;
    try {
      doc = frame.contentDocument;
    } catch (e) {
      return;
    }
    if (!doc || !doc.location || doc.location.href === "about:blank") {
      return;
    }
    screen.querySelector(".screen-addr").textContent = addressOf(doc.location.pathname);
    autofill(screen, doc);
  }

  function fit(screen) {
    var view = screen.querySelector(".screen-view");
    view.style.setProperty("--scale", String(view.clientWidth / SCREEN_WIDTH));
  }

  clear();
  screens.forEach(function (screen) {
    var frame = frameOf(screen);
    frame.addEventListener("load", function () {
      onLoad(screen);
    });
    screen.querySelector(".screen-reload").addEventListener("click", function () {
      start(screen);
    });
    fit(screen);
    start(screen);
  });

  if ("ResizeObserver" in window) {
    var resize = new ResizeObserver(function (entries) {
      entries.forEach(function (entry) {
        fit(entry.target.closest(".screen"));
      });
    });
    screens.forEach(function (screen) {
      resize.observe(screen.querySelector(".screen-view"));
    });
  } else {
    window.addEventListener("resize", function () {
      screens.forEach(fit);
    });
  }

  document.getElementById("bp-reset").addEventListener("click", function () {
    clear();
    screens.forEach(start);
    render();
  });
  window.addEventListener("storage", function (event) {
    if (event.key === KEY || event.key === null) {
      render();
    }
  });

  var links = document.querySelectorAll(".bp-map a");
  function mark(hash) {
    links.forEach(function (link) {
      if (link.getAttribute("href") === hash) {
        link.setAttribute("aria-current", "step");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }
  window.addEventListener("hashchange", function () {
    mark(location.hash);
  });

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            mark("#" + entry.target.id);
          }
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    document.querySelectorAll(".step").forEach(function (step) {
      observer.observe(step);
    });
  }

  render();
  mark(location.hash);
})();
