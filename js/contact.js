export const CONTACT_MESSAGES_KEY = "nova-contact-messages-v1";

export function initContactForm() {
  const form = document.querySelector("#contactForm");
  if (!form) return;
  const error = document.querySelector("#contactError");
  const success = document.querySelector("#contactSuccess");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.querySelector("#contactName").value.trim();
    const email = document.querySelector("#contactEmail").value.trim();
    const subject = document.querySelector("#contactSubject").value.trim();
    const message = document.querySelector("#contactMessage").value.trim();
    success.hidden = true;

    if (!name || !email || !subject || !message) {
      error.textContent = "Complete every field before sending your message.";
      error.hidden = false;
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      error.textContent = "Enter a valid email address.";
      error.hidden = false;
      return;
    }

    const entry = { id: `msg_${Date.now()}`, name, email, subject, message, createdAt: new Date().toISOString(), status: "New" };
    let messages = [];
    try {
      messages = JSON.parse(window.localStorage.getItem(CONTACT_MESSAGES_KEY) || "[]");
      if (!Array.isArray(messages)) messages = [];
      window.localStorage.setItem(CONTACT_MESSAGES_KEY, JSON.stringify([...messages, entry]));
    } catch {
      error.textContent = "Your browser could not save this message.";
      error.hidden = false;
      return;
    }
    error.hidden = true;
    success.hidden = false;
    form.reset();
  });
}
