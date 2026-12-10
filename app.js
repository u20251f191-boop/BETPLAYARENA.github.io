/* ==========================================================================
   LÓGICA INTERACTIVA BETPLAY ARENA (Vanilla JS Compatible con GitHub Pages)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const state = {
    balance: 250.0,
    funSpentWeekly: 15.0,
    funWeeklyCap: 50.0,
    activeSegment: "view-fun",
    accountPaused: false,
    funSelection: null,
    parlaySelections: [],
    oddsFormat: "decimal"
  };

  const toastEl = document.getElementById("toast");
  let toastTimer;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3800);
  }

  function updateBalanceUI() {
    document.getElementById("userBalance").textContent = `$${state.balance.toFixed(2)}`;
  }

  const tabButtons = document.querySelectorAll(".tab-btn");
  const views = document.querySelectorAll(".segment-view");
  const chatContextLabel = document.getElementById("chatContextLabel");

  const segmentNames = {
    "view-fun": "Modo: Diversión y Ocio",
    "view-pro": "Modo: Experto / Pro",
    "view-support": "Modo: Protección y Apoyo"
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      state.activeSegment = targetId;

      tabButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      views.forEach((view) => {
        view.classList.toggle("active", view.id === targetId);
      });

      chatContextLabel.textContent = segmentNames[targetId];
    });
  });

  const tooltipTriggers = document.querySelectorAll(".tooltip-trigger");
  const funTooltipBox = document.getElementById("funTooltipBox");

  tooltipTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      funTooltipBox.textContent = trigger.dataset.tip;
      funTooltipBox.hidden = false;
    });
  });

  const oddButtons = document.querySelectorAll(".odd-btn");
  const funEmptyState = document.getElementById("funEmptyState");
  const funBetForm = document.getElementById("funBetForm");
  const funAmountInput = document.getElementById("funAmountInput");
  const funPotentialWin = document.getElementById("funPotentialWin");
  const funErrorMsg = document.getElementById("funErrorMsg");

  function updateFunPreview() {
    if (!state.funSelection) return;
    const amount = parseFloat(funAmountInput.value) || 0;
    const payout = amount * state.funSelection.odd;
    funPotentialWin.textContent = `$${payout.toFixed(2)}`;
  }

  oddButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.accountPaused) {
        showToast("Tu cuenta está en pausa preventiva. No se permiten jugadas.");
        return;
      }

      oddButtons.forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");

      state.funSelection = {
        match: btn.dataset.match,
        pick: btn.dataset.pick,
        odd: parseFloat(btn.dataset.odd)
      };

      document.getElementById("funMatchLabel").textContent = state.funSelection.match;
      document.getElementById("funPickLabel").textContent = state.funSelection.pick;
      document.getElementById("funOddLabel").textContent = state.funSelection.odd.toFixed(2);

      funEmptyState.hidden = true;
      funBetForm.hidden = false;
      funErrorMsg.textContent = "";
      updateFunPreview();
    });
  });

  document.querySelectorAll(".chip-amt").forEach((chip) => {
    chip.addEventListener("click", () => {
      funAmountInput.value = chip.dataset.val;
      updateFunPreview();
    });
  });

  funAmountInput.addEventListener("input", updateFunPreview);

  funBetForm.addEventListener("submit", (e) => {
    e.preventDefault();
    funErrorMsg.textContent = "";

    if (state.accountPaused) {
      funErrorMsg.textContent = "La cuenta tiene una pausa activa.";
      return;
    }

    const amount = parseFloat(funAmountInput.value);
    const confirmed = document.getElementById("funConfirmCheck").checked;

    if (isNaN(amount) || amount < 1 || amount > 25) {
      funErrorMsg.textContent = "Ingresa un monto recreativo válido entre $1 y $25.";
      return;
    }

    if (state.funSpentWeekly + amount > state.funWeeklyCap) {
      funErrorMsg.textContent = "Este monto supera tu presupuesto semanal de ocio ($50).";
      return;
    }

    if (!confirmed) {
      funErrorMsg.textContent = "Marca la casilla de confirmación antes de continuar.";
      return;
    }

    state.balance -= amount;
    state.funSpentWeekly += amount;
    updateBalanceUI();

    const pct = Math.min(100, (state.funSpentWeekly / state.funWeeklyCap) * 100);
    document.getElementById("funBudgetBar").style.width = `${pct}%`;
    document.getElementById("funBudgetText").textContent =
      `$${state.funSpentWeekly.toFixed(2)} / $${state.funWeeklyCap.toFixed(2)}`;

    document.getElementById("funConfirmCheck").checked = false;
    showToast(`✅ Jugada recreativa de $${amount.toFixed(2)} registrada con éxito.`);
  });

  const oddsFormatSelect = document.getElementById("oddsFormatSelect");
  const proOddButtons = document.querySelectorAll(".pro-odd-btn");

  function formatOdd(decimalOdd, format) {
    if (format === "american") {
      return decimalOdd >= 2.0
        ? `+${Math.round((decimalOdd - 1) * 100)}`
        : `${Math.round(-100 / (decimalOdd - 1))}`;
    }
    if (format === "fractional") {
      const num = Math.round((decimalOdd - 1) * 10);
      return `${num}/10`;
    }
    return decimalOdd.toFixed(2);
  }

  oddsFormatSelect.addEventListener("change", () => {
    state.oddsFormat = oddsFormatSelect.value;
    proOddButtons.forEach((btn) => {
      const dec = parseFloat(btn.dataset.odd);
      btn.textContent = formatOdd(dec, state.oddsFormat);
    });
  });

  const kellyProbInput = document.getElementById("kellyProb");
  const kellyOddInput = document.getElementById("kellyOdd");
  const kellyOutput = document.getElementById("kellyOutput");

  function calculateKelly() {
    const p = (parseFloat(kellyProbInput.value) || 0) / 100;
    const b = (parseFloat(kellyOddInput.value) || 1) - 1;
    const q = 1 - p;
    if (b <= 0) {
      kellyOutput.textContent = "0% ($0.00)";
      return;
    }
    const fullKelly = (b * p - q) / b;
    const quarterKelly = Math.max(0, fullKelly * 0.25);
    const suggestedDollar = state.balance * quarterKelly;
    kellyOutput.textContent = `${(quarterKelly * 100).toFixed(2)}% ($${suggestedDollar.toFixed(2)})`;
  }

  kellyProbInput.addEventListener("input", calculateKelly);
  kellyOddInput.addEventListener("input", calculateKelly);

  const parlayList = document.getElementById("parlayList");
  const parlayTotalOdd = document.getElementById("parlayTotalOdd");
  const parlayImpliedProb = document.getElementById("parlayImpliedProb");
  const parlayPayout = document.getElementById("parlayPayout");
  const proStakeInput = document.getElementById("proStakeInput");
  const varianceWarning = document.getElementById("varianceWarning");

  function renderParlay() {
    if (state.parlaySelections.length === 0) {
      parlayList.innerHTML = `<p class="empty-box">Agrega 1 o más selecciones desde la tabla de mercados.</p>`;
      parlayTotalOdd.textContent = "1.00";
      parlayImpliedProb.textContent = "0%";
      parlayPayout.textContent = "$0.00";
      varianceWarning.hidden = true;
      return;
    }

    parlayList.innerHTML = state.parlaySelections
      .map(
        (item) => `
        <div class="parlay-chip">
          <span>${item.label}</span>
          <strong>@${item.odd.toFixed(2)}</strong>
        </div>`
      )
      .join("");

    const combinedOdd = state.parlaySelections.reduce((acc, item) => acc * item.odd, 1);
    const implied = (1 / combinedOdd) * 100;
    const stake = parseFloat(proStakeInput.value) || 0;

    parlayTotalOdd.textContent = combinedOdd.toFixed(2);
    parlayImpliedProb.textContent = `${implied.toFixed(1)}%`;
    parlayPayout.textContent = `$${(stake * combinedOdd).toFixed(2)}`;
    varianceWarning.hidden = state.parlaySelections.length < 3;
  }

  proOddButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const existingIndex = state.parlaySelections.findIndex((s) => s.id === id);

      if (existingIndex > -1) {
        state.parlaySelections.splice(existingIndex, 1);
        btn.classList.remove("active");
      } else {
        state.parlaySelections.push({
          id,
          label: btn.dataset.label,
          odd: parseFloat(btn.dataset.odd)
        });
        btn.classList.add("active");
      }
      renderParlay();
    });
  });

  proStakeInput.addEventListener("input", renderParlay);

  document.getElementById("clearParlayBtn").addEventListener("click", () => {
    state.parlaySelections = [];
    proOddButtons.forEach((b) => b.classList.remove("active"));
    renderParlay();
  });

  document.getElementById("proBetForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const proError = document.getElementById("proErrorMsg");
    proError.textContent = "";

    if (state.accountPaused) {
      proError.textContent = "Cuenta pausada por seguridad.";
      return;
    }
    if (state.parlaySelections.length === 0) {
      proError.textContent = "Selecciona al menos un mercado.";
      return;
    }
    const stake = parseFloat(proStakeInput.value);
    if (isNaN(stake) || stake < 1 || stake > state.balance) {
      proError.textContent = "Monto inválido o superior a tu saldo disponible.";
      return;
    }

    state.balance -= stake;
    updateBalanceUI();
    showToast(`⚡ Orden Pro ejecutada por $${stake.toFixed(2)}.`);
  });

  const essentialInput = document.getElementById("essentialInput");
  essentialInput.addEventListener("input", () => {
    const val = Math.max(0, parseFloat(essentialInput.value) || 0);
    const daysFood = Math.max(1, Math.round(val / 10));
    const billPct = Math.round((val / 50) * 100);
    const trips = Math.round(val / 1.5);

    document.getElementById("impactFood").textContent = `${daysFood} días`;
    document.getElementById("impactBills").textContent = `${billPct}%`;
    document.getElementById("impactTransport").textContent = `${trips} viajes`;
  });

  const pauseFeedback = document.getElementById("pauseFeedback");
  function activatePause(durationText) {
    state.accountPaused = true;
    pauseFeedback.textContent = `🔒 Protección activada: apuestas bloqueadas durante ${durationText}.`;
    pauseFeedback.hidden = false;
    showToast(`Cuenta pausada por ${durationText}.`);
  }

  document.getElementById("pause24Btn").addEventListener("click", () => activatePause("24 horas"));
  document.getElementById("pause7dBtn").addEventListener("click", () => activatePause("7 días"));

  document.getElementById("supportLimitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const cap = parseFloat(document.getElementById("dailyCapInput").value);
    const err = document.getElementById("supportErrorMsg");
    err.textContent = "";

    if (isNaN(cap) || cap < 0 || cap > 50) {
      err.textContent = "El límite de protección debe estar entre $0 y $50.";
      return;
    }
    showToast(`🛡️ Tope diario de protección guardado en $${cap.toFixed(2)}.`);
  });

  document.querySelectorAll(".btn-quiz").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = document.getElementById("quizResultBox");
      box.hidden = false;
      if (btn.dataset.ans === "yes") {
        box.innerHTML =
          "💛 <strong>Gracias por tu honestidad.</strong> Apostar para cubrir deudas suele aumentar las pérdidas. Te recomendamos activar una pausa de 7 días o hablar gratis con un consejero al <b>0800-11-2233</b>.";
      } else {
        box.innerHTML =
          "✅ <strong>¡Excelente!</strong> Mantener las apuestas como entretenimiento con dinero sobrante es la forma más segura de participar.";
      }
    });
  });

  const helpModal = document.getElementById("helpModal");
  document.getElementById("openHelpModalBtn").addEventListener("click", () => {
    helpModal.hidden = false;
  });
  document.getElementById("footerHelpBtn").addEventListener("click", () => {
    helpModal.hidden = false;
  });
  document.getElementById("closeHelpModalBtn").addEventListener("click", () => {
    helpModal.hidden = true;
  });

  document.getElementById("selfExcludeBtn").addEventListener("click", () => {
    activatePause("tiempo indefinido (Autoexclusión)");
    helpModal.hidden = true;
  });

  document.getElementById("helpCallbackForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("helpName").value.trim();
    const contact = document.getElementById("helpContact").value.trim();
    const err = document.getElementById("helpFormError");
    err.textContent = "";

    if (name.length < 2 || contact.length < 5) {
      err.textContent = "Por favor ingresa tu nombre y un teléfono o correo válido.";
      return;
    }

    helpModal.hidden = true;
    e.target.reset();
    showToast("📞 Solicitud enviada. Un consejero confidencial te contactará pronto.");
  });

  const chatbotWindow = document.getElementById("chatbotWindow");
  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");

  document.getElementById("chatbotToggleBtn").addEventListener("click", () => {
    chatbotWindow.hidden = !chatbotWindow.hidden;
  });

  document.getElementById("closeChatBtn").addEventListener("click", () => {
    chatbotWindow.hidden = true;
  });

  function addChatMessage(text, sender) {
    const div = document.createElement("div");
    div.className = `msg ${sender}`;
    div.textContent = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function getBotReply(query) {
    const q = query.toLowerCase();
    if (q.includes("ayuda") || q.includes("deuda") || q.includes("necesito dinero")) {
      return "Si sientes presión económica, por favor no apuestes dinero de tus gastos básicos. Puedes llamar gratis al 0800-11-2233 o pulsar 'Pedir Ayuda' arriba.";
    }
    if (q.includes("cuota")) {
      return "La cuota representa el multiplicador de tu apuesta. Por ejemplo, $10 a cuota 2.00 devuelve $20 ($10 de ganancia neta).";
    }
    if (q.includes("limite") || q.includes("límite")) {
      return "Puedes fijar un tope diario en la pestaña 'Protección y Apoyo' o pausar tu cuenta por 24 horas con un clic.";
    }
    if (state.activeSegment === "view-pro") {
      return "En Modo Pro puedes usar la calculadora de Kelly fraccionado (25%) para evitar sobreapostar en eventos de alta varianza.";
    }
    return "Estoy aquí para guiarte. Puedes preguntarme sobre cuotas, presupuestos recreativos o herramientas de pausa.";
  }

  function handleUserQuery(text) {
    if (!text.trim()) return;
    addChatMessage(text, "user");
    setTimeout(() => {
      addChatMessage(getBotReply(text), "bot");
    }, 350);
  }

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleUserQuery(chatInput.value);
    chatInput.value = "";
  });

  document.querySelectorAll("#chatQuickReplies button").forEach((btn) => {
    btn.addEventListener("click", () => {
      handleUserQuery(btn.dataset.q);
    });
  });
});