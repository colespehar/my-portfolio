import React, { useState } from "react";
import { Container, Row, Col, Form, Button, Alert } from "react-bootstrap";
import { buildMailto, CONTACT_EMAIL as EMAIL } from "../utils/mailto.js";

// Formspree form IDs are public by design (they ship in the page HTML), but
// keeping this in an env var means staging and prod can point at different
// inboxes. See .env.example.
const FORM_ID = import.meta.env.VITE_FORMSPREE_ID;
const ENDPOINT = FORM_ID ? `https://formspree.io/f/${FORM_ID}` : null;

const SEND_TIMEOUT_MS = 15000;
const FIELD_LABELS = { name: "Name", email: "Email", message: "Message" };

export default function Contact() {
  const [status, setStatus] = useState("idle"); // idle | sending | sent | handoff | error
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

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
          "That message is a bit long to hand off to an email client. Please shorten it, or email me directly."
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
        setErrorMsg("The server took too long to answer. Please try again.");
        setStatus("error");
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
      ? { isInvalid: true, "aria-invalid": true, "aria-describedby": `contact-${field}-error` }
      : {};
  const fieldError = (field) =>
    fieldErrors[field] && (
      <Form.Control.Feedback type="invalid" id={`contact-${field}-error`}>
        {fieldErrors[field]}
      </Form.Control.Feedback>
    );

  return (
    <section id="contact" className="py-4 bg-body-tertiary">
      <Container>
        <Row className="align-items-center g-4">
          <Col lg={6} data-aos="fade-right">
            <h2 className="fw-bold mt-3 mb-3">Let's Connect!</h2>
            <p className="mb-0">Open to opportunities, freelance work, and interesting problems. Reach out and say hello!</p>
          </Col>
          <Col lg={6} data-aos="fade-left">
            <div className="contact-box p-4 rounded-4">
              <Form
                action={ENDPOINT ?? undefined}
                method={ENDPOINT ? "POST" : undefined}
                onSubmit={onSubmit}
                onChange={onChange}
                noValidate
              >
                {/* Spam trap: bots fill this, humans never see it. */}
                <input
                  type="text"
                  name="_gotcha"
                  tabIndex={-1}
                  autoComplete="off"
                  className="d-none"
                  aria-hidden="true"
                />

                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label htmlFor="contact-name" className="visually-hidden">Your Name</Form.Label>
                    <Form.Control id="contact-name" name="name" required placeholder="Your Name" autoComplete="name" readOnly={sending} {...errorProps("name")} />
                    {fieldError("name")}
                  </Col>
                  <Col md={6}>
                    <Form.Label htmlFor="contact-email" className="visually-hidden">Email</Form.Label>
                    <Form.Control id="contact-email" name="email" required type="email" placeholder="Email" autoComplete="email" readOnly={sending} {...errorProps("email")} />
                    {fieldError("email")}
                  </Col>
                  <Col xs={12}>
                    <Form.Label htmlFor="contact-message" className="visually-hidden">Message</Form.Label>
                    <Form.Control id="contact-message" name="message" as="textarea" rows={4} required placeholder="Message..." readOnly={sending} {...errorProps("message")} />
                    {fieldError("message")}
                  </Col>

                  <Col xs={12}>
                    {/* aria-live so the outcome is announced, not just shown. */}
                    <div role="status" aria-live="polite">
                      {status === "sent" && (
                        <Alert variant="success" className="mb-0 py-2">
                          Thanks — your message is on its way. I’ll get back to you soon.
                        </Alert>
                      )}
                      {status === "handoff" && (
                        <Alert variant="info" className="mb-0 py-2">
                          Your email app should have opened with the message ready to send.
                          If nothing happened,{" "}
                          <Alert.Link href={`mailto:${EMAIL}`}>email me directly</Alert.Link>.
                        </Alert>
                      )}
                      {status === "error" && (
                        <Alert variant="danger" className="mb-0 py-2">
                          Couldn’t send your message. {errorMsg}{" "}
                          <Alert.Link href={`mailto:${EMAIL}`}>Email me directly</Alert.Link> instead.
                        </Alert>
                      )}
                    </div>
                  </Col>

                  <Col xs={12} className="d-flex justify-content-end">
                    {/* aria-disabled, not disabled: disabling the focused button
                        would drop keyboard focus to the top of the page. */}
                    <Button type="submit" variant="primary" aria-disabled={sending}>
                      {sending ? "Sending…" : "Send"}
                    </Button>
                  </Col>
                </Row>
              </Form>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
}
