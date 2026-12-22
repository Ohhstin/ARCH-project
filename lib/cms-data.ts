import { requestStudio } from "./request-studio";
import type { Studio } from "./studio";
import { createSql, d1Configured, type Sql } from "./d1-sql";
import { getProjectType, type ProjectType } from "./project-types";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import bundledCmsData from "../data/cms-data.json";

// ─── Types (unchanged — no downstream breakage) ───────────────────────────────

export interface ProjectSection {
  title: string;
  text: string;
}

export interface Project {
  id: string;
  imageUrl: string;
  iconUrl: string;
  title: string;
  description: string;
  location: string;
  featured: boolean;
  projectType?: ProjectType;
  sourceSlug?: string;
  disciplines?: string[];
  disciplineOrder?: Partial<Record<string, number>>;
  imageWidth?: number;
  imageHeight?: number;
  client?: string;
  status?: string;
  typology?: string;
  year?: string;
  images?: string[];
  /** Titled texts shown after the description. Undefined until first edited. */
  sections?: ProjectSection[];
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
}

export interface CmsData {
  heroImage: string;
  projects: Project[];
  employees: Employee[];
}

// ─── Local JSON fallback helpers ─────────────────────────────────────────────

function dataFile(studio: Studio) {
  return path.join(process.cwd(), "data", studio === "end" ? "cms-data.json" : "muttom-cms-data.json");
}

function getLocalData(studio: Studio): CmsData {
  const DATA_FILE = dataFile(studio);
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw) as CmsData;
    }
  } catch (err) {
    console.error("Failed to read local cms-data.json:", err);
  }
  return { heroImage: "", projects: [], employees: [] };
}

function saveLocalData(studio: Studio, data: CmsData): void {
  const DATA_FILE = dataFile(studio);
  // Write to a temp file, then rename, so a crash never leaves half a file.
  // Errors propagate so the CMS can tell the editor the save failed.
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf-8");
  fs.renameSync(tmp, DATA_FILE);
}

// ─── Cloudflare D1 ───────────────────────────────────────────────────────────

function hasDb(): boolean {
  return d1Configured();
}

function getDb() {
  return createSql();
}

// One schema for both studios' tables, so rows copy across column for column.
function projectsTable(name: string) {
  return `CREATE TABLE IF NOT EXISTS ${name} (
    id               TEXT PRIMARY KEY,
    image_url        TEXT NOT NULL DEFAULT '',
    icon_url         TEXT NOT NULL DEFAULT '',
    title            TEXT NOT NULL DEFAULT 'Untitled',
    description      TEXT NOT NULL DEFAULT '',
    location         TEXT NOT NULL DEFAULT '',
    featured         INTEGER NOT NULL DEFAULT 0,
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    project_type     TEXT,
    source_slug      TEXT,
    client           TEXT,
    status           TEXT,
    typology         TEXT,
    year             TEXT,
    disciplines      TEXT,
    discipline_order TEXT,
    images           TEXT,
    image_width      INTEGER,
    image_height     INTEGER,
    sort_order       INTEGER,
    sections         TEXT
  )`;
}

function employeesTable(name: string) {
  return `CREATE TABLE IF NOT EXISTS ${name} (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL DEFAULT '',
    role       TEXT NOT NULL DEFAULT '',
    bio        TEXT NOT NULL DEFAULT '',
    image_url  TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    sort_order INTEGER
  )`;
}

function settingsTable(name: string) {
  return `CREATE TABLE IF NOT EXISTS ${name} (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
  )`;
}

// ─── Lazy table initialisation (idempotent — safe to call many times) ─────────

/** Add columns introduced after a projects table was first created. */
async function addMissingColumns(sql: Sql, table: string) {
  const columns = await sql`SELECT name FROM pragma_table_info(${table})`;
  if (columns.some(column => column.name === "sections")) return;
  try {
    await sql`ALTER TABLE ${sql.unsafe(table)} ADD COLUMN sections TEXT`;
  } catch (err) {
    // Another server instance may have added it in the meantime.
    if (!/duplicate column/i.test(String(err))) throw err;
  }
}

