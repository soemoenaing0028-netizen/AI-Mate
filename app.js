const form = document.querySelector("#chat-form");
const input = document.querySelector("#message-input");
const sendButton = document.querySelector("#send-button");
const messageList = document.querySelector("#message-list");
const suggestions = document.querySelector("#suggestions");

const conversation = [
  { role: "assistant", content: "Hello! How can I help you today?" },
];
let isWaiting = false;

function scrollToLatest() {
  messageList.scrollTo({ top: messageList.scrollHeight, behavior: "smooth" });
}

function updateSendButton() {
  sendButton.disabled = isWaiting || !input.value.trim();
}

function resizeInput() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
  input.style.overflowY = input.scrollHeight > 180 ? "auto" : "hidden";
}

function addMessage(role, text) {
  const message = document.createElement("article");
  message.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;

  if (role === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML = `<svg viewBox="0 0 32 32" fill="none"><path d="M16 4.5 18.9 13l8.6 3-8.6 2.9-2.9 8.6-2.9-8.6L4.5 16l8.6-3L16 4.5Z" fill="currentColor"/><circle cx="24.8" cy="7.2" r="2.2" fill="currentColor"/></svg>`;
    message.append(avatar);
  }

  const content = document.createElement("div");
  content.className = "message-content";

  const meta = document.createElement("div");
  meta.className = "message-meta";
  const sender = document.createElement("span");
  sender.className = "sender-name";
  sender.textContent = role === "user" ? "You" : "AI Mate";
  const time = document.createElement("span");
  time.className = "message-time";
  time.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
  meta.append(sender, time);

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  bubble.append(paragraph);
  content.append(meta, bubble);
  message.append(content);
  messageList.append(message);
  scrollToLatest();
  return message;
}

function addTypingIndicator() {
  const message = document.createElement("article");
  message.className = "message assistant-message";
  message.setAttribute("aria-label", "AI Mate is typing");

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.innerHTML = `<svg viewBox="0 0 32 32" fill="none"><path d="M16 4.5 18.9 13l8.6 3-8.6 2.9-2.9 8.6-2.9-8.6L4.5 16l8.6-3L16 4.5Z" fill="currentColor"/><circle cx="24.8" cy="7.2" r="2.2" fill="currentColor"/></svg>`;

  const content = document.createElement("div");
  content.className = "message-content";
  const bubble = document.createElement("div");
  bubble.className = "bubble typing-bubble";
  bubble.setAttribute("role", "status");
  bubble.setAttribute("aria-label", "AI Mate is thinking");
  for (let i = 0; i < 3; i += 1) {
    const dot = document.createElement("span");
    dot.className = "typing-dot";
    bubble.append(dot);
  }
  content.append(bubble);
  message.append(avatar, content);
  messageList.append(message);
  scrollToLatest();
  return message;
}

async function sendMessage(text) {
  const message = text.trim();
  if (!message || isWaiting) return;

  suggestions?.remove();
  conversation.push({ role: "user", content: message });
  if (conversation.length > 40) {
    conversation.splice(1, conversation.length - 40);
  }
  addMessage("user", message);
  input.value = "";
  resizeInput();
  isWaiting = true;
  updateSendButton();
  const typingIndicator = addTypingIndicator();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversation }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "AI Mate couldn't respond right now. Please try again.");
    }
    if (typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("AI Mate returned an empty response. Please try again.");
    }
    conversation.push({ role: "assistant", content: data.reply });
    addMessage("assistant", data.reply);
  } catch (error) {
    const messageText = error instanceof TypeError
      ? "Couldn't connect to AI Mate. Check your connection and try again."
      : error.message;
    addMessage("assistant", messageText);
  } finally {
    typingIndicator.remove();
    isWaiting = false;
    updateSendButton();
    input.focus();
    scrollToLatest();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

input.addEventListener("input", () => {
  resizeInput();
  updateSendButton();
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    form.requestSubmit();
  }
});

suggestions?.addEventListener("click", (event) => {
  const button = event.target.closest(".suggestion");
  if (!button) return;
  sendMessage(button.textContent);
});

resizeInput();