import { requestStudio } from "./request-studio";
import type { Studio } from "./studio";
import { createSql, d1Configured } from "./d1-sql";
import { getProjectType, type ProjectType } from "./project-types";
import { normalizeSections, type ProjectSection } from "./project-pages";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  imageUrl: string;
  iconUrl: string;
  title: string;
  description: string;
  location: string;
  projectType?: ProjectType;
  sourceSlug?: string;
  disciplines?: string[];
  imageWidth?: number;
  imageHeight?: number;
  client?: string;
  status?: string;
  typology?: string;
  year?: string;
  images?: string[];
  /** The pages of the opened project. Undefined until first edited. */
  sections?: ProjectSection[];
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
}

interface CmsData {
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
      const data = JSON.parse(raw) as CmsData;
      // The file may hold sections saved in an older shape.
      for (const project of data.projects ?? []) {
        const sections = normalizeSections(project.sections);
        if (sections) project.sections = sections;
      }
      return data;
    }
  } catch (err) {
    console.error("Failed to read local cms-data.json:", err);
  }
  return { projects: [], employees: [] };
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

const sql = createSql();

const tables = {
  end: { projects: "projects", employees: "employees" },
  muttom: { projects: "muttom_projects", employees: "muttom_employees" },
} as const;

function projectsTable(name: string) {
  return sql`CREATE TABLE IF NOT EXISTS ${sql.unsafe(name)} (
    id               TEXT PRIMARY KEY,
    image_url        TEXT NOT NULL DEFAULT '',
    icon_url         TEXT NOT NULL DEFAULT '',
    title            TEXT NOT NULL DEFAULT 'Untitled',
    description      TEXT NOT NULL DEFAULT '',
    location         TEXT NOT NULL DEFAULT '',
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    project_type     TEXT,
    source_slug      TEXT,
    client           TEXT,
    status           TEXT,
    typology         TEXT,
    year             TEXT,
    disciplines      TEXT,
    images           TEXT,
    image_width      INTEGER,
    image_height     INTEGER,
    sort_order       INTEGER,
    sections         TEXT
  )`;
}

function employeesTable(name: string) {
  return sql`CREATE TABLE IF NOT EXISTS ${sql.unsafe(name)} (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL DEFAULT '',
    role       TEXT NOT NULL DEFAULT '',
    bio        TEXT NOT NULL DEFAULT '',
    image_url  TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    sort_order INTEGER
  )`;
}

let tablesReady: Promise<unknown> | undefined;

/** Creates the tables of a new database, once per server instance. */
function ensureTables() {
  tablesReady ??= sql.transaction(Object.values(tables).flatMap(({ projects, employees }) =>
    [projectsTable(projects), employeesTable(employees)],
  )).catch((err) => {
    tablesReady = undefined; // Try again on the next request.
    throw err;
  });
  return tablesReady;
}

async function studioTables(studio: Studio) {
  await ensureTables();
  const { projects, employees } = tables[studio];
  return { projects: sql.unsafe(projects), employees: sql.unsafe(employees) };
}

type StudioTables = Awaited<ReturnType<typeof studioTables>>;

// ─── Input clean-up (shared by the JSON file and the database) ───────────────

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function textList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.map(text).filter(Boolean))];
}

function positiveInt(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined;
}

function slugify(value: string): string {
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
function normalizeProjects(input: unknown): Project[] {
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

      const imageUrl = text(raw.imageUrl);
      const project: Project = {
        id,
        imageUrl,
        iconUrl: text(raw.iconUrl),
        title: text(raw.title) || "Untitled",
        description: text(raw.description),
        location: text(raw.location),
        ...compact({
          projectType: getProjectType(raw.projectType),
          sourceSlug: slug || undefined,
          disciplines: textList(raw.disciplines).map((d) => d.toLowerCase()),
          imageWidth: imageUrl ? positiveInt(raw.imageWidth) : undefined,
          imageHeight: imageUrl ? positiveInt(raw.imageHeight) : undefined,
          client: text(raw.client),
          status: text(raw.status),
          typology: text(raw.typology),
          year: text(raw.year),
          images: textList(raw.images),
        }),
      };
      const sections = normalizeSections(raw.sections);
      if (sections) project.sections = sections;
      return project;
    });
}

