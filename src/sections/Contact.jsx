import React, { useEffect, useRef, useState } from "react";
import ContactPlotter from "../components/ContactPlotter.jsx";
import "./Contact.css";
import { buildMailto, CONTACT_EMAIL as EMAIL } from "../utils/mailto.js";

// Formspree form IDs are public by design (they ship in the page HTML), but
// keeping this in an env var means staging and prod can point at different
// inboxes. See .env.example.
const FORM_ID = import.meta.env.VITE_FORMSPREE_ID;
const ENDPOINT = FORM_ID ? `https://formspree.io/f/${FORM_ID}` : null;

const SEND_TIMEOUT_MS = 15000;
const FIELD_LABELS = { name: "Name", email: "Email", message: "Message" };

// Give each word its own reveal without changing the form's text or accessibility tree.
const plotWords = (text) => text.split(" ").map((word, index) => (
  <React.Fragment key={index}>{index > 0 && " "}<span data-plot-word>{word}</span></React.Fragment>
));

export default function Contact() {
  const [status, setStatus] = useState("idle"); // idle | sending | sent | handoff | timeout | error
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const formRef = useRef(null);
  const card = useRef(null);
  const dock = useRef(null);

  // onSubmit checks the fields itself. Without JavaScript the browser must, so
  // `noValidate` cannot be in the prerendered HTML.
  useEffect(() => {
    formRef.current.noValidate = true;
  }, []);

  // Typing again clears the outcome of the last attempt.
  const onChange = (e) => {
    e.target.setCustomValidity("");
    if (status !== "sending") setStatus("idle");
    setFieldErrors((errs) => (errs[e.target.name] ? { ...errs, [e.target.name]: undefined } : errs));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;

    // `required` accepts a field holding only spaces.
    for (const field of form.querySelectorAll("[required]")) {
      field.setCustomValidity(field.value.trim() ? "" : "Please fill in this field.");
    }

    // Let the browser surface its own validation UI first.
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const values = Object.fromEntries(new FormData(form).entries());

    // No Formspree endpoint configured: hand off to the user's mail client.
    // Navigating to a mailto: URL works fine — it is mailto *form submission*
    // (method="post" action="mailto:") that browsers silently drop.
    if (!ENDPOINT) {
      const { href, tooLong } = buildMailto(values);
      if (tooLong) {
        setErrorMsg(
          "It’s too long to pass to your email app. Please shorten it."
        );
        setStatus("error");
        return;
      }
      window.location.href = href;
      setStatus("handoff");
      return;
    }

    setStatus("sending");
    setErrorMsg("");
    setFieldErrors({});

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
        // Missing in older browsers, which then just wait as before.
        signal: AbortSignal.timeout?.(SEND_TIMEOUT_MS),
      });

      if (res.ok) {
        setStatus("sent");
        form.reset();
        return;
      }

      // Formspree returns a JSON body describing what it rejected.
      const data = await res.json().catch(() => null);
      const errors = data?.errors ?? [];
      // "should be an email" only makes sense next to the field's name.
      const describe = ({ field, message }) =>
        FIELD_LABELS[field] ? `${FIELD_LABELS[field]} ${message}` : message;
      const byField = {};
      for (const err of errors) {
        if (FIELD_LABELS[err.field]) byField[err.field] = `${describe(err)}.`;
      }
      setFieldErrors(byField);
      const detail = errors.map(describe).join(", ");
      setErrorMsg(detail ? `${detail}.` : `Server responded ${res.status}.`);
      setStatus("error");
      form.elements[Object.keys(byField)[0]]?.focus();
    } catch (err) {
      if (err?.name === "TimeoutError") {
        setStatus("timeout");
        return;
      }
      // Network failure — the user's text is still in the form, so they can retry.
      setErrorMsg("Network error. Please check your connection and try again.");
      setStatus("error");
    }
  };

  const sending = status === "sending";

  const errorProps = (field) =>
    fieldErrors[field]
      ? { "aria-invalid": true, "aria-describedby": `contact-${field}-error` }
      : {};
  const fieldError = (field) =>
    fieldErrors[field] && (
      <span className="field-error" id={`contact-${field}-error`}>
        {fieldErrors[field]}
      </span>
    );

  return (
    <section id="contact">
      <div className="wrap">
        <div className="card contact contact-plotter" ref={card}>
          <div className="contact-plotter-frame" aria-hidden="true">
            <i /><i /><i /><i />
            <span ref={dock} className="contact-marker-dock" />
          </div>
          <div className="contact-intro">
            <div className="contact-copy">
              <h2>{plotWords("Get in Touch")}</h2>
              <p>{plotWords("Send me a message here, or find me wherever you prefer.")}</p>
              <div className="contact-links">
                <a className="link" href="https://www.linkedin.com/in/colespehar/" target="_blank" rel="noreferrer">LinkedIn</a>
                <a className="link" href="https://github.com/colespehar" target="_blank" rel="noreferrer">GitHub</a>
                <a className="link" href={`mailto:${EMAIL}`}>Email</a>
              </div>
              <ContactPlotter card={card} dock={dock} form={formRef} />
            </div>
          </div>
          <form
            ref={formRef}
            action={ENDPOINT ?? undefined}
            method={ENDPOINT ? "POST" : undefined}
            onSubmit={onSubmit}
            onChange={onChange}
          >
            {/* Spam trap: bots fill this, humans never see it. */}
            <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />

            <div className="field">
              <label htmlFor="contact-name">Name</label>
              <input id="contact-name" name="name" required autoComplete="name" readOnly={sending} {...errorProps("name")} />
              {fieldError("name")}
            </div>
            <div className="field">
              <label htmlFor="contact-email">Email</label>
              <input id="contact-email" name="email" type="email" required autoComplete="email" readOnly={sending} {...errorProps("email")} />
              {fieldError("email")}
            </div>
            <div className="field">
              <label htmlFor="contact-message">Message</label>
              <textarea id="contact-message" name="message" rows={4} required readOnly={sending} {...errorProps("message")} />
              {fieldError("message")}
            </div>

            {/* aria-disabled, not disabled: disabling the focused button
                would drop keyboard focus to the top of the page. */}
            <button type="submit" className="button" aria-disabled={sending}>
              {sending ? "Sending…" : plotWords("Send Message")}
            </button>

            {/* aria-live so the outcome is announced, not just shown. */}
            <div role="status" aria-live="polite">
              {status === "sent" && (
                <p className="notice notice-sent">
                  Thanks, your message is on its way. I’ll get back to you soon.
                </p>
              )}
              {status === "handoff" && (
                <p className="notice">
                  Your email app should have opened with the message ready to send.
                  If nothing happened, <a href={`mailto:${EMAIL}`}>email me directly</a>.
                </p>
              )}
              {/* It may have arrived, so don't say it failed. */}
              {status === "timeout" && (
                <p className="notice notice-error">
                  The server took too long to answer, so your message may or may not have arrived.
                  To be sure, <a href={`mailto:${EMAIL}`}>email me directly</a>.
                </p>
              )}
              {status === "error" && (
                <p className="notice notice-error">
                  Couldn’t send your message. {errorMsg}{" "}
                  <a href={`mailto:${EMAIL}`}>Email me directly</a> instead.
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