let _initDone = false;

async function ensureEndInit(): Promise<void> {
  if (!hasDb() || _initDone) return;
  const sql = getDb();
  await sql.transaction([
    sql`${sql.unsafe(settingsTable("cms_settings"))}`,
    sql`${sql.unsafe(projectsTable("projects"))}`,
    sql`${sql.unsafe(employeesTable("employees"))}`,
  ]);
  await addMissingColumns(sql, "projects");
  await publishConceptStudies(sql);
  _initDone = true;
}

const conceptStudyIds = [
  "monsoon-court", "backwater-reading-room", "laterite-workshop", "canal-market",
  "mango-grove-house", "estuary-learning-centre", "loom-street-studios",
  "rain-tree-square", "hill-terrace-homes", "station-court",
];

const CONCEPT_STUDIES_KEY = "migration:concept-studies-2026-12";

async function publishConceptStudies(sql: Sql) {
  const applied = await sql`SELECT 1 FROM cms_settings WHERE key = ${CONCEPT_STUDIES_KEY}`;
  if (applied.length) return;
  const studies = conceptStudyIds.map(id => {
    const project = bundledCmsData.projects.find(entry => entry.id === id);
    if (!project) throw new Error(`Missing bundled concept study: ${id}`);
    return project;
  });

  // Record the release and insert its projects in one batch. Future CMS
  // edits and deletions remain in effect after the release has been applied.
  await sql.transaction([
    sql`INSERT INTO cms_settings (key, value) VALUES (${CONCEPT_STUDIES_KEY}, 'applied')
        ON CONFLICT (key) DO NOTHING`,
    ...studies.map(study => sql`
      INSERT INTO projects (
        id, image_url, icon_url, title, description, location, featured,
        project_type, disciplines, status, typology
      )
      SELECT ${study.id}, ${study.imageUrl}, ${study.iconUrl}, ${study.title},
        ${study.description}, ${study.location}, ${study.featured}, ${study.projectType ?? null},
        ${json(study.disciplines)}, ${study.status ?? null}, ${study.typology ?? null}
      WHERE NOT EXISTS (SELECT 1 FROM projects WHERE source_slug = ${study.id})
      ON CONFLICT (id) DO NOTHING
    `),
  ]);
}

let muttomInitialized = false;

async function studioDatabase(studio: Studio) {
  await ensureEndInit();
  const sql = getDb();
  if (studio === "muttom" && !muttomInitialized) {
    // The first time studio Muttam is used, it starts as a copy of END's content.
    // D1 runs a batch as one transaction, so the copy happens once.
    const notInitialized = sql.unsafe(
      "WHERE NOT EXISTS (SELECT 1 FROM muttom_settings WHERE key = 'studio-initialized')",
    );
    await sql.transaction([
      sql`${sql.unsafe(projectsTable("muttom_projects"))}`,
      sql`${sql.unsafe(employeesTable("muttom_employees"))}`,
      sql`${sql.unsafe(settingsTable("muttom_settings"))}`,
    ]);
    // SELECT * below needs both projects tables to have the same columns.
    await addMissingColumns(sql, "muttom_projects");
    await sql.transaction([
      sql`INSERT OR IGNORE INTO muttom_projects SELECT * FROM projects ${notInitialized}`,
      sql`INSERT OR IGNORE INTO muttom_employees SELECT * FROM employees ${notInitialized}`,
      sql`INSERT OR IGNORE INTO muttom_settings SELECT * FROM cms_settings ${notInitialized}`,
      sql`INSERT OR IGNORE INTO muttom_settings (key, value) VALUES ('studio-initialized', '1')`,
    ]);
    muttomInitialized = true;
  }
  return {
    sql,
    projects: sql.unsafe(studio === "end" ? "projects" : "muttom_projects"),
    employees: sql.unsafe(studio === "end" ? "employees" : "muttom_employees"),
    settings: sql.unsafe(studio === "end" ? "cms_settings" : "muttom_settings"),
  };
}

