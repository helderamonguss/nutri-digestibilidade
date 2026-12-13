/* =========================================================
   NUTRI — Caderno de Bancada
   app.js · navegação, progresso e interações
   ========================================================= */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------- armazenamento local ---------------- */
  function loadJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* modo privado */ }
  }

  var state = {
    done: loadJSON("nutri.done", {}),
    plan: loadJSON("nutri.plan", {}),
    notes: loadJSON("nutri.notes", ""),
    known: loadJSON("nutri.known", []),
    seen: loadJSON("nutri.seen", []),
    quizBest: loadJSON("nutri.quizBest", 0),
    quizAttempts: loadJSON("nutri.quizAttempts", 0),
    quizLast: loadJSON("nutri.quizLast", null),
    quizResults: loadJSON("nutri.quizResults", [])
  };
  var knownSet = new Set(state.known);
  var seenSet = new Set(state.seen);

  /* ---------------- utilidades ---------------- */
  function fmt(n, digits) {
    if (!isFinite(n)) return "—";
    var d = typeof digits === "number" ? digits : 2;
    return n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function parseNum(value) {
    if (typeof value === "number") return isFinite(value) ? value : NaN;
    var s = String(value == null ? "" : value).trim();
    if (!s) return NaN;
    if (s.indexOf(",") !== -1 && s.indexOf(".") !== -1) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(",", ".");
    }
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var toastEl = $("#toast");
  var toastTimer;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2800);
  }

  var saveDot = $("#save-dot");
  var saveLabel = $("#save-label");
  var saveTimer;
  function flashSaved() {
    if (!saveDot || !saveLabel) return;
    saveDot.classList.add("is-saving");
    saveLabel.textContent = "salvando...";
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      saveDot.classList.remove("is-saving");
      saveLabel.textContent = "salvo localmente";
    }, 650);
  }

  /* ---------------- rotas ---------------- */
  var pages = {
    painel: { title: "Painel", nav: "painel" },
    fundamentos: { title: "Fundamentos", nav: "fundamentos" },
    metodo: { title: "Método", nav: "metodo" },
    "ensaio-1": { title: "Ensaio 01", nav: "ensaio1" },
    "ensaio-2": { title: "Ensaio 02", nav: "ensaio2" },
    calculadora: { title: "Calculadora", nav: "calculadora" },
    revisao: { title: "Revisão", nav: "revisao" },
    simulado: { title: "Simulado", nav: "simulado" }
  };

  function route() {
    var id = (window.location.hash || "").replace("#", "");
    if (id === "conteudo") return;
    if (!pages[id]) id = "painel";
    $$(".page").forEach(function (page) {
      page.classList.toggle("active", page.id === id);
    });
    $$(".nav a").forEach(function (link) {
      var active = link.getAttribute("data-nav") === pages[id].nav;
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    var crumb = $("#crumb-current");
    if (crumb) crumb.textContent = pages[id].title;
    document.title = "NUTRI — " + pages[id].title + " | Digestibilidade Aparente";
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", route);

  /* ---------------- progresso ---------------- */
  var MILESTONES = [
    { key: "fundamentos", num: "01", title: "Fundamentos", page: "fundamentos", desc: "Matéria natural, matéria seca e as cinco frações da análise bromatológica. É a base de todo cálculo." },
    { key: "metodo", num: "02", title: "Método", page: "metodo", desc: "A fórmula do CDA, a diferença entre aparente e verdadeira e o protocolo de um ensaio com animais." },
    { key: "ensaio1", num: "03", title: "Ensaio 01", page: "ensaio-1", desc: "A ração do São Bernardo, com todos os dados já na matéria seca e cinco coeficientes para calcular." },
    { key: "ensaio2", num: "04", title: "Ensaio 02", page: "ensaio-2", desc: "Cinco beagles, dados na matéria natural e três partes: médias, ENN e CDA dos nutrientes orgânicos." },
    { key: "calculadora", num: "05", title: "Calculadora", page: "calculadora", desc: "Coloque seus próprios números, escolha a base e confira o CDA de cada fração em tempo real." },
    { key: "revisao", num: "06", title: "Revisão", page: "revisao", desc: "Dezesseis cartões de recuperação ativa para fixar conceitos, fórmulas e resultados-chave." },
    { key: "simulado", num: "07", title: "Simulado", page: "simulado", desc: "Dez questões de conceito e cálculo. A meta é 70% ou mais, com justificativa em cada resposta." }
  ];

  function doneCount() {
    return MILESTONES.filter(function (m) { return !!state.done[m.key]; }).length;
  }
  function progressPercent() {
    return Math.round((doneCount() / MILESTONES.length) * 100);
  }

  function updateProgress() {
    var pct = progressPercent();
    var sidePct = $("#side-progress");
    var dashPct = $("#dash-progress");
    if (sidePct) sidePct.textContent = pct + "%";
    if (dashPct) dashPct.textContent = pct + "%";

    var sideRing = $("#side-ring");
    if (sideRing) sideRing.setAttribute("stroke-dashoffset", String(263.89 * (1 - pct / 100)));
    var dashRing = $("#dash-ring");
    if (dashRing) dashRing.setAttribute("stroke-dashoffset", String(270.18 * (1 - pct / 100)));

    $$(".milestone").forEach(function (row) {
      var key = row.getAttribute("data-milestone");
      var done = !!state.done[key];
      row.classList.toggle("is-done", done);
      var status = row.querySelector(".status");
      if (status) status.textContent = done ? "concluído" : "pendente";
    });

    $$(".nav a").forEach(function (link) {
      var key = link.getAttribute("data-nav");
      var match = MILESTONES.filter(function (m) { return m.key === key; })[0];
      link.classList.toggle("is-done", !!(match && state.done[match.key]));
    });

    var next = MILESTONES.filter(function (m) { return !state.done[m.key]; })[0];
    var nextNum = $("#next-num");
    var nextTitle = $("#next-title");
    var nextDesc = $("#next-desc");
    var nextLink = $("#next-link");
    var progressTitle = $("#progress-title");
    var progressCopy = $("#progress-copy");

    if (next) {
      if (nextNum) nextNum.textContent = next.num;
      if (nextTitle) nextTitle.textContent = next.title;
      if (nextDesc) nextDesc.textContent = next.desc;
      if (nextLink) {
        nextLink.href = "#" + next.page;
        nextLink.removeAttribute("target");
        nextLink.removeAttribute("rel");
        nextLink.innerHTML = "Abrir etapa <span aria-hidden=\"true\">→</span>";
      }
      if (progressTitle) progressTitle.textContent = "Faltam " + (MILESTONES.length - doneCount()) + " etapa" + (MILESTONES.length - doneCount() === 1 ? "" : "s");
      if (progressCopy) progressCopy.textContent = "Seu próximo passo é " + next.title + ". Cada etapa leva de 5 a 15 minutos e fica salva neste dispositivo.";
    } else {
      if (nextNum) nextNum.textContent = "✓";
      if (nextTitle) nextTitle.textContent = "Bancada completa";
      if (nextDesc) nextDesc.textContent = "Você passou por todas as etapas. Refaça o simulado, revise os cartões ou imprima o resumo para levar.";
      if (nextLink) {
        nextLink.href = "resumo.html";
        nextLink.target = "_blank";
        nextLink.rel = "noopener";
        nextLink.innerHTML = "Abrir resumo <span aria-hidden=\"true\">↗</span>";
      }
      if (progressTitle) progressTitle.textContent = "Tudo conferido";
      if (progressCopy) progressCopy.textContent = "As sete etapas estão concluídas. Use a revisão e o simulado para manter o conteúdo vivo.";
    }

    updateCompleteBars();
  }

  function updateCompleteBars() {
    $$("[data-complete-bar]").forEach(function (bar) {
      var key = bar.getAttribute("data-complete-bar");
      var btn = bar.querySelector("[data-complete]");
      var done = !!state.done[key];
      bar.classList.toggle("is-done", done);
      if (!btn) return;
      if (done) {
        btn.textContent = "Etapa concluída ✓";
        btn.setAttribute("title", "Clique para desmarcar esta etapa");
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.textContent = "Marcar etapa como concluída";
        btn.removeAttribute("title");
        btn.setAttribute("aria-pressed", "false");
      }
    });
  }

  function toggleMilestone(key) {
    if (state.done[key]) {
      delete state.done[key];
      toast("Etapa desmarcada.");
    } else {
      state.done[key] = true;
      toast("Etapa concluída. Progresso salvo.");
    }
    saveJSON("nutri.done", state.done);
    flashSaved();
    updateProgress();
  }

  $$("[data-complete]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      toggleMilestone(btn.getAttribute("data-complete"));
    });
  });

  /* ---------------- anotações ---------------- */
  var notes = $("#notes");
  var notesStatus = $("#notes-status");
  function updateNotesStatus() {
    if (!notesStatus) return;
    var count = (notes && notes.value ? notes.value.trim().length : 0);
    notesStatus.textContent = count === 0 ? "vazio" : count + " caractere" + (count === 1 ? "" : "s");
  }
  if (notes) {
    notes.value = state.notes || "";
    updateNotesStatus();
    notes.addEventListener("input", function () {
      state.notes = notes.value;
      saveJSON("nutri.notes", state.notes);
      updateNotesStatus();
      flashSaved();
    });
  }

  /* ---------------- roteiro de 7 dias ---------------- */
  $$("[data-plan]").forEach(function (input) {
    var key = input.getAttribute("data-plan");
    input.checked = !!state.plan[key];
    input.addEventListener("change", function () {
      state.plan[key] = input.checked;
      saveJSON("nutri.plan", state.plan);
      flashSaved();
      if (input.checked) toast("Dia marcado. Um passo de cada vez.");
    });
  });

  /* ---------------- régua do hero ---------------- */
  var heroChips = $$(".ruler-chips .chip");
  var heroNeedle = $("#hero-needle");
  var heroFlag = $("#hero-flag");
  var heroReadout = $("#hero-readout");
  var heroLabel = $("#hero-readout-label");
  var heroDefault = { value: 78.5, label: "CDA da matéria seca", flag: "MS", color: "#b4472b" };
  var heroPinned = heroDefault;

  function setHeroRuler(item) {
    if (!heroNeedle || !heroFlag) return;
    var v = clamp(item.value, 0, 100);
    heroNeedle.style.left = v + "%";
    heroNeedle.style.setProperty("--needle", item.color);
    heroFlag.textContent = item.flag;
    heroFlag.style.setProperty("--needle", item.color);
    if (v > 89) {
      heroFlag.classList.add("is-left");
      heroFlag.style.left = "auto";
      heroFlag.style.right = "calc(" + (100 - v) + "% + 9px)";
    } else {
      heroFlag.classList.remove("is-left");
      heroFlag.style.right = "auto";
      heroFlag.style.left = "calc(" + v + "% + 9px)";
    }
    if (heroReadout) heroReadout.innerHTML = fmt(item.value) + "<small>%</small>";
    if (heroLabel) heroLabel.textContent = item.label;
    heroChips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(parseNum(chip.getAttribute("data-ruler-value")) === item.value));
    });
  }

  heroChips.forEach(function (chip) {
    var item = {
      value: parseNum(chip.getAttribute("data-ruler-value")),
      label: chip.getAttribute("data-ruler-label"),
      flag: chip.getAttribute("data-ruler-flag"),
      color: chip.getAttribute("data-ruler-color")
    };
    chip.addEventListener("mouseenter", function () { setHeroRuler(item); });
    chip.addEventListener("focus", function () { setHeroRuler(item); });
    chip.addEventListener("mouseleave", function () { setHeroRuler(heroPinned); });
    chip.addEventListener("blur", function () { setHeroRuler(heroPinned); });
    chip.addEventListener("click", function () {
      heroPinned = item;
      setHeroRuler(item);
    });
  });
  setHeroRuler(heroDefault);

  /* ---------------- composição interativa ---------------- */
  var compInfo = {
    umidade: "<strong>Umidade · 10% MN.</strong> É a água do alimento. Sai da conta quando passamos para a matéria seca: 100 − 10 = 90% de MS. Não é nutriente, mas muda todas as porcentagens.",
    pb: "<strong>Proteína bruta (PB) · 26% MN.</strong> É estimada pelo nitrogênio total: PB = N × 6,25. Inclui proteína verdadeira e nitrogênio não proteico. É a fração que mais pesa no custo e na formulação.",
    fb: "<strong>Fibra bruta (FB) · 2,8% MN.</strong> Mede a fração fibrosa resistente à digestão ácido-base. Ajuda a explicar por que a digestibilidade da fibra costuma ser baixa, mesmo quando o valor absoluto no alimento é pequeno.",
    ee: "<strong>Extrato etéreo (EE) · 14% MN.</strong> Reúne lipídios e outras substâncias solúveis em éter. É uma fração energética e, em geral, muito digestível — no Ensaio 01, teve CDA de 93,79%.",
    mm: "<strong>Matéria mineral (MM) · 13,4% MN.</strong> É o resíduo após incineração: os minerais do alimento. Não fornece energia, mas compõe a matéria seca e ajuda a fechar a conta do ENN.",
    enn: "<strong>Extrato não nitrogenado (ENN) · 33,8% MN.</strong> É obtido por diferença: 100 − (umidade + PB + FB + EE + MM). Representa amido, açúcares e parte da fibra. Não é uma análise direta."
  };
  var compButtons = $$(".comp-seg");
  var compDetail = $("#comp-detail");
  compButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-comp");
      compButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      if (compDetail && compInfo[key]) compDetail.innerHTML = compInfo[key];
    });
  });

  /* ---------------- conferência do Ensaio 01 ---------------- */
  var ex1Inputs = $$("#ex1-checker input[data-answer]");
  var ex1Btn = $("#ex1-check-btn");
  var ex1Feedback = $("#ex1-feedback");
  if (ex1Btn) {
    ex1Btn.addEventListener("click", function () {
      var correct = 0;
      var wrong = [];
      ex1Inputs.forEach(function (input) {
        var expected = parseNum(input.getAttribute("data-answer"));
        var got = parseNum(input.value);
        var ok = isFinite(got) && Math.abs(got - expected) <= 0.11;
        input.classList.toggle("is-correct", ok);
        input.classList.toggle("is-wrong", !ok);
        if (ok) correct += 1;
        else {
          var label = input.closest(".field").querySelector("label").textContent.replace(" (%)", "");
          wrong.push(label);
        }
      });
      if (!ex1Feedback) return;
      if (correct === ex1Inputs.length) {
        ex1Feedback.className = "answer-feedback is-good";
        ex1Feedback.innerHTML = "<strong>5 de 5.</strong> Conta fechada. Você pode abrir a resolução para conferir o caminho, não só o resultado.";
        if (!state.done.ensaio1) {
          state.done.ensaio1 = true;
          saveJSON("nutri.done", state.done);
          updateProgress();
          flashSaved();
        }
        toast("Ensaio 01 conferido. Etapa concluída.");
      } else {
        ex1Feedback.className = "answer-feedback is-bad";
        ex1Feedback.innerHTML = "<strong>" + correct + " de " + ex1Inputs.length + " corretos.</strong> Revise: " + escapeHTML(wrong.join(", ")) + ". Confira se você usou a massa de fezes e a composição na mesma base.";
      }
    });
    ex1Inputs.forEach(function (input) {
      input.addEventListener("input", function () {
        input.classList.remove("is-correct", "is-wrong");
        if (ex1Feedback) { ex1Feedback.className = "answer-feedback"; ex1Feedback.textContent = ""; }
      });
    });
  }

  /* ---------------- calculadora ---------------- */
  var calcForm = $("#calc-form");
  if (calcForm) {
    var calcRows = $("#calc-rows");
    var calcIntake = $("#calc-intake");
    var calcFeces = $("#calc-feces");
    var calcMoistFood = $("#calc-moist-food");
    var calcMoistFeces = $("#calc-moist-feces");
    var calcMoisture = $("#calc-moisture");
    var calcCda = $("#calc-cda");
    var calcSummary = $("#calc-summary");
    var calcAlert = $("#calc-alert");
    var calcMeters = $("#calc-meters");
    var calcCaption = $("#calc-caption");
    var calcTag = $("#calc-basis-tag");
    var palette = ["#5c6b45", "#a9773d", "#587a78", "#d8a03d", "#8d8a80", "#b4472b", "#7c8b62"];

    function currentBasis() {
      var checked = $('input[name="calc-basis"]:checked', calcForm);
      return checked ? checked.value : "MS";
    }

    function rowMarkup(name, food, feces) {
      return '<tr>' +
        '<td><input class="name" value="' + escapeHTML(name) + '" aria-label="Nome da fração"></td>' +
        '<td><input value="' + escapeHTML(food) + '" data-food aria-label="Percentual no alimento"></td>' +
        '<td><input value="' + escapeHTML(feces) + '" data-feces aria-label="Percentual nas fezes"></td>' +
        '<td><button class="row-remove" type="button" aria-label="Remover fração">×</button></td>' +
        '</tr>';
    }

    function setRows(rows) {
      calcRows.innerHTML = rows.map(function (r) { return rowMarkup(r[0], r[1], r[2]); }).join("");
    }

    function getRows() {
      return $$("tr", calcRows).map(function (tr) {
        return {
          el: tr,
          name: tr.querySelector(".name").value.trim() || "Fração",
          food: parseNum(tr.querySelector("[data-food]").value),
          feces: parseNum(tr.querySelector("[data-feces]").value)
        };
      });
    }

    function meterHTML(items) {
      var html = '<div class="meter-chart"><div class="meter-axis" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>';
      items.forEach(function (item) {
        var v = isFinite(item.value) ? clamp(item.value, 0, 100) : 0;
        html += '<div class="meter-row">' +
          '<span class="meter-label">' + escapeHTML(item.label) + '</span>' +
          '<div class="meter-track"><span class="meter-dot" style="--v:' + v + '; --c:' + item.color + '"></span></div>' +
          '<span class="meter-value">' + (isFinite(item.value) ? fmt(item.value) : "—") + '<small>%</small></span>' +
          '</div>';
      });
      return html + "</div>";
    }

    function showCalcError(message) {
      if (calcCda) calcCda.innerHTML = "—<small>%</small>";
      if (calcSummary) calcSummary.innerHTML = "";
      if (calcAlert) calcAlert.textContent = message;
      if (calcMeters) calcMeters.innerHTML = "";
      if (calcCaption) calcCaption.textContent = "Corrija os dados para calcular.";
    }

    function compute(markDone) {
      var basis = currentBasis();
      var intake = parseNum(calcIntake.value);
      var feces = parseNum(calcFeces.value);
      var mFood = basis === "MN" ? parseNum(calcMoistFood.value) : 0;
      var mFeces = basis === "MN" ? parseNum(calcMoistFeces.value) : 0;

      if (calcTag) calcTag.textContent = basis;
      if (calcMoisture) calcMoisture.hidden = basis !== "MN";

      if (!isFinite(intake) || !isFinite(feces) || intake <= 0 || feces < 0) {
        showCalcError("Preencha o consumo com um valor maior que zero e as fezes com um valor válido.");
        return;
      }
      if (basis === "MN" && (!isFinite(mFood) || !isFinite(mFeces) || mFood < 0 || mFood > 100 || mFeces < 0 || mFeces > 100)) {
        showCalcError("Informe umidades entre 0 e 100% para converter a matéria natural em matéria seca.");
        return;
      }

      var dmIntake = basis === "MN" ? intake * (100 - mFood) / 100 : intake;
      var dmFeces = basis === "MN" ? feces * (100 - mFeces) / 100 : feces;
      if (dmIntake <= 0 || dmFeces < 0) {
        showCalcError("A matéria seca resultante precisa ser maior que zero.");
        return;
      }

      var rows = getRows();
      var results = [];
      var warnings = [];
      var foodSum = 0;

      rows.forEach(function (row, index) {
        if (!isFinite(row.food) && !isFinite(row.feces)) return;
        if (!isFinite(row.food) || !isFinite(row.feces) || row.food < 0 || row.feces < 0) {
          warnings.push(row.name + ": percentual inválido.");
          return;
        }
        foodSum += row.food;
        var ingested = intake * row.food / 100;
        var excreted = feces * row.feces / 100;
        var cda = ingested > 0 ? (ingested - excreted) / ingested * 100 : NaN;
        if (isFinite(cda) && (cda < -0.01 || cda > 100.01)) {
          warnings.push(row.name + ": CDA fora de 0–100%. Confira a base e os percentuais.");
        }
        results.push({
          label: row.name,
          value: cda,
          color: palette[index % palette.length],
          ingested: ingested,
          excreted: excreted
        });
      });

      var cdaMS = (dmIntake - dmFeces) / dmIntake * 100;
      if (calcCda) calcCda.innerHTML = fmt(cdaMS) + "<small>%</small>";

      var summaryBits = [];
      if (basis === "MN") {
        summaryBits.push("Consumo <strong>" + fmt(intake) + " g MN/dia</strong>");
        summaryBits.push("MS <strong>" + fmt(dmIntake) + " g/dia</strong>");
        summaryBits.push("Fezes <strong>" + fmt(feces) + " g MN/dia</strong>");
        summaryBits.push("MS <strong>" + fmt(dmFeces) + " g/dia</strong>");
      } else {
        summaryBits.push("Consumo <strong>" + fmt(intake) + " g MS/dia</strong>");
        summaryBits.push("Fezes <strong>" + fmt(feces) + " g MS/dia</strong>");
        summaryBits.push("Digerido <strong>" + fmt(dmIntake - dmFeces) + " g MS/dia</strong>");
      }
      if (calcSummary) calcSummary.innerHTML = summaryBits.map(function (s) { return "<span>" + s + "</span>"; }).join("");

      var meterItems = [{ label: "MS", value: cdaMS, color: "#b4472b" }].concat(results);
      if (calcMeters) calcMeters.innerHTML = meterHTML(meterItems);

      if (foodSum > 100.5) {
        warnings.push("A soma das frações no alimento passa de 100%. Confira se elas são exclusivas entre si.");
      }
      if (calcAlert) calcAlert.textContent = warnings.join(" ");
      if (calcCaption) {
        calcCaption.textContent = "Base " + basis + " · " + (basis === "MN" ? "a MS foi convertida pela umidade." : "consumo, fezes e composição já estão na MS.");
      }

      if (markDone && !state.done.calculadora) {
        state.done.calculadora = true;
        saveJSON("nutri.done", state.done);
        updateProgress();
        flashSaved();
        toast("Cálculo feito. Etapa da calculadora concluída.");
      }
    }

    calcForm.addEventListener("submit", function (event) {
      event.preventDefault();
      compute(true);
    });

    $$('input[name="calc-basis"]', calcForm).forEach(function (radio) {
      radio.addEventListener("change", function () { compute(false); });
    });

    calcRows.addEventListener("click", function (event) {
      var btn = event.target.closest(".row-remove");
      if (!btn) return;
      if ($$("tr", calcRows).length <= 1) {
        toast("Mantenha pelo menos uma fração na tabela.");
        return;
      }
      btn.closest("tr").remove();
      compute(false);
    });

    var addBtn = $("#calc-add");
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        calcRows.insertAdjacentHTML("beforeend", rowMarkup("Fração", "", ""));
        var last = calcRows.lastElementChild;
        var nameInput = last.querySelector(".name");
        if (nameInput) nameInput.focus();
        toast("Fração adicionada. Preencha os percentuais.");
      });
    }

    var ex1Btn = $("#calc-ex1");
    if (ex1Btn) {
      ex1Btn.addEventListener("click", function () {
        $('input[name="calc-basis"][value="MS"]', calcForm).checked = true;
        calcIntake.value = "400";
        calcFeces.value = "86";
        setRows([["PB", "26", "18.6"], ["FB", "3.5", "12"], ["ENN", "52.5", "31.3"], ["EE", "18", "5.2"]]);
        compute(false);
        toast("Dados do Ensaio 01 carregados na base MS.");
      });
    }

    var ex2Btn = $("#calc-ex2");
    if (ex2Btn) {
      ex2Btn.addEventListener("click", function () {
        $('input[name="calc-basis"][value="MN"]', calcForm).checked = true;
        calcIntake.value = "322.6";
        calcFeces.value = "89.8";
        calcMoistFood.value = "10";
        calcMoistFeces.value = "30";
        setRows([["PB", "26", "10.15"], ["FB", "2.8", "3.15"], ["EE", "14", "4.13"], ["ENN", "33.8", "46.48"]]);
        compute(false);
        toast("Dados do Ensaio 02 carregados na base MN. A MS é convertida pela umidade.");
      });
    }

    compute(false);
  }

  /* ---------------- flashcards ---------------- */
  var flashCards = [
    {
      id: "mn-ms", tag: "Fundamentos",
      frontTitle: "Matéria natural x matéria seca",
      frontText: "Qual é a diferença e por que a segunda é a base dos cálculos?",
      backTitle: "MN tem água; MS não.",
      backText: "Matéria natural é o alimento como oferecido. Matéria seca é o que resta após retirar a umidade. Comparar nutrientes na MS evita que a água distorça o resultado."
    },
    {
      id: "calc-ms", tag: "Fundamentos",
      frontTitle: "Como calcular a matéria seca?",
      frontText: "Você tem o percentual de umidade. Qual é a conta?",
      backTitle: "%MS = 100 − %umidade.",
      backText: "Um alimento com 10% de umidade tem 90% de matéria seca. A umidade não é nutriente: ela só dilui o que está na matéria natural."
    },
    {
      id: "mn-para-ms", tag: "Fundamentos",
      frontTitle: "Como mudar de MN para MS?",
      frontText: "Um nutriente está em % na matéria natural. Como expressá-lo na matéria seca?",
      backTitle: "%MS = %MN × 100 / %MS.",
      backText: "Exemplo: PB de 26% MN em um alimento com 90% de MS vira 26 × 100/90 = 28,89% MS. O nutriente não muda; a base muda."
    },
    {
      id: "pb", tag: "Bromatologia",
      frontTitle: "O que é proteína bruta?",
      frontText: "Como a PB é estimada e o que ela inclui?",
      backTitle: "PB = N × 6,25.",
      backText: "A proteína bruta é estimada pelo nitrogênio total multiplicado por 6,25. Inclui proteína verdadeira e nitrogênio não proteico (NPN)."
    },
    {
      id: "fb", tag: "Bromatologia",
      frontTitle: "O que é fibra bruta?",
      frontText: "Por que a FB costuma ter digestibilidade baixa?",
      backTitle: "É a fração fibrosa resistente.",
      backText: "A fibra bruta é determinada por digestão ácido-base e reúne componentes resistentes da parede celular. No Ensaio 01, teve a menor CDA: 26,29%."
    },
    {
      id: "enn", tag: "Bromatologia",
      frontTitle: "O que é extrato não nitrogenado?",
      frontText: "Como o ENN é obtido e o que ele representa?",
      backTitle: "É obtido por diferença.",
      backText: "ENN = 100 − (umidade + PB + FB + EE + MM) na MN. Na MS, sai a umidade. Representa amido, açúcares e parte da fibra; não é uma análise direta."
    },
    {
      id: "ee", tag: "Bromatologia",
      frontTitle: "O que é extrato etéreo?",
      frontText: "O que o EE mede e qual é a sua digestibilidade típica?",
      backTitle: "Lipídios e substâncias solúveis em éter.",
      backText: "O EE reúne lipídios e outros compostos extraídos por éter. Em geral é muito digestível: no Ensaio 01, a CDA foi 93,79%."
    },
    {
      id: "mm", tag: "Bromatologia",
      frontTitle: "O que é matéria mineral?",
      frontText: "Como a MM é determinada?",
      backTitle: "É o resíduo da incineração.",
      backText: "A matéria mineral corresponde às cinzas após incineração a 550–600 °C. Representa os minerais do alimento e não fornece energia."
    },
    {
      id: "cda", tag: "Método",
      frontTitle: "Qual é a fórmula do CDA?",
      frontText: "Escreva a expressão em percentual.",
      backTitle: "CDA = (ingerido − excretado) / ingerido × 100.",
      backText: "O nutriente ingerido vem do consumo × composição do alimento. O excretado vem da massa de fezes × composição das fezes. Os dois precisam estar na mesma base."
    },
    {
      id: "aparente", tag: "Método",
      frontTitle: "Aparente x digestibilidade verdadeira",
      frontText: "Por que o coeficiente é chamado de aparente?",
      backTitle: "Porque não desconta as perdas endógenas.",
      backText: "As fezes contêm nutriente não digerido e também células, enzimas, muco e microbiota. A digestibilidade aparente não separa essas perdas e, por isso, subestima a digestão verdadeira."
    },
    {
      id: "adaptacao", tag: "Método",
      frontTitle: "Por que 14 dias de adaptação?",
      frontText: "O que se busca estabilizar antes da colheita?",
      backTitle: "Consumo e microbiota.",
      backText: "A adaptação permite que o animal estabilize o consumo e a população microbiana com a nova dieta. Sem isso, a colheita mede a transição, não o alimento."
    },
    {
      id: "media", tag: "Método",
      frontTitle: "Por que usar a média dos animais?",
      frontText: "Cinco cães, cinco consumos diferentes. O que fazer?",
      backTitle: "Reduzir a variação individual.",
      backText: "O enunciado pede a média diária de consumo e de fezes. A média representa o grupo e reduz o efeito de um animal que comeu ou excretou fora do padrão."
    },
    {
      id: "ex1-ms", tag: "Ensaio 01",
      frontTitle: "CDA da MS no Ensaio 01",
      frontText: "400 g MS ingeridos; 86 g MS excretados. Qual é o coeficiente?",
      backTitle: "78,50%.",
      backText: "CDA MS = (400 − 86) / 400 × 100 = 78,50%. Note que esse valor não é a média das CDAs de PB, FB, ENN e EE."
    },
    {
      id: "ex1-fb", tag: "Ensaio 01",
      frontTitle: "A menor CDA do Ensaio 01",
      frontText: "Qual fração teve o menor coeficiente e por quê?",
      backTitle: "FB · 26,29%.",
      backText: "A fibra é a fração mais resistente à digestão. O resultado é coerente com a natureza da fração e com o esperado para alimentos com fibra."
    },
    {
      id: "ex2-medias", tag: "Ensaio 02",
      frontTitle: "Médias do Ensaio 02",
      frontText: "Quais são as médias de consumo e fezes, na MN e na MS?",
      backTitle: "322,6 e 89,8 g MN; 290,34 e 62,86 g MS.",
      backText: "Consumo MN = 1.613/5 = 322,6 g/dia. Fezes MN = 449/5 = 89,8 g/dia. Com 90% e 70% de MS, viram 290,34 e 62,86 g MS/dia."
    },
    {
      id: "ex2-enn", tag: "Ensaio 02",
      frontTitle: "ENN do Ensaio 02",
      frontText: "Quanto ENN há na ração e nas fezes, na MN e na MS?",
      backTitle: "Ração 33,80% MN / 37,56% MS; fezes 46,48% MN / 66,40% MS.",
      backText: "ENN da ração = 100 − (10 + 26 + 2,8 + 14 + 13,4) = 33,80% MN. Nas fezes = 100 − (30 + 10,15 + 3,15 + 4,13 + 6,09) = 46,48% MN. A conversão usa 90% e 70% de MS."
    }
  ];

  var flashcard = $("#flashcard");
  if (flashcard) {
    var flashDeck = flashCards.map(function (_, i) { return i; });
    var flashIndex = 0;
    var flashFrontTitle = $("#flash-front-title");
    var flashFrontText = $("#flash-front-text");
    var flashBackTitle = $("#flash-back-title");
    var flashBackText = $("#flash-back-text");
    var flashTag = $("#flash-tag");
    var flashIndexEl = $("#flash-index");
    var flashKnownCount = $("#flash-known-count");
    var flashBar = $("#flash-bar");

    function pad2(n) { return n < 10 ? "0" + n : String(n); }

    function updateFlashStats() {
      if (flashKnownCount) flashKnownCount.textContent = String(knownSet.size);
      if (flashBar) flashBar.style.setProperty("--p", (knownSet.size / flashCards.length * 100) + "%");
      if (knownSet.size === flashCards.length && !state.done.revisao) {
        state.done.revisao = true;
        saveJSON("nutri.done", state.done);
        updateProgress();
        flashSaved();
        toast("Baralho dominado. Etapa de revisão concluída.");
      }
    }

    function renderFlash() {
      var card = flashCards[flashDeck[flashIndex]];
      if (!card) return;
      flashcard.setAttribute("aria-pressed", "false");
      flashcard.setAttribute("aria-label", "Virar cartão: " + card.frontTitle);
      if (flashTag) flashTag.textContent = card.tag;
      if (flashIndexEl) flashIndexEl.textContent = pad2(flashIndex + 1) + " / " + pad2(flashCards.length);
      if (flashFrontTitle) flashFrontTitle.innerHTML = card.frontTitle;
      if (flashFrontText) flashFrontText.innerHTML = card.frontText;
      if (flashBackTitle) flashBackTitle.innerHTML = card.backTitle;
      if (flashBackText) flashBackText.innerHTML = card.backText;

      if (!seenSet.has(card.id)) {
        seenSet.add(card.id);
        state.seen = Array.from(seenSet);
        saveJSON("nutri.seen", state.seen);
      }
      updateFlashStats();
    }

    function flipFlash() {
      var flipped = flashcard.getAttribute("aria-pressed") === "true";
      flashcard.setAttribute("aria-pressed", String(!flipped));
      flashcard.setAttribute("aria-label", !flipped ? "Mostrar frente do cartão" : "Virar cartão");
    }

    function moveFlash(delta) {
      flashIndex = (flashIndex + delta + flashCards.length) % flashCards.length;
      renderFlash();
    }

    flashcard.addEventListener("click", flipFlash);

    var nextBtn = $("#flash-next");
    if (nextBtn) nextBtn.addEventListener("click", function () { moveFlash(1); });
    var prevBtn = $("#flash-prev");
    if (prevBtn) prevBtn.addEventListener("click", function () { moveFlash(-1); });

    var knownBtn = $("#flash-known");
    if (knownBtn) {
      knownBtn.addEventListener("click", function () {
        var card = flashCards[flashDeck[flashIndex]];
        if (!knownSet.has(card.id)) {
          knownSet.add(card.id);
          state.known = Array.from(knownSet);
          saveJSON("nutri.known", state.known);
          updateFlashStats();
          toast("Cartão marcado como dominado.");
        }
        moveFlash(1);
      });
    }

    var reviewBtn = $("#flash-review");
    if (reviewBtn) {
      reviewBtn.addEventListener("click", function () {
        var card = flashCards[flashDeck[flashIndex]];
        if (knownSet.has(card.id)) {
          knownSet.delete(card.id);
          state.known = Array.from(knownSet);
          saveJSON("nutri.known", state.known);
          updateFlashStats();
        }
        moveFlash(1);
      });
    }

    var shuffleBtn = $("#flash-shuffle");
    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", function () {
        for (var i = flashDeck.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = flashDeck[i];
          flashDeck[i] = flashDeck[j];
          flashDeck[j] = tmp;
        }
        flashIndex = 0;
        renderFlash();
        toast("Baralho embaralhado.");
      });
    }

    var resetBtn = $("#flash-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        knownSet.clear();
        seenSet.clear();
        state.known = [];
        state.seen = [];
        saveJSON("nutri.known", state.known);
        saveJSON("nutri.seen", state.seen);
        flashDeck = flashCards.map(function (_, i) { return i; });
        flashIndex = 0;
        renderFlash();
        toast("Baralho reiniciado. O progresso das etapas foi mantido.");
      });
    }

    renderFlash();
  }

  /* ---------------- simulado ---------------- */
  var quizData = [
    {
      q: "Qual expressão representa corretamente o coeficiente de digestibilidade aparente?",
      options: [
        "(ingerido + excretado) / ingerido × 100",
        "(ingerido − excretado) / ingerido × 100",
        "excretado / ingerido × 100",
        "(ingerido − excretado) / excretado × 100"
      ],
      correct: 1,
      short: "Fórmula do CDA",
      why: "O CDA mede quanto do nutriente ingerido não reapareceu nas fezes. Por isso: (ingerido − excretado) dividido pelo ingerido, vezes 100."
    },
    {
      q: "Um alimento apresenta CDA de 80% para proteína bruta. O que isso significa?",
      options: [
        "80% da proteína foi absorvida e 20% apareceu nas fezes.",
        "80% da proteína é indigestível.",
        "20% da proteína foi absorvida.",
        "O alimento contém 80% de proteína bruta."
      ],
      correct: 0,
      short: "Interpretação do CDA",
      why: "O coeficiente é a proporção do nutriente consumido que não foi recuperada nas fezes. CDA de 80% significa 80% aparentemente absorvido e 20% excretado."
    },
    {
      q: "Por que consumo, fezes e composição devem ser expressos na mesma base?",
      options: [
        "Para aumentar os valores encontrados.",
        "Para eliminar a água e comparar os materiais de forma justa.",
        "Porque a matéria natural não pode ser pesada.",
        "Porque o ENN só existe na matéria seca."
      ],
      correct: 1,
      short: "Base MS",
      why: "A água dilui os nutrientes. Ao trabalhar na MS, alimento e fezes são comparados sem a interferência da umidade. O importante é não misturar bases."
    },
    {
      q: "No Ensaio 01, qual é a CDA da proteína bruta (PB)?",
      options: ["26,29%", "78,50%", "84,62%", "93,79%"],
      correct: 2,
      short: "CDA da PB · Ensaio 01",
      why: "PB ingerida = 400 × 26/100 = 104 g. PB excretada = 86 × 18,6/100 = 16 g. CDA = (104 − 16)/104 × 100 = 84,62%."
    },
    {
      q: "No Ensaio 01, qual fração apresentou a menor digestibilidade aparente?",
      options: ["PB", "FB", "ENN", "EE"],
      correct: 1,
      short: "Menor CDA · Ensaio 01",
      why: "A fibra bruta teve CDA de 26,29%. É a fração mais resistente à digestão, o que explica o menor aproveitamento aparente."
    },
    {
      q: "No Ensaio 02, qual é a média de consumo na matéria natural?",
      options: ["290,34 g/dia", "322,6 g/dia", "89,8 g/dia", "62,86 g/dia"],
      correct: 1,
      short: "Consumo médio MN · Ensaio 02",
      why: "Soma dos consumos: 325 + 345 + 310 + 307 + 326 = 1.613 g. Dividindo por 5 animais: 322,6 g MN/dia."
    },
    {
      q: "No Ensaio 02, qual é a média de fezes na matéria seca?",
      options: ["89,8 g/dia", "62,86 g/dia", "70 g/dia", "30 g/dia"],
      correct: 1,
      short: "Fezes médias MS · Ensaio 02",
      why: "A média na MN é 89,8 g/dia. As fezes têm 30% de umidade, logo 70% de MS: 89,8 × 70/100 = 62,86 g MS/dia."
    },
    {
      q: "No Ensaio 02, qual é o ENN da ração expresso na matéria seca?",
      options: ["33,80%", "37,56%", "46,48%", "66,40%"],
      correct: 1,
      short: "ENN da ração na MS",
      why: "Na MN, ENN = 100 − (10 + 26 + 2,8 + 14 + 13,4) = 33,80%. A ração tem 90% de MS: 33,80 × 100/90 = 37,56% MS."
    },
    {
      q: "No Ensaio 02, qual é a CDA do ENN?",
      options: ["89,13%", "78,35%", "61,72%", "41,74%"],
      correct: 2,
      short: "CDA do ENN · Ensaio 02",
      why: "ENN ingerido = 290,34 × 37,56% = 109,04 g/dia. Excretado = 62,86 × 66,40% = 41,74 g/dia. CDA = (109,04 − 41,74)/109,04 × 100 = 61,72%."
    },
    {
      q: "A digestibilidade aparente recebe esse nome porque:",
      options: [
        "o cálculo é apenas uma aproximação matemática.",
        "não desconta as perdas endógenas que também aparecem nas fezes.",
        "só pode ser calculada na matéria natural.",
        "não pode ser expressa em percentual."
      ],
      correct: 1,
      short: "Aparente x verdadeira",
      why: "As fezes contêm nutriente não digerido e perdas endógenas (células, enzimas, muco, microbiota). O CDA aparente não separa essas perdas; por isso subestima a digestão verdadeira."
    }
  ];

  var quizContent = $("#quiz-content");
  if (quizContent) {
    var quizIndex = 0;
    var quizScore = 0;
    var quizResults = [];
    var quizCount = $("#quiz-count");
    var quizProgress = $("#quiz-progress");
    var quizBestEl = $("#quiz-best");
    var quizAttemptsEl = $("#quiz-attempts");
    var quizLastEl = $("#quiz-last");
    var quizReviewEl = $("#quiz-review");

    function updateQuizSide() {
      if (quizBestEl) quizBestEl.textContent = state.quizAttempts > 0 ? state.quizBest + "%" : "—";
      if (quizAttemptsEl) quizAttemptsEl.textContent = String(state.quizAttempts);
      if (quizLastEl) quizLastEl.textContent = state.quizLast === null || typeof state.quizLast === "undefined" ? "—" : state.quizLast + "%";
      if (quizReviewEl) {
        if (!state.quizResults || !state.quizResults.length) {
          quizReviewEl.innerHTML = '<div>Responda o simulado para ver o resumo.</div>';
        } else {
          quizReviewEl.innerHTML = state.quizResults.map(function (r) {
            return '<div><span class="' + (r.ok ? "ok" : "no") + '">' + (r.ok ? "✓" : "×") + "</span><span>" + escapeHTML(r.q) + "</span></div>";
          }).join("");
        }
      }
    }

    function setQuizProgress(value) {
      if (quizProgress) quizProgress.style.setProperty("--p", clamp(value, 0, 100) + "%");
    }

    function renderQuizQuestion() {
      if (quizIndex >= quizData.length) {
        renderQuizResult();
        return;
      }
      var item = quizData[quizIndex];
      if (quizCount) quizCount.textContent = (quizIndex + 1) + " / " + quizData.length;
      setQuizProgress(quizIndex / quizData.length * 100);

      var optionsHTML = item.options.map(function (option, i) {
        return '<button class="option" type="button" data-index="' + i + '">' +
          '<span class="letter">' + String.fromCharCode(65 + i) + "</span>" +
          "<span>" + escapeHTML(option) + "</span>" +
          "</button>";
      }).join("");

      quizContent.innerHTML =
        '<div class="quiz-question">' + escapeHTML(item.q) + "</div>" +
        '<div class="quiz-options" role="group" aria-label="Alternativas">' + optionsHTML + "</div>" +
        '<div class="quiz-feedback" id="quiz-feedback" hidden></div>' +
        '<div class="quiz-actions">' +
          '<span class="mono" style="font-size:0.55rem;letter-spacing:0.06em;color:var(--ink-faint);">Questão ' + (quizIndex + 1) + " de " + quizData.length + "</span>" +
          '<button class="btn btn--primary" type="button" id="quiz-next" disabled>' + (quizIndex === quizData.length - 1 ? "Ver resultado" : "Próxima questão") + "</button>" +
        "</div>";

      var optionButtons = $$(".option", quizContent);
      var feedback = $("#quiz-feedback");
      var nextButton = $("#quiz-next");
      var answered = false;

      optionButtons.forEach(function (button) {
        button.addEventListener("click", function () {
          if (answered) return;
          answered = true;
          var chosen = Number(button.getAttribute("data-index"));
          var correct = chosen === item.correct;

          optionButtons.forEach(function (btn, i) {
            btn.disabled = true;
            if (i === item.correct) btn.classList.add("is-correct");
          });
          if (!correct) button.classList.add("is-wrong");

          if (correct) quizScore += 1;
          quizResults.push({ q: item.short, ok: correct });
          setQuizProgress((quizIndex + 1) / quizData.length * 100);

          if (feedback) {
            feedback.hidden = false;
            feedback.className = "quiz-feedback" + (correct ? "" : " is-wrong");
            feedback.innerHTML = "<strong>" + (correct ? "Correto." : "Ainda não.") + "</strong> " +
              (correct ? "" : "A alternativa correta é <strong>" + String.fromCharCode(65 + item.correct) + "</strong>. ") +
              escapeHTML(item.why);
          }
          if (nextButton) nextButton.disabled = false;
        });
      });

      if (nextButton) {
        nextButton.addEventListener("click", function () {
          quizIndex += 1;
          renderQuizQuestion();
        });
      }
    }

    function renderQuizResult() {
      var pct = Math.round(quizScore / quizData.length * 100);
      state.quizAttempts += 1;
      state.quizLast = pct;
      state.quizBest = Math.max(state.quizBest || 0, pct);
      state.quizResults = quizResults.slice();
      saveJSON("nutri.quizAttempts", state.quizAttempts);
      saveJSON("nutri.quizLast", state.quizLast);
      saveJSON("nutri.quizBest", state.quizBest);
      saveJSON("nutri.quizResults", state.quizResults);
      updateQuizSide();
      flashSaved();

      if (pct >= 70 && !state.done.simulado) {
        state.done.simulado = true;
        saveJSON("nutri.done", state.done);
        updateProgress();
        toast("Meta alcançada: simulado com " + pct + "%. Etapa concluída.");
      } else {
        toast("Simulado concluído: " + pct + "%.");
      }

      if (quizCount) quizCount.textContent = "Resultado";
      setQuizProgress(100);

      var message;
      if (pct >= 90) message = "Bancada dominada. Você não está só repetindo a fórmula: está interpretando o resultado.";
      else if (pct >= 70) message = "Meta alcançada. Antes de fechar, releia as questões erradas e explique cada uma em voz alta.";
      else if (pct >= 50) message = "Você está no caminho. Volte ao método, refaça um ensaio e tente de novo.";
      else message = "Vale reconstruir a base: fundamentos, fórmula e uma passada lenta pelo Ensaio 01.";

      quizContent.innerHTML =
        '<div class="quiz-result">' +
          '<span class="tag ' + (pct >= 70 ? "tag--olive" : "tag--rust") + '">' + (pct >= 70 ? "Meta alcançada" : "Revisar") + "</span>" +
          '<div class="score">' + pct + "<small>%</small></div>" +
          "<p style=\"font-size:1.05rem;max-width:52ch;\">" + message + "</p>" +
          '<p class="mono" style="font-size:0.6rem;color:var(--ink-faint);">' + quizScore + " acertos em " + quizData.length + " questões · melhor resultado: " + state.quizBest + "%</p>" +
          '<div class="btn-row" style="margin-top:10px;">' +
            '<button class="btn btn--primary" type="button" id="quiz-again">Refazer simulado</button>' +
            '<a class="btn" href="#revisao">Revisar cartões</a>' +
            '<a class="btn" href="resumo.html" target="_blank" rel="noopener">Abrir resumo ↗</a>' +
          "</div>" +
        "</div>";

      var again = $("#quiz-again");
      if (again) {
        again.addEventListener("click", function () {
          quizIndex = 0;
          quizScore = 0;
          quizResults = [];
          renderQuizQuestion();
        });
      }
    }

    var restart = $("#quiz-restart");
    if (restart) {
      restart.addEventListener("click", function () {
        quizIndex = 0;
        quizScore = 0;
        quizResults = [];
        renderQuizQuestion();
        toast("Simulado reiniciado.");
      });
    }

    updateQuizSide();
    renderQuizQuestion();
  }

  /* ---------------- inicialização ---------------- */
  updateProgress();
  route();
})();
