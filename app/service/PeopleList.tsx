"use client";

import Image from "next/image";
import { UserRound } from "lucide-react";
import { useState } from "react";
import type { Employee } from "@/lib/cms-data";
import styles from "../about/StudioPages.module.css";

function Portrait({ person }: { person: Employee }) {
  return (
    <div className={styles.portrait} aria-hidden="true">
      {person.imageUrl ? (
        <Image src={person.imageUrl} alt="" fill sizes="(min-width: 1025px) 400px, 210px" />
      ) : (
        <UserRound strokeWidth={0.7} />
      )}
    </div>
  );
}

export default function PeopleList({ employees }: { employees: Employee[] }) {
  const [hovered, setHovered] = useState<Employee | null>(null);
  const [focused, setFocused] = useState<Employee | null>(null);
  const [expanded, setExpanded] = useState<Employee | null>(null);
  const preview = hovered ?? focused ?? expanded;

  return (
    <div className={styles.directory}>
      <div>
        {employees.map(person => {
          const role = person.role.replace(/^\d+\.\s*/, "");
          const named = Boolean(person.name && person.name !== "Name of the person");
          return (
            <details
              key={person.id}
              className={styles.person}
              onPointerEnter={event => {
                if (event.pointerType === "mouse") setHovered(person);
              }}
              onPointerLeave={() => setHovered(null)}
              onToggle={event => {
                const open = event.currentTarget.open;
                setExpanded(previous => open ? person : previous === person ? null : previous);
              }}
            >
              <summary
                onFocus={event => {
                  if (event.currentTarget.matches(":focus-visible")) setFocused(person);
                }}
                onBlur={() => setFocused(null)}
              >
                <span className={styles.personName}>
                  <span className={styles.plus} aria-hidden="true">+</span>
                  {named ? person.name : role.toLowerCase()}
                </span>
                {named && <span className={styles.role}>{role}</span>}
              </summary>
              <div className={styles.profile}>
                <Portrait person={person} />
                <p>{person.bio || role}</p>
              </div>
            </details>
          );
        })}
      </div>
      <div className={styles.preview}>
        {preview && <Portrait key={preview.id} person={preview} />}
      </div>
    </div>
  );
}
