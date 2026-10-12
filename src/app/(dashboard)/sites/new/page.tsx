import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { SiteForm } from "@/components/sites/SiteForm";

export default async function NewSitePage() {
  const user = await requireUser();
  const branch = { branchId: user.branchId };
  const [engineerRows, managerRows] = await Promise.all([
    prisma.site.findMany({
      where: branch,
      distinct: ["engineer"],
      select: { engineer: true },
      orderBy: { engineer: "asc" },
    }),
    prisma.site.findMany({
      where: branch,
      distinct: ["microbusinessManager"],
      select: { microbusinessManager: true },
      orderBy: { microbusinessManager: "asc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-semibold text-foreground">New site visit</h1>
      <Card>
        <CardHeader>
          <CardTitle>Site details</CardTitle>
        </CardHeader>
        <CardBody>
          <SiteForm
            engineers={engineerRows.map((e) => e.engineer)}
            managers={managerRows.map((m) => m.microbusinessManager)}
          />
        </CardBody>
      </Card>
    </div>
  );
}
