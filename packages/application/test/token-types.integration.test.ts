import {
  DomainValidationError,
  ProjectAccessDeniedError,
} from "@repo/application/errors";
import { seedProject } from "@repo/application/fixtures";
import { changeTokenTypeParent } from "@repo/application/services/token-types";
import { getTestDatabase } from "@repo/db/test/setup";
import { insertTokenType } from "@repo/db/repositories/token-types";
import { describe, expect, it } from "vitest";

describe("Token-type parent service integration", () => {
  it("rejects a parent cycle", async () => {
    const database = getTestDatabase();
    const fixture = await seedProject(database, "editor");

    await expect(
      changeTokenTypeParent(database, fixture.context, {
        projectId: fixture.project.id,
        tokenTypeId: fixture.primitiveType.id,
        parentTypeId: fixture.semanticType.id,
      }),
    ).rejects.toMatchObject({
      code: "domain-validation",
      issues: expect.arrayContaining([expect.objectContaining({ code: "cycle" })]),
    });
  });

  it("rejects a parent from another project", async () => {
    const database = getTestDatabase();

    const fixture = await seedProject(database, "editor");
    const other = await seedProject(database, "editor");

    await expect(
      changeTokenTypeParent(database, fixture.context, {
        projectId: fixture.project.id,
        tokenTypeId: fixture.primitiveType.id,
        parentTypeId: other.primitiveType.id,
      }),
    ).rejects.toBeInstanceOf(DomainValidationError);
  });

  it("rejects a parent from another category", async () => {
    const database = getTestDatabase();
    const fixture = await seedProject(database, "editor");
    const typographyParent = {
      ...fixture.primitiveType,
      id: crypto.randomUUID(),
      category: "typography" as const,
      name: "typography-parent",
      parentTypeId: null,
    };
    await insertTokenType(database, typographyParent);

    await expect(
      changeTokenTypeParent(database, fixture.context, {
        projectId: fixture.project.id,
        tokenTypeId: fixture.semanticType.id,
        parentTypeId: typographyParent.id,
      }),
    ).rejects.toMatchObject({
      code: "domain-validation",
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "cross-category-parent",
          tokenTypeId: fixture.semanticType.id,
          parentTypeId: typographyParent.id,
        }),
      ]),
    });
  });

  it("rejects a user from another project", async () => {
    const database = getTestDatabase();

    const fixture = await seedProject(database, "editor");
    const other = await seedProject(database, "editor");

    await expect(
      changeTokenTypeParent(database, other.context, {
        projectId: fixture.project.id,
        tokenTypeId: fixture.primitiveType.id,
        parentTypeId: fixture.semanticType.id,
      }),
    ).rejects.toBeInstanceOf(ProjectAccessDeniedError);
  });

  it("serializes concurrent hierarchy changes", async () => {
    const database = getTestDatabase();
    const fixture = await seedProject(database, "editor");

    const first = changeTokenTypeParent(database, fixture.context, {
      projectId: fixture.project.id,
      tokenTypeId: fixture.primitiveType.id,
      parentTypeId: null,
    });

    const second = changeTokenTypeParent(database, fixture.context, {
      projectId: fixture.project.id,
      tokenTypeId: fixture.semanticType.id,
      parentTypeId: fixture.primitiveType.id,
    });

    await Promise.all([first, second]);
  });
});
