import "dotenv/config";
import prisma from "../src/db/prisma.js";
import { SellerVerificationStatus } from "../generated/prisma/client.js";
import {
  createVendorForApplication,
  waitForVendorResult,
} from "../src/services/vendor.service.js";

function getArg(name: string) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const slug = getArg("slug");

  const applications = await prisma.sellerApplication.findMany({
    where: {
      verificationStatus: SellerVerificationStatus.APPROVED,
      cashfreeVendorId: null,
      ...(slug ? { storeSlug: slug } : {}),
    },
    select: {
      id: true,
      storeName: true,
      storeSlug: true,
      cashfreeVendorStatus: true,
    },
    orderBy: { storeSlug: "asc" },
  });

  if (applications.length === 0) {
    console.log(
      "No approved seller applications are missing a Cashfree vendor ID.",
    );
    return;
  }

  console.log(
    `Found ${applications.length} approved seller application(s) without a Cashfree vendor ID.`,
  );

  let processed = 0;
  let failed = 0;

  for (const application of applications) {
    const label = application.storeSlug || application.storeName || application.id;

    if (dryRun) {
      console.log(`[dry-run] Would create vendor for ${label} (${application.id})`);
      continue;
    }

    try {
      let result = await createVendorForApplication(
        application.id,
        `backfill-vendor-${application.id}`,
      );
      if (!result.terminal) {
        result = await waitForVendorResult(application.id);
      }
      const updated = await prisma.sellerApplication.findUnique({
        where: { id: application.id },
        select: {
          cashfreeVendorId: true,
          cashfreeVendorStatus: true,
        },
      });

      if (!updated?.cashfreeVendorId) {
        throw new Error("Vendor creation did not persist a vendor ID.");
      }

      processed += 1;
      console.log(
        `✓ ${label}: vendorId=${updated.cashfreeVendorId} status=${updated.cashfreeVendorStatus ?? result.status}`,
      );
    } catch (error) {
      failed += 1;
      console.error(
        `✗ ${label}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  console.log(
    `Done. processed=${processed} failed=${failed} dryRun=${dryRun}`,
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
