import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { PageHeader, Table } from "@/components/admin/ui";
import { formatDate, formatPhone, formatPrice } from "@/utils/format";

export const metadata = { title: "Clientes" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  // O layout já exigiu admin. E-mails vêm do Auth (somente servidor, com service_role).
  const supabase = await createClient();
  const [{ data: profiles }, { data: orders }, users] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("orders").select("user_id, total_cents, status"),
    process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createServiceClient().auth.admin.listUsers({ perPage: 1000 }).then((r) => r.data?.users ?? [])
      : Promise.resolve([]),
  ]);

  const emails = new Map(users.map((u) => [u.id, u.email ?? ""]));
  const stats = new Map<string, { count: number; total: number }>();
  for (const o of orders ?? []) {
    if (!o.user_id) continue;
    const s = stats.get(o.user_id) ?? { count: 0, total: 0 };
    s.count += 1;
    if (["confirmed", "ready_for_pickup", "shipped", "delivered"].includes(o.status)) s.total += o.total_cents;
    stats.set(o.user_id, s);
  }
  const term = q?.toLowerCase().trim();
  const rows = (profiles ?? []).filter((p) => !term || `${p.full_name} ${emails.get(p.id)} ${p.phone}`.toLowerCase().includes(term));

  return (
    <>
      <PageHeader title="Clientes" description={`${profiles?.length ?? 0} contas cadastradas`} />
      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, e-mail ou telefone" className="h-11 w-full max-w-sm rounded-full border border-line bg-white px-4 text-sm focus:border-brand focus:outline-none" />
      </form>
      <Table>
        <thead><tr><th>Cliente</th><th>Telefone</th><th>Cadastro</th><th className="text-right">Pedidos</th><th className="text-right">Compras pagas</th></tr></thead>
        <tbody>
          {rows.map((p) => {
            const s = stats.get(p.id);
            return (
              <tr key={p.id}>
                <td><p className="font-medium">{p.full_name || "Sem nome"}</p><p className="text-xs text-muted">{emails.get(p.id) ?? ""}</p></td>
                <td className="text-muted">{p.phone ? formatPhone(p.phone) : "—"}</td>
                <td className="text-muted">{formatDate(p.created_at)}</td>
                <td className="text-right tabular-nums">{s?.count ?? 0}</td>
                <td className="text-right tabular-nums">{formatPrice(s?.total ?? 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
