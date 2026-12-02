import type {
  ApiKeyScope,
  ProjectMemberRole,
  ReleaseStatus,
  TokenKind,
  TokenReferenceSlot,
} from "@repo/contracts/validation/enum";

export type { TokenReferenceSlot };

export type User = {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
};

export type Project = {
  id: string;
  slug: string;
  name: string;
  createdAt: string;
};

export type ProjectMember = {
  projectId: string;
  userId: string;
  role: ProjectMemberRole;
  createdAt: string;
};

export type AuditEvent = {
  id: string;
  userId: string | null;
  projectId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata?: { tokenIds: readonly string[] };
  createdAt: string;
};

export type Release = {
  id: string;
  projectId: string;
  version: string;
  status: ReleaseStatus;
  createdAt: string;
  publishedAt: string | null;
};

export type Session = {
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
};

export type ApiKey = {
  id: string;
  projectId: string;
  name: string;
  keyIdentifier: string;
  keyHash: string;
  scope: ApiKeyScope;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type TokenType = {
  id: string;
  projectId: string;
  parentTypeId: string | null;
  category: string;
  name: string;
  kind: TokenKind;
};

export type Token = {
  id: string;
  projectId: string;
  tokenTypeId: string;
  name: string;
  /** @deprecated Generator derives CSS variable names from token type and name. */
  cssVar: string | null;
  value: TokenValue;
};

export type TokenValue =
  | { kind: "single"; value: string }
  | { kind: "modes" }
  | { kind: "typography" }
  | { kind: "unresolved" };

export type TokenReferenceSlot =
  "value" | "light" | "dark" | "fontSize" | "fontWeight" | "lineHeight";

export type TokenReference = {
  referencingTokenId: string;
  referencedTokenId: string;
  projectId: string;
  slot: TokenReferenceSlot;
};

export type Component = {
  id: string;
  projectId: string;
  name: string;
  slug: string;
  description: string;
  documentPath: string;
};

export type DocumentTemplate = {
  id: string;
  projectId: string;
  componentId: string;
  name: string;
  content: string;
};
