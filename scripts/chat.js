(function () {
  const dialog = document.getElementById("siteChat");
  const trigger = document.getElementById("openChat");
  const close = document.getElementById("closeChat");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const send = document.getElementById("sendChat");
  const starters = document.getElementById("chatStarters");
  const messages = document.getElementById("chatMessages");
  const pending = document.getElementById("chatPending");
  const scroll = document.getElementById("chatScroll");
  const endpoint = "https://exercitodebots.com/api/chat";
  const history = [];
  let busy = false;

  function showLatest() {
    scroll.scrollTop = scroll.scrollHeight;
  }

  function addMessage(kind, text, shortcut) {
    const item = document.createElement("div");
    item.className = `chat-message chat-message-${kind}`;
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    item.append(paragraph);

    if (shortcut?.label && shortcut?.view) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chat-shortcut";
      button.textContent = `${shortcut.label} ↗`;
      button.addEventListener("click", () => {
        dialog.close();
        document.dispatchEvent(new CustomEvent("chat:navigate", { detail: shortcut }));
      });
      item.append(button);
    }
    messages.append(item);
    showLatest();
  }

  async function ask(question) {
    if (busy || !question || question.length > 500) return;
    busy = true;
    send.disabled = true;
    starters.hidden = true;
    addMessage("user", question);
    input.value = "";
    pending.hidden = false;
    showLatest();

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history }),
        signal: AbortSignal.timeout(38_000),
      });
      const result = await response.json();
      if (!response.ok || !result.answer) {
        addMessage("notice", result.error || "O chat está indisponível agora. Tente de novo.", result.shortcut);
        if (!input.value) input.value = question;
        return;
      }

      addMessage("bot", result.answer, result.shortcut);
      history.push({ role: "user", content: question }, { role: "assistant", content: result.answer.slice(0, 600) });
      if (history.length > 6) history.splice(0, 2);
    } catch {
      addMessage("notice", "A conexão falhou ou a resposta demorou demais. Tente de novo.");
      if (!input.value) input.value = question;
    } finally {
      busy = false;
      pending.hidden = true;
      send.disabled = false;
    }
  }

  trigger.addEventListener("click", () => {
    dialog.showModal();
    if (matchMedia("(pointer: fine)").matches) input.focus();
    showLatest();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom
    ) dialog.close();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value.trim());
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  starters.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    input.focus({ preventScroll: true });
    ask(button.textContent.trim());
  });
})();