// ─── Input clean-up (shared by the JSON file and the database) ───────────────

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function textList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.map(text).filter(Boolean))];
}

/** Undefined means never edited, so an emptied list must stay an empty list. */
function sectionList(v: unknown): ProjectSection[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return v
    .map((raw) => ({ title: text(raw?.title), text: text(raw?.text) }))
    .filter((section) => section.title || section.text);
}

function positiveInt(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Drop keys whose value is undefined, "" or [] so stored records stay tidy. */
function compact<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)),
  ) as Partial<T>;
}

/** Coerce untrusted input into a clean, de-duplicated project list. */
export function normalizeProjects(input: unknown): Project[] {
  const list = Array.isArray(input) ? input : [];
  const ids = new Set<string>();
  const slugs = new Set<string>();

  return list
    .filter((raw): raw is Record<string, unknown> => Boolean(raw) && typeof raw === "object")
    .map((raw) => {
      let id = text(raw.id);
      if (!id || ids.has(id)) id = randomUUID();
      ids.add(id);

      let slug = slugify(text(raw.sourceSlug));
      if (slug) {
        const base = slug;
        for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
        slugs.add(slug);
      }

      const order: Record<string, number> = {};
      if (raw.disciplineOrder && typeof raw.disciplineOrder === "object") {
        for (const [k, v] of Object.entries(raw.disciplineOrder as Record<string, unknown>)) {
          if (typeof v === "number" && Number.isFinite(v)) order[k.toLowerCase()] = v;
        }
      }

      const imageUrl = text(raw.imageUrl);
      const project: Project = {
        id,
        imageUrl,
        iconUrl: text(raw.iconUrl),
        title: text(raw.title) || "Untitled",
        description: text(raw.description),
        location: text(raw.location),
        featured: raw.featured === true,
        ...compact({
          projectType: getProjectType(raw.projectType),
          sourceSlug: slug || undefined,
          disciplines: textList(raw.disciplines).map((d) => d.toLowerCase()),
          disciplineOrder: Object.keys(order).length ? order : undefined,
          imageWidth: imageUrl ? positiveInt(raw.imageWidth) : undefined,
          imageHeight: imageUrl ? positiveInt(raw.imageHeight) : undefined,
          client: text(raw.client),
          status: text(raw.status),
          typology: text(raw.typology),
          year: text(raw.year),
          images: textList(raw.images),
        }),
      };
      const sections = sectionList(raw.sections);
      if (sections) project.sections = sections;
      return project;
    });
}

/** Coerce untrusted input into a clean team list. */
export function normalizeEmployees(input: unknown): Employee[] {
  const list = Array.isArray(input) ? input : [];
  const ids = new Set<string>();
  return list
    .filter((raw): raw is Record<string, unknown> => Boolean(raw) && typeof raw === "object")
    .map((raw) => {
      let id = text(raw.id);
      if (!id || ids.has(id)) id = randomUUID();
      ids.add(id);
      return {
        id,
        name: text(raw.name),
        role: text(raw.role),
        bio: text(raw.bio),
        imageUrl: text(raw.imageUrl),
      };
    });
}

// ─── Hero image ───────────────────────────────────────────────────────────────

