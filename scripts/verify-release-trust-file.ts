import { loadReleaseTrustFile } from "../apps/cli/src/config/trust-file";

const trustFilePath = process.argv[2];

async function main(): Promise<void> {
  if (!trustFilePath) {
    console.error(
      "Usage: npm run signing:verify-trust -- <trust-file.json>",
    );
    process.exitCode = 1;
  } else {
    try {
      const trustedKeys = await loadReleaseTrustFile(trustFilePath);

      console.log(
        `Release trust file verified: ${[...trustedKeys.keys()].join(", ")}`,
      );
    } catch {
      console.error(
        "Release trust file is invalid. It must contain only Ed25519 public keys.",
      );
      process.exitCode = 1;
    }
  }
}

void main();
