"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import styles from "./Navigation.module.css";

const sections = [
  ["Projects", "/"], ["News", "/news"], ["About", "/about"], ["Sustainability", "/sustainability"],
  ["People", "/people"], ["Careers", "/careers"], ["Contact", "#footer"],
] as const;
const disciplines: Record<string, string[]> = {
  Architecture: ["Culture", "Education", "Work", "Hospitality", "Residential", "Infrastructure", "Space", "Sports", "Health"],
  Interiors: [], Landscape: [], Planning: [],
  Products: ["Lighting", "Furniture", "Consumer Products", "Mobility", "Installations"],
};
const hints = ["Projects", "Kochi", "Residential", "Culture", "Architecture"];

function Navigation({ archive = false }: { archive?: boolean }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [panel, setPanel] = useState<"menu" | "filters" | null>(null);
  const [expanded, setExpanded] = useState("");
  const [searching, setSearching] = useState(false);
  const [hint, setHint] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const showFilters = archive && pathname === "/";
  const current = search.get("discipline") || "";
  const type = search.get("type") || "";
  const query = search.get("q") || "";

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPanel(null); setExpanded(""); setSearching(false); input.current?.blur();
      }
    }
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, []);
  useEffect(() => {
    if (!showFilters || searching || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setHint(value => (value + 1) % hints.length), 2500);
    return () => window.clearInterval(timer);
  }, [showFilters, searching]);

  function update(discipline: string, subtype: string, term: string, replace = false) {
    const params = new URLSearchParams();
    if (discipline) params.set("discipline", discipline.toLowerCase());
    if (subtype) params.set("type", subtype);
    if (term) params.set("q", term);
    const url = params.size ? "/?" + params : "/";
    if (pathname !== "/") router.push(url);
    else if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function choose(discipline: string, subtype = "") {
    update(discipline.toLowerCase() === current && !subtype && !type ? "" : discipline, subtype, "");
    setPanel(null); setExpanded("");
  }
  return <header className={styles.header}>
    {panel && <button className={styles.backdrop} aria-label="Close menu" onClick={() => setPanel(null)} />}
    <button className={styles.toggle} aria-label="END Design Labs main menu" aria-expanded={panel === "menu"} aria-controls="studio-menu"
      onClick={() => setPanel(panel === "menu" ? null : "menu")}>END Design Labs</button>
    <nav id="studio-menu" className={styles.menu} data-open={panel === "menu"} inert={panel !== "menu"} aria-label="Main navigation">
      {sections.map(([label, href]) => <Link key={label} href={href === "#footer" && pathname.startsWith("/projects/") ? "/contact" : href}
        onClick={() => setPanel(null)}>{label}</Link>)}
    </nav>
    {showFilters && <>
      <button aria-label="Project filters" aria-expanded={panel === "filters"} className={styles.mobileToggle} onClick={() => setPanel(panel === "filters" ? null : "filters")}>
        {panel === "filters" ? "−" : <span className={styles.funnel} />}
      </button>
      <div className={styles.filters} data-open={panel === "filters"} onMouseLeave={() => { if (!panel) setExpanded(""); }}>
        <div className={styles.disciplines}>
          {Object.entries(disciplines).map(([name, types]) => <div key={name} className={styles.group}>
            <button className={styles.discipline} data-current={current === name.toLowerCase()} onFocus={() => { if (!panel) setExpanded(name); }}
              onMouseEnter={() => { if (!panel) setExpanded(name); }}
              onClick={() => panel === "filters" && types.length ? setExpanded(expanded === name ? "" : name) : choose(name)}>
              <span className={styles.sign} aria-hidden="true">{expanded === name ? "−" : "+"}</span>{name}
            </button>
            {expanded === name && types.length > 0 && <div className={styles.subtypes}>
              <button className={styles.all} onClick={() => choose(name)}>View all</button>
              {types.map(t => <button key={t} aria-pressed={type === t} onClick={() => choose(name,t)}>{t}</button>)}
            </div>}
          </div>)}
        </div>
        <label className={styles.search}>
          <span aria-hidden="true" className={styles.lens}/>
          <input ref={input} type="search" value={query} aria-label="Search projects" placeholder={searching ? "Search" : hints[hint]}
            onFocus={() => {setSearching(true); setExpanded("");}} onBlur={() => setSearching(false)}
            onChange={event => update(current,type,event.target.value,true)}
            onKeyDown={event => { if (event.key === "Enter") {setPanel(null); input.current?.blur();} }} />
        </label>
      </div>
    </>}
  </header>;
}
export default function Navbar({ archive = false }: { archive?: boolean; active?: string }) {
  return <Suspense><Navigation archive={archive} /></Suspense>;
}
