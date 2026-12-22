"use client";

import { useState, type FormEvent } from "react";
import { useStudio } from "@/components/studio-context";
import { studioNames, type Studio } from "@/lib/studio";
import { studioContact } from "@/lib/studio-contact";
import styles from "./Contact.module.css";

const inquiryTypes = ["New project", "Collaboration", "Careers and portfolios", "General"];

export default function ContactForm() {
  const studio = useStudio();
  const [draft, setDraft] = useState("");

  function openDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    const inquiry = value("inquiry");
    const chosen = value("studio") as Studio;
    const recipient = inquiry === "Careers and portfolios" ? studioContact.careers : studioContact.inquiries[chosen];
    const details = [
      `Name: ${value("firstName")} ${value("lastName")}`,
      `Email: ${value("email")}`,
    ];
    if (value("country")) details.push(`Country: ${value("country")}`);
    if (value("phone")) details.push(`Phone: ${value("phone")}`);
    const body = [...details, "", value("message")].join("\r\n");
    const mailto = `mailto:${recipient}?subject=${encodeURIComponent(`${inquiry} | ${studioNames[chosen]}`)}&body=${encodeURIComponent(body)}`;
    setDraft(mailto);
    window.location.href = mailto;
  }

  return (
    <section className={styles.formPanel} aria-labelledby="contact-form-title">
      <h2 id="contact-form-title">Tell us what you need</h2>
      <form className={styles.form} onSubmit={openDraft} onChange={() => setDraft("")}>
        <fieldset className={styles.inquiry}>
          <legend>Who is this for?</legend>
          <div className={styles.choices}>
            {(["end", "muttom"] as const).map(name => (
              <label key={name}>
                <input name="studio" type="radio" value={name} defaultChecked={name === studio} />
                <span>{studioNames[name]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={styles.fields}>
          <label>First name<input name="firstName" autoComplete="given-name" maxLength={80} required /></label>
          <label>Last name<input name="lastName" autoComplete="family-name" maxLength={80} required /></label>
          <label>Country <span>(optional)</span><input name="country" autoComplete="country-name" maxLength={100} /></label>
          <label>Phone <span>(optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
          <label className={styles.fullWidth}>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        </div>
        <fieldset className={styles.inquiry}>
          <legend>Type of inquiry</legend>
          <div className={styles.choices}>
            {inquiryTypes.map((type, index) => (
              <label key={type}>
                <input name="inquiry" type="radio" value={type} defaultChecked={index === 0} />
                <span>{type}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>Message<textarea name="message" rows={5} maxLength={2000} required /></label>
        <p className={styles.formNote}>Opens a draft in your email app. You can attach files there before sending.</p>
        <div>
          <button type="submit" className={styles.submit}>Open email draft</button>
          <p className={`${styles.formNote} ${styles.draftStatus}`} role="status">
            {draft && <><a href={draft}>Open the draft again</a> if your email app didn’t open.</>}
          </p>
        </div>
      </form>
    </section>
  );
}
