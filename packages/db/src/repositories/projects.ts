import type { ProjectListEntry } from "@repo/contracts/operation";
import type { Project } from "@repo/contracts/type";
import type { Pool, PoolClient, QueryResultRow } from "pg";

type Queryable = Pick<Pool, "query"> | Pick<PoolClient, "query">;

type ProjectRow = QueryResultRow & {
  id: string;
  name: string;
  slug: string;
  created_at: Date;
};

type ProjectListRow = ProjectRow & {
  member_count: string;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapProjectRow(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    createdAt: row.created_at.toISOString(),
  };
}

export async function insertProject(
  database: Queryable,
  project: Project,
): Promise<Project> {
  const result = await database.query<ProjectRow>(
    `
      INSERT INTO projects (id, name, slug, created_at)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, slug, created_at
    `,
    [project.id, project.name, project.slug, project.createdAt],
  );

  return mapProjectRow(result.rows[0]!);
}

export async function findProjectById(
  database: Queryable,
  projectId: string,
): Promise<Project | null> {
  if (!UUID_PATTERN.test(projectId)) {
    return null;
  }

  const result = await database.query<ProjectRow>(
    `
      SELECT id, name, slug, created_at
      FROM projects
      WHERE id = $1
    `,
    [projectId],
  );

  const row = result.rows[0];

  return row ? mapProjectRow(row) : null;
}

export async function findProjectByName(
  database: Queryable,
  name: string,
): Promise<Project | null> {
  const result = await database.query<ProjectRow>(
    `
      SELECT id, name, slug, created_at
      FROM projects
      WHERE name = $1
    `,
    [name],
  );

  const row = result.rows[0];
  return row ? mapProjectRow(row) : null;
}

export async function findProjectBySlug(
  database: Queryable,
  slug: string,
): Promise<Project | null> {
  const result = await database.query<ProjectRow>(
    `
      SELECT id, name, slug, created_at
      FROM projects
      WHERE slug = $1
    `,
    [slug],
  );

  const row = result.rows[0];
  return row ? mapProjectRow(row) : null;
}

export async function listProjectsByUserId(
  database: Queryable,
  userId: string,
): Promise<Project[]> {
  const result = await database.query<ProjectRow>(
    `
      SELECT p.id, p.name, p.slug, p.created_at
      FROM projects p
      JOIN project_members m ON m.project_id = p.id
      WHERE m.user_id = $1
      ORDER BY p.name, p.id
    `,
    [userId],
  );
  return result.rows.map(mapProjectRow);
}

export async function listProjectEntriesByUserId(
  database: Queryable,
  userId: string,
): Promise<ProjectListEntry[]> {
  const result = await database.query<ProjectListRow>(
    `
      SELECT
        p.id,
        p.name,
        p.slug,
        p.created_at,
        COUNT(pm.user_id)::text AS member_count
      FROM projects p
      JOIN project_members membership
        ON membership.project_id = p.id
        AND membership.user_id = $1
      LEFT JOIN project_members pm
        ON pm.project_id = p.id
      GROUP BY p.id, p.name, p.slug, p.created_at
      ORDER BY p.name, p.id
    `,
    [userId],
  );

  return result.rows.map((row) => ({
    ...mapProjectRow(row),
    memberCount: Number(row.member_count),
  }));
}

export async function lockProjectForUpdate(
  database: Queryable,
  projectId: string,
): Promise<boolean> {
  const result = await database.query(
    `
      SELECT id
      FROM projects
      WHERE id = $1
      FOR UPDATE
    `,
    [projectId],
  );

  return result.rowCount === 1;
}
