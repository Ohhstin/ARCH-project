import { requestStudio } from "./request-studio";
import type { Studio } from "./studio";
import { createSql } from "./pg-sql";
import { getProjectType, type ProjectType } from "./project-types";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import bundledCmsData from "../data/cms-data.json";

// ─── Types (unchanged — no downstream breakage) ───────────────────────────────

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

// ─── Neon client ──────────────────────────────────────────────────────────────

function hasDb(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getDb() {
  return createSql();
}

// ─── Lazy table initialisation (idempotent — safe to call many times) ─────────

let _initDone = false;

async function ensureEndInit(): Promise<void> {
  if (!hasDb() || _initDone) return;
  const sql = getDb();

  await sql`
    CREATE TABLE IF NOT EXISTS cms_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,
      image_url   TEXT NOT NULL DEFAULT '',
      icon_url    TEXT NOT NULL DEFAULT '',
      title       TEXT NOT NULL DEFAULT 'Untitled',
      description TEXT NOT NULL DEFAULT '',
      location    TEXT NOT NULL DEFAULT '',
      featured    BOOLEAN NOT NULL DEFAULT FALSE,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS project_type TEXT`;
  // Fields the public site reads that older databases did not store.
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS source_slug TEXT`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS client TEXT`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS status TEXT`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS typology TEXT`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS year TEXT`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS disciplines JSONB`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS discipline_order JSONB`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS images JSONB`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS image_width INTEGER`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS image_height INTEGER`;
  await sql`ALTER TABLE projects ADD COLUMN IF NOT EXISTS sort_order INTEGER`;

  await sql`
    CREATE TABLE IF NOT EXISTS employees (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL DEFAULT '',
      role       TEXT NOT NULL DEFAULT '',
      bio        TEXT NOT NULL DEFAULT '',
      image_url  TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE employees ADD COLUMN IF NOT EXISTS sort_order INTEGER`;
  await publishConceptStudies(sql);

  // Supabase exposes the public schema over its REST API: with row level
  // security on and no policies, only this server (direct connection) can use these.
  for (const t of ["cms_settings", "projects", "employees"]) {
    await sql`ALTER TABLE ${sql.unsafe(t)} ENABLE ROW LEVEL SECURITY`;
  }
  _initDone = true;
}

const conceptStudyIds = [
  "monsoon-court", "backwater-reading-room", "laterite-workshop", "canal-market",
  "mango-grove-house", "estuary-learning-centre", "loom-street-studios",
  "rain-tree-square", "hill-terrace-homes", "station-court",
];

async function publishConceptStudies(sql: ReturnType<typeof getDb>) {
  const studies = conceptStudyIds.map(id => {
    const project = bundledCmsData.projects.find(entry => entry.id === id);
    if (!project) throw new Error(`Missing bundled concept study: ${id}`);
    return project;
  });

  // Claim this release and insert its projects in one statement. Future CMS
  // edits and deletions remain in effect after the release has been applied.
  await sql`
    WITH release AS (
      INSERT INTO cms_settings (key, value)
      VALUES ('migration:concept-studies-2026-12', 'applied')
      ON CONFLICT (key) DO NOTHING
      RETURNING key
    )
    INSERT INTO projects (
      id, image_url, icon_url, title, description, location, featured,
      project_type, disciplines, status, typology
    )
    SELECT study.id, study."imageUrl", study."iconUrl", study.title,
      study.description, study.location, study.featured, study."projectType",
      study.disciplines, study.status, study.typology
    FROM release CROSS JOIN jsonb_to_recordset(${JSON.stringify(studies)}::jsonb) AS study (
      id text, "imageUrl" text, "iconUrl" text, title text, description text,
      location text, featured boolean, "projectType" text,
      disciplines jsonb, status text, typology text
    )
    WHERE NOT EXISTS (SELECT 1 FROM projects p WHERE p.source_slug = study.id)
    ON CONFLICT (id) DO NOTHING
  `;
}

let muttomInitialized = false;

async function studioDatabase(studio: Studio) {
  await ensureEndInit();
  const sql = getDb();
  if (studio === "muttom" && !muttomInitialized) {
    // Serialize the first snapshot across concurrent requests and server instances.
    await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(1496311421)`,
      sql`CREATE TABLE IF NOT EXISTS muttom_projects (LIKE projects INCLUDING ALL)`,
      sql`CREATE TABLE IF NOT EXISTS muttom_employees (LIKE employees INCLUDING ALL)`,
      sql`CREATE TABLE IF NOT EXISTS muttom_settings (LIKE cms_settings INCLUDING ALL)`,
      sql`INSERT INTO muttom_projects SELECT * FROM projects
          WHERE NOT EXISTS (SELECT 1 FROM muttom_settings WHERE key = 'studio-initialized')`,
      sql`INSERT INTO muttom_employees SELECT * FROM employees
          WHERE NOT EXISTS (SELECT 1 FROM muttom_settings WHERE key = 'studio-initialized')`,
      sql`INSERT INTO muttom_settings SELECT * FROM cms_settings
          WHERE NOT EXISTS (SELECT 1 FROM muttom_settings WHERE key = 'studio-initialized')
          ON CONFLICT DO NOTHING`,
      sql`INSERT INTO muttom_settings VALUES ('studio-initialized', '1') ON CONFLICT DO NOTHING`,
    ]);
    for (const t of ["muttom_projects", "muttom_employees", "muttom_settings"]) {
      await sql`ALTER TABLE ${sql.unsafe(t)} ENABLE ROW LEVEL SECURITY`;
    }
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
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
}

// ─── Projects ─────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToProject(row: any): Project {
  return {
    id: row.id,
    imageUrl: row.image_url,
    iconUrl: row.icon_url,
    title: row.title,
    description: row.description,
    location: row.location,
    featured: row.featured,
    ...compact({
      projectType: row.project_type,
      sourceSlug: row.source_slug,
      client: row.client,
      status: row.status,
      typology: row.typology,
      year: row.year,
      disciplines: row.disciplines,
      disciplineOrder: row.discipline_order,
      images: row.images,
      imageWidth: row.image_width,
      imageHeight: row.image_height,
    }),
  };
}

const json = (v: unknown) => (v === undefined ? null : JSON.stringify(v));

type StudioDatabase = Awaited<ReturnType<typeof studioDatabase>>;

function projectUpsert(db: StudioDatabase, p: Project, sortOrder: number | null) {
  return db.sql`
    INSERT INTO ${db.projects} (
      id, image_url, icon_url, title, description, location, featured, project_type,
      source_slug, client, status, typology, year, disciplines, discipline_order, images,
      image_width, image_height, sort_order
    )
    VALUES (
      ${p.id}, ${p.imageUrl}, ${p.iconUrl}, ${p.title}, ${p.description}, ${p.location}, ${p.featured}, ${p.projectType ?? null},
      ${p.sourceSlug ?? null}, ${p.client ?? null}, ${p.status ?? null}, ${p.typology ?? null}, ${p.year ?? null},
      ${json(p.disciplines)}::jsonb, ${json(p.disciplineOrder)}::jsonb, ${json(p.images)}::jsonb,
      ${p.imageWidth ?? null}, ${p.imageHeight ?? null}, ${sortOrder}
    )
    ON CONFLICT (id) DO UPDATE SET
      image_url        = EXCLUDED.image_url,
      icon_url         = EXCLUDED.icon_url,
      title            = EXCLUDED.title,
      description      = EXCLUDED.description,
      location         = EXCLUDED.location,
      featured         = EXCLUDED.featured,
      project_type     = EXCLUDED.project_type,
      source_slug      = EXCLUDED.source_slug,
      client           = EXCLUDED.client,
      status           = EXCLUDED.status,
      typology         = EXCLUDED.typology,
      year             = EXCLUDED.year,
      disciplines      = EXCLUDED.disciplines,
      discipline_order = EXCLUDED.discipline_order,
      images           = EXCLUDED.images,
      image_width      = EXCLUDED.image_width,
      image_height     = EXCLUDED.image_height,
      sort_order       = COALESCE(EXCLUDED.sort_order, ${db.projects}.sort_order)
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
    sql`DELETE FROM ${db.projects} WHERE NOT (id = ANY(${ids}::text[]))`,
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
      name       = EXCLUDED.name,
      role       = EXCLUDED.role,
      bio        = EXCLUDED.bio,
      image_url  = EXCLUDED.image_url,
      sort_order = COALESCE(EXCLUDED.sort_order, ${db.employees}.sort_order)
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
    sql`DELETE FROM ${db.employees} WHERE NOT (id = ANY(${ids}::text[]))`,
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
