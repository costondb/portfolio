(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    // Footer year
    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    // Mobile nav
    const toggle = document.querySelector(".nav-toggle");
    const links = document.querySelector(".nav-links");
    if (toggle && links) {
      toggle.addEventListener("click", () => {
        const open = links.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      links.querySelectorAll("a").forEach((a) =>
        a.addEventListener("click", () => {
          links.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
        })
      );
    }

    // QR code that always points to wherever the site is hosted.
    // On GitHub Pages this becomes https://<username>.github.io/<repo>/
    const qrEl = document.getElementById("qrcode");
    if (qrEl && window.QRCode) {
      const url = window.location.protocol.startsWith("http")
        ? window.location.origin + window.location.pathname.replace(/index\.html$/, "")
        : "https://github.com/";
      new QRCode(qrEl, { text: url, width: 150, height: 150, correctLevel: QRCode.CorrectLevel.M });
      qrEl.title = url;
    } else if (qrEl) {
      // Fallback if the QR library can't load: use the pre-generated image.
      qrEl.innerHTML = '<img src="assets/qr-code.png" width="150" height="150" alt="QR code linking to this portfolio">';
    }

    // Contact form: validates input, then opens the visitor's email app with the message filled in.
    // (A static site has no server, so mailto is the simplest reliable delivery.)
    const form = document.getElementById("contact-form");
    if (form) {
      const status = form.querySelector(".form-status");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = form.name.value.trim();
        const email = form.email.value.trim();
        const message = form.message.value.trim();
        status.className = "form-status";

        if (!name || !email || !message) {
          status.textContent = "Please fill out every field.";
          status.classList.add("error");
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          status.textContent = "Please enter a valid email address.";
          status.classList.add("error");
          return;
        }

        const subject = encodeURIComponent("Portfolio message from " + name);
        const body = encodeURIComponent(message + "\n\nFrom: " + name + " (" + email + ")");
        window.location.href = "mailto:costondb@gmail.com?subject=" + subject + "&body=" + body;
        status.textContent = "Opening your email app to send the message. Thanks for reaching out!";
        status.classList.add("success");
        form.reset();
      });
    }
  });
})();
