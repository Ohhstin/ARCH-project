"use client";

import { useStudio } from "@/components/studio-context";
import { studioPath, studioNames, studioWords, type Studio } from "@/lib/studio";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePageTransition } from "./PageTransition";
import styles from "./Navigation.module.css";

const furniturePath = "/furniture";
const sections = [
  ["Projects", "/"], ["Furniture", furniturePath], ["About", "/about"], ["People", "/people"], ["Contact", "/contact"],
] as const;
const studios: Studio[] = ["end", "muttom"];
// Label and the value stored with each project.
const disciplines = [["Architecture", "architecture"], ["Interior", "interiors"], ["Landscape", "landscape"]];
// studio Muttam's archive is filtered by category (a project's Typology) instead.
const muttamCategories = ["Private Residential", "Residential Communities", "Commercial and Institutional", "Recreational and Public"];
const hints = ["Projects", "Kochi", "Residential", "Culture", "Architecture"];

function navigationMotion(from: number, to: number) {
  if (from === to) return undefined;
  if (to === 0) return "studio-projects-in";
  if (from === 0) return "studio-projects-out";
  return to > from ? "studio-up" : "studio-down";
}

function Navigation({ archive = false, active }: { archive?: boolean; active?: string }) {
  const studio = useStudio();
  const pathname = usePathname().replace(/^\/(end|muttam)(?=\/|$)/, "") || "/";
  const search = useSearchParams();
  const navigate = usePageTransition();
  const [panel, setPanel] = useState<"menu" | "filters" | null>(null);
  const [searching, setSearching] = useState(false);
  const [hint, setHint] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const showFilters = archive && pathname === "/";
  const activePage = active ?? pathname;
  const furnitureIndex = sections.findIndex(([, href]) => href === furniturePath);
  const otherStudio = studio === "end" ? "muttom" : "end";
  const activeIndex = sections.findIndex(([, href]) => href === activePage);
  const current = search.get("discipline") || "";
  const type = search.get("type") || "";
  const query = search.get("q") || "";

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setPanel(null);
      input.current?.blur();
      if (panel === "menu") menuToggle.current?.focus();
      if (panel === "filters") filterToggle.current?.focus();
    }
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [panel]);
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
    const url = studioPath(studio) + (params.size ? "?" + params : "");
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function choose(discipline: string) {
    update(discipline.toLowerCase() === current && !type ? "" : discipline, "", "");
    if (panel === "filters") filterToggle.current?.focus();
    setPanel(null);
  }
  function chooseCategory(category: string) {
    update("", category.toLowerCase() === type ? "" : category.toLowerCase(), "");
    if (panel === "filters") filterToggle.current?.focus();
    setPanel(null);
  }
  function openSection(event: { preventDefault: () => void }, href: string, index: number) {
    setPanel(null);
    const motion = navigationMotion(activeIndex, index);
    if (motion && navigate(studioPath(studio, href), motion)) event.preventDefault();
  }

  // Load the pages in full once the menu opens, so a slide starts without a pause.
  const prefetch = panel === "menu" ? true : null;

  function sectionLink(label: string, href: string, index: number) {
    return <Link key={label} href={studioPath(studio, href)} prefetch={prefetch} aria-current={href === activePage ? "page" : undefined}
      onNavigate={event => openSection(event, href, index)}>{label}</Link>;
  }

  function switchStudio(event: { preventDefault: () => void }) {
    setPanel(null);
    const motion = studio === "end" ? "studio-projects-in" : "studio-projects-out";
    if (navigate(studioPath(otherStudio), motion)) event.preventDefault();
  }

  return <header className={styles.header}>
    {panel && <button className={styles.backdrop} aria-label="Close menu" onClick={() => setPanel(null)} />}
    <button ref={menuToggle} className={styles.toggle} type="button" aria-label={studioNames[studio] + " main menu"}
      aria-expanded={panel === "menu"} aria-controls="studio-menu" onClick={() => setPanel(panel === "menu" ? null : "menu")}>
      <span className={styles.wordmark} aria-hidden="true">{studio === "end" ? <><strong>END</strong> Design Lab</> : <span className="malayalam" lang="ml">മുറ്റം</span>}</span>
      <span className={styles.menuIcon} aria-hidden="true"><span /><span /><span /></span>
    </button>
    <nav id="studio-menu" className={styles.menu} data-open={panel === "menu"} inert={panel !== "menu"} aria-label="Main navigation">
      {sections.map(([label, href], index) => href !== furniturePath && sectionLink(label, href, index))}
    </nav>
    {showFilters && <>
      <button ref={filterToggle} type="button" aria-label="Project filters" aria-expanded={panel === "filters"} aria-controls="project-filters" className={styles.mobileToggle}
        onClick={() => setPanel(panel === "filters" ? null : "filters")}>
        <span className={styles.filterIcon} aria-hidden="true"><span /><span /><span /></span>
      </button>
      <div id="project-filters" className={styles.filters} data-open={panel === "filters"}>
        <div className={styles.studios} role="group" aria-label="Choose a studio">
          {studios.map(name => <Link key={name} href={studioPath(name)} aria-label={studioNames[name]} aria-current={name === studio ? "true" : undefined}
            onNavigate={event => name === studio ? setPanel(null) : switchStudio(event)}>
            <span>{studioWords[name].text}{studioWords[name].malayalam && <span className="malayalam-tall" lang="ml">{studioWords[name].malayalam}</span>}</span>
          </Link>)}
        </div>
        {studio === "muttom" ? <div className={`${styles.disciplines} ${styles.categories}`}>
          {muttamCategories.map(name => <button key={name} type="button" className={styles.discipline}
            aria-pressed={type === name.toLowerCase()} onClick={() => chooseCategory(name)}>{name}</button>)}
          <Link className={`${styles.discipline} ${styles.barOnly}`} href={studioPath("end")} onNavigate={switchStudio}>{studioNames.end}</Link>
        </div> : <div className={styles.disciplines}>
          {disciplines.map(([name, value]) => {
            const destination = value === "landscape" ? "muttom" : value === "architecture" ? "end" : studio;
            if (destination !== studio) {
              return <Link key={name} className={styles.discipline} href={studioPath(destination)} onNavigate={switchStudio}>{name}</Link>;
            }
            return <button key={name} type="button" className={styles.discipline}
            aria-pressed={current === value} onClick={() => choose(value)}>
              {value === "interiors" ? <span className={styles.swap} data-hover="Studio Muttam"><span>{name}</span></span> : name}
            </button>;
          })}
          <Link className={styles.discipline}
            href={studioPath(studio, furniturePath)}
            onNavigate={event => openSection(event, furniturePath, furnitureIndex)}>Furniture</Link>
        </div>}
        <label className={styles.search}>
          <span aria-hidden="true" className={styles.lens}/>
          <input ref={input} type="search" value={query} aria-label="Search projects" placeholder={searching ? "Search" : hints[hint]}
            onFocus={() => setSearching(true)} onBlur={() => setSearching(false)}
            onChange={event => update(current,type,event.target.value,true)}
            onKeyDown={event => { if (event.key === "Enter") {setPanel(null); input.current?.blur();} }} />
        </label>
      </div>
    </>}
  </header>;
}
/**
 * Also sets the browser title. Page metadata can't: Next.js reuses it when a link
 * switches between /end and /muttam, which would leave the other studio's name.
 */
export default function Navbar({ title, ...props }: { archive?: boolean; active?: string; title?: string }) {
  const name = studioNames[useStudio()];
  return <>
    <title>{title ? `${title} | ${name}` : name}</title>
    <Suspense><Navigation {...props} /></Suspense>
  </>;
}