export async function getHeroImage(): Promise<string> {
  const studio = await requestStudio();
  if (!hasDb()) {
    return getLocalData(studio).heroImage ?? "";
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  const rows = await sql`SELECT value FROM ${db.settings} WHERE key = 'heroImage'`;
  return (rows[0]?.value as string) ?? "";
}

export async function setHeroImage(url: string): Promise<void> {
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    data.heroImage = url;
    saveLocalData(studio, data);
    return;
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  await sql`
    INSERT INTO ${db.settings} (key, value) VALUES ('heroImage', ${url})
    ON CONFLICT (key) DO UPDATE SET value = excluded.value
  `;
}

// ─── Projects ─────────────────────────────────────────────────────────────────

function parseJson(v: unknown) {
  if (typeof v !== "string" || !v) return undefined;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToProject(row: any): Project {
  const sections = sectionList(parseJson(row.sections));
  return {
    id: row.id,
    imageUrl: row.image_url,
    iconUrl: row.icon_url,
    title: row.title,
    description: row.description,
    location: row.location,
    featured: Boolean(row.featured),
    ...compact({
      projectType: row.project_type,
      sourceSlug: row.source_slug,
      client: row.client,
      status: row.status,
      typology: row.typology,
      year: row.year,
      disciplines: parseJson(row.disciplines),
      disciplineOrder: parseJson(row.discipline_order),
      images: parseJson(row.images),
      imageWidth: row.image_width,
      imageHeight: row.image_height,
    }),
    ...(sections && { sections }),
  };
}

const json = (v: unknown) => (v === undefined ? null : JSON.stringify(v));

type StudioDatabase = Awaited<ReturnType<typeof studioDatabase>>;

function projectUpsert(db: StudioDatabase, p: Project, sortOrder: number | null) {
  return db.sql`
    INSERT INTO ${db.projects} (
      id, image_url, icon_url, title, description, location, featured, project_type,
      source_slug, client, status, typology, year, disciplines, discipline_order, images,
      image_width, image_height, sort_order, sections
    )
    VALUES (
      ${p.id}, ${p.imageUrl}, ${p.iconUrl}, ${p.title}, ${p.description}, ${p.location}, ${p.featured}, ${p.projectType ?? null},
      ${p.sourceSlug ?? null}, ${p.client ?? null}, ${p.status ?? null}, ${p.typology ?? null}, ${p.year ?? null},
      ${json(p.disciplines)}, ${json(p.disciplineOrder)}, ${json(p.images)},
      ${p.imageWidth ?? null}, ${p.imageHeight ?? null}, ${sortOrder}, ${json(p.sections)}
    )
    ON CONFLICT (id) DO UPDATE SET
      image_url        = excluded.image_url,
      icon_url         = excluded.icon_url,
      title            = excluded.title,
      description      = excluded.description,
      location         = excluded.location,
      featured         = excluded.featured,
      project_type     = excluded.project_type,
      source_slug      = excluded.source_slug,
      client           = excluded.client,
      status           = excluded.status,
      typology         = excluded.typology,
      year             = excluded.year,
      disciplines      = excluded.disciplines,
      discipline_order = excluded.discipline_order,
      images           = excluded.images,
      image_width      = excluded.image_width,
      image_height     = excluded.image_height,
      sort_order       = COALESCE(excluded.sort_order, ${db.projects}.sort_order),
      sections         = excluded.sections
    RETURNING *
  `;
}

export async function getProjects(): Promise<Project[]> {
  const studio = await requestStudio();
  if (!hasDb()) {
    return getLocalData(studio).projects ?? [];
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  const rows = await sql`SELECT * FROM ${db.projects} ORDER BY sort_order ASC NULLS LAST, created_at ASC`;
  return rows.map(rowToProject);
}

export async function getProject(id: string): Promise<Project | null> {
  const studio = await requestStudio();
  if (!hasDb()) {
    const projects = getLocalData(studio).projects ?? [];
    return projects.find((p) => p.id === id) ?? null;
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  const rows = await sql`SELECT * FROM ${db.projects} WHERE id = ${id}`;
  return rows[0] ? rowToProject(rows[0]) : null;
}

export async function upsertProject(p: Project): Promise<Project> {
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    const idx = data.projects.findIndex((item) => item.id === p.id);
    if (idx >= 0) {
      data.projects[idx] = p;
    } else {
      data.projects.push(p);
    }
    saveLocalData(studio, data);
    return p;
  }
  const db = await studioDatabase(studio);
  const rows = await projectUpsert(db, p, null);
  return rowToProject(rows[0]);
}

export async function deleteProject(id: string): Promise<void> {
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    data.projects = data.projects.filter((p) => p.id !== id);
    saveLocalData(studio, data);
    return;
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  await sql`DELETE FROM ${db.projects} WHERE id = ${id}`;
}

/**
 * Replace the whole project list in one transaction: list order becomes
 * site order, and projects missing from the list are deleted.
 */
export async function saveProjects(input: unknown): Promise<Project[]> {
  const projects = normalizeProjects(input);
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    data.projects = projects;
    saveLocalData(studio, data);
    return projects;
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  const ids = projects.map((p) => p.id);
  await sql.transaction([
    sql`DELETE FROM ${db.projects} WHERE id NOT IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`,
    ...projects.map((p, i) => projectUpsert(db, p, i)),
  ]);
  return getProjects();
}

// ─── Employees ────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToEmployee(row: any): Employee {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    bio: row.bio,
    imageUrl: row.image_url,
  };
}

function employeeUpsert(db: StudioDatabase, e: Employee, sortOrder: number | null) {
  return db.sql`
    INSERT INTO ${db.employees} (id, name, role, bio, image_url, sort_order)
    VALUES (${e.id}, ${e.name}, ${e.role}, ${e.bio}, ${e.imageUrl}, ${sortOrder})
    ON CONFLICT (id) DO UPDATE SET
      name       = excluded.name,
      role       = excluded.role,
      bio        = excluded.bio,
      image_url  = excluded.image_url,
      sort_order = COALESCE(excluded.sort_order, ${db.employees}.sort_order)
    RETURNING *
  `;
}

export async function getEmployees(): Promise<Employee[]> {
  const studio = await requestStudio();
  if (!hasDb()) {
    return getLocalData(studio).employees ?? [];
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  const rows = await sql`SELECT * FROM ${db.employees} ORDER BY sort_order ASC NULLS LAST, created_at ASC`;
  return rows.map(rowToEmployee);
}

export async function upsertEmployee(e: Employee): Promise<Employee> {
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    const idx = data.employees.findIndex((item) => item.id === e.id);
    if (idx >= 0) {
      data.employees[idx] = e;
    } else {
      data.employees.push(e);
    }
    saveLocalData(studio, data);
    return e;
  }
  const db = await studioDatabase(studio);
  const rows = await employeeUpsert(db, e, null);
  return rowToEmployee(rows[0]);
}

export async function deleteEmployee(id: string): Promise<void> {
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    data.employees = data.employees.filter((e) => e.id !== id);
    saveLocalData(studio, data);
    return;
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  await sql`DELETE FROM ${db.employees} WHERE id = ${id}`;
}

/** Replace the whole team list in one transaction; list order becomes site order. */
export async function saveEmployees(input: unknown): Promise<Employee[]> {
  const employees = normalizeEmployees(input);
  const studio = await requestStudio();
  if (!hasDb()) {
    const data = getLocalData(studio);
    data.employees = employees;
    saveLocalData(studio, data);
    return employees;
  }
  const db = await studioDatabase(studio);
  const { sql } = db;
  const ids = employees.map((e) => e.id);
  await sql.transaction([
    sql`DELETE FROM ${db.employees} WHERE id NOT IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`,
    ...employees.map((e, i) => employeeUpsert(db, e, i)),
  ]);
  return getEmployees();
}

// ─── Convenience aggregate (used by app/page.tsx) ────────────────────────────

export async function getCmsData(): Promise<CmsData> {
  const [heroImage, projects, employees] = await Promise.all([
    getHeroImage(),
    getProjects(),
    getEmployees(),
  ]);
  return { heroImage, projects, employees };
}