/** Coerce untrusted input into a clean team list. */
function normalizeEmployees(input: unknown): Employee[] {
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
  const sections = normalizeSections(parseJson(row.sections));
  return {
    id: row.id,
    imageUrl: row.image_url,
    iconUrl: row.icon_url,
    title: row.title,
    description: row.description,
    location: row.location,
    ...compact({
      projectType: row.project_type,
      sourceSlug: row.source_slug,
      client: row.client,
      status: row.status,
      typology: row.typology,
      year: row.year,
      disciplines: parseJson(row.disciplines),
      images: parseJson(row.images),
      imageWidth: row.image_width,
      imageHeight: row.image_height,
    }),
    ...(sections && { sections }),
  };
}

const json = (v: unknown) => (v === undefined ? null : JSON.stringify(v));

function projectUpsert(db: StudioTables, p: Project, sortOrder: number) {
  return sql`
    INSERT INTO ${db.projects} (
      id, image_url, icon_url, title, description, location, project_type,
      source_slug, client, status, typology, year, disciplines, images,
      image_width, image_height, sort_order, sections
    )
    VALUES (
      ${p.id}, ${p.imageUrl}, ${p.iconUrl}, ${p.title}, ${p.description}, ${p.location}, ${p.projectType ?? null},
      ${p.sourceSlug ?? null}, ${p.client ?? null}, ${p.status ?? null}, ${p.typology ?? null}, ${p.year ?? null},
      ${json(p.disciplines)}, ${json(p.images)},
      ${p.imageWidth ?? null}, ${p.imageHeight ?? null}, ${sortOrder}, ${json(p.sections)}
    )
    ON CONFLICT (id) DO UPDATE SET
      image_url        = excluded.image_url,
      icon_url         = excluded.icon_url,
      title            = excluded.title,
      description      = excluded.description,
      location         = excluded.location,
      project_type     = excluded.project_type,
      source_slug      = excluded.source_slug,
      client           = excluded.client,
      status           = excluded.status,
      typology         = excluded.typology,
      year             = excluded.year,
      disciplines      = excluded.disciplines,
      images           = excluded.images,
      image_width      = excluded.image_width,
      image_height     = excluded.image_height,
      sort_order       = excluded.sort_order,
      sections         = excluded.sections
  `;
}

export async function getProjects(): Promise<Project[]> {
  const studio = await requestStudio();
  if (!d1Configured()) {
    return getLocalData(studio).projects ?? [];
  }
  const db = await studioTables(studio);
  const rows = await sql`SELECT * FROM ${db.projects} ORDER BY sort_order ASC NULLS LAST, created_at ASC`;
  return rows.map(rowToProject);
}

/**
 * Replace the whole project list in one transaction: list order becomes
 * site order, and projects missing from the list are deleted.
 */
export async function saveProjects(input: unknown): Promise<Project[]> {
  const projects = normalizeProjects(input);
  const studio = await requestStudio();
  if (!d1Configured()) {
    const data = getLocalData(studio);
    data.projects = projects;
    saveLocalData(studio, data);
    return projects;
  }
  const db = await studioTables(studio);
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

function employeeUpsert(db: StudioTables, e: Employee, sortOrder: number) {
  return sql`
    INSERT INTO ${db.employees} (id, name, role, bio, image_url, sort_order)
    VALUES (${e.id}, ${e.name}, ${e.role}, ${e.bio}, ${e.imageUrl}, ${sortOrder})
    ON CONFLICT (id) DO UPDATE SET
      name       = excluded.name,
      role       = excluded.role,
      bio        = excluded.bio,
      image_url  = excluded.image_url,
      sort_order = excluded.sort_order
  `;
}

export async function getEmployees(): Promise<Employee[]> {
  const studio = await requestStudio();
  if (!d1Configured()) {
    return getLocalData(studio).employees ?? [];
  }
  const db = await studioTables(studio);
  const rows = await sql`SELECT * FROM ${db.employees} ORDER BY sort_order ASC NULLS LAST, created_at ASC`;
  return rows.map(rowToEmployee);
}

/** Replace the whole team list in one transaction; list order becomes site order. */
export async function saveEmployees(input: unknown): Promise<Employee[]> {
  const employees = normalizeEmployees(input);
  const studio = await requestStudio();
  if (!d1Configured()) {
    const data = getLocalData(studio);
    data.employees = employees;
    saveLocalData(studio, data);
    return employees;
  }
  const db = await studioTables(studio);
  const ids = employees.map((e) => e.id);
  await sql.transaction([
    sql`DELETE FROM ${db.employees} WHERE id NOT IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`,
    ...employees.map((e, i) => employeeUpsert(db, e, i)),
  ]);
  return getEmployees();
}
