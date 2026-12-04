import { createProject } from "@repo/application/services/projects";
import { insertUser } from "@repo/db/repositories/users";
import { findProjectMember } from "@repo/db/repositories/memberships";
import { findProjectByName } from "@repo/db/repositories/projects";
import { listTokenTypesByProjectId } from "@repo/db/repositories/token-types";
import { listTokensByProjectId } from "@repo/db/repositories/tokens";
import { closeDatabase, resetDatabase, setupDatabase } from "@repo/db/test/database";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

let database: Awaited<ReturnType<typeof setupDatabase>>;

describe.skipIf(!process.env.TEST_DATABASE_URL)("project creation", () => {
  beforeAll(async () => {
    database = await setupDatabase();
  });

  beforeEach(async () => {
    await resetDatabase(database);
  });

  afterAll(async () => {
    await closeDatabase();
  });

  async function seedUser() {
    const user = {
      id: crypto.randomUUID(),
      email: "creator@example.test",
      passwordHash: "test-hash",
      createdAt: "2026-12-04T14:00:00.000Z",
    };
    await insertUser(database, user);
    return user;
  }

  it("creates an admin membership and canonical token types without demo tokens", async () => {
    const user = await seedUser();

    const result = await createProject(
      database,
      {
        userId: user.id,
        sessionId: crypto.randomUUID(),
      },
      { name: "Design System" },
    );

    expect(result.project).toMatchObject({
      name: "Design System",
      slug: "design-system",
    });

    expect(await findProjectMember(database, result.project.id, user.id)).toMatchObject({
      projectId: result.project.id,
      userId: user.id,
      role: "admin",
    });

    expect(await listTokensByProjectId(database, result.project.id)).toEqual([]);
    expect(
      (await listTokenTypesByProjectId(database, result.project.id)).length,
    ).toBeGreaterThan(0);
  });

  it("rejects duplicate names and duplicate generated slugs", async () => {
    const user = await seedUser();
    await createProject(
      database,
      {
        userId: user.id,
        sessionId: crypto.randomUUID(),
      },
      { name: "Design System" },
    );

    await expect(
      createProject(
        database,
        {
          userId: user.id,
          sessionId: crypto.randomUUID(),
        },
        { name: "Design System" },
      ),
    ).rejects.toMatchObject({ code: "project-name-conflict" });

    await expect(
      createProject(
        database,
        {
          userId: user.id,
          sessionId: crypto.randomUUID(),
        },
        { name: "Design-System" },
      ),
    ).rejects.toMatchObject({ code: "project-slug-conflict" });

    expect(await findProjectByName(database, "Design System")).not.toBeNull();
  });
});
