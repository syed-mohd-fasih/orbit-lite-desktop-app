import { getProfile, getStudent } from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";

// Read-only identity card built from the extension-parsed portal home page.
export default function Profile() {
  const state = useAsync(async () => {
    const [profile, student] = await Promise.all([getProfile(), getStudent()]);
    return { profile, student };
  });

  return (
    <>
      <PageHeader title="Profile" subtitle="Details parsed from your portal." />
      <AsyncBoundary
        state={state}
        isEmpty={(d) => !d.profile && !d.student}
      >
        {({ profile, student }) => (
          <Card>
            <CardContent className="pt-5">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary">
                  {profile?.name?.[0] ?? "?"}
                </div>
                <div>
                  <div className="text-xl font-semibold">
                    {profile?.name ?? "—"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {student?.rollNumber ?? "—"}
                  </div>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
                <Field label="Degree" value={student?.degree} />
                <Field label="Batch" value={student?.batch} />
                <Field label="Campus" value={student?.campus} />
                <Field label="Status" value={student?.status} />
                <Field label="Email" value={profile?.email} />
                <Field label="Blood Group" value={profile?.bloodGroup} />
              </dl>
            </CardContent>
          </Card>
        )}
      </AsyncBoundary>
    </>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 font-medium">{value ?? "—"}</dd>
    </div>
  );
}
