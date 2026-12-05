import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ClipboardList, MapPin, Search, UserRound, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Customer = { id: number; customer_name: string; delivery_address: string; orders_count: number; total_spent: number; last_order_at: string | null };
type Page<T> = { data: T[]; links: { url: string | null; label: string; active: boolean }[]; current_page: number; last_page: number; total: number };
const breadcrumbs: BreadcrumbItem[] = [{ title: 'Customers', href: route('customers.index') }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function CustomersIndex({
    customers,
    summary,
    filters,
}: {
    customers: Page<Customer>;
    summary: { restaurants: number; customers: number; orders: number };
    filters: { search: string };
}) {
    const [search, setSearch] = useState(filters.search);

    const submitSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('customers.index'), { search }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Customers" />
            <main className="mx-auto w-full max-w-7xl space-y-8 p-4 md:p-8">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div><p className="text-sm font-medium text-primary">Customer directory</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Customers</h1><p className="mt-2 text-muted-foreground">Review customer delivery details and order history.</p></div>
                    <Button asChild><Link href={route('food-orders.create')}><UserRound /> Create order</Link></Button>
                </header>

                <section className="grid gap-4 sm:grid-cols-3">
                    <SummaryCard icon={<Users className="size-5" />} label="Customers" value={summary.customers} />
                    <SummaryCard icon={<ClipboardList className="size-5" />} label="Orders on platform" value={summary.orders} />
                    <SummaryCard icon={<MapPin className="size-5" />} label="Restaurant partners" value={summary.restaurants} />
                </section>

                <Card>
                    <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div><CardTitle className="text-lg">Customer directory</CardTitle><CardDescription>Search by customer name or delivery address.</CardDescription></div>
                        <form onSubmit={submitSearch} className="flex gap-2">
                            <Input aria-label="Search customers" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search customers" className="w-full sm:w-56" />
                            <Button type="submit" variant="outline" aria-label="Search"><Search /></Button>
                        </form>
                    </CardHeader>
                    <CardContent>
                        {customers.data.length === 0 ? (
                            <div className="rounded-lg border border-dashed px-6 py-14 text-center">
                                <Users className="mx-auto size-9 text-muted-foreground" />
                                <h2 className="mt-3 font-medium">{filters.search ? 'No matching customers' : 'No customers yet'}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">Customers are added automatically when an order is created.</p>
                                {!filters.search && <Button asChild className="mt-4"><Link href={route('food-orders.create')}>Create order</Link></Button>}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] text-left text-sm">
                                    <thead><tr className="border-b text-xs font-medium uppercase tracking-wide text-muted-foreground"><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Delivery address</th><th className="px-3 py-3">Orders</th><th className="px-3 py-3">Total spent</th><th className="px-3 py-3">Last order</th><th className="px-3 py-3">Action</th></tr></thead>
                                    <tbody>{customers.data.map((customer) => (
                                        <tr key={customer.id} className="border-b last:border-0">
                                            <td className="px-3 py-4 font-medium">{customer.customer_name}</td>
                                            <td className="max-w-sm truncate px-3 py-4 text-muted-foreground" title={customer.delivery_address}>{customer.delivery_address}</td>
                                            <td className="px-3 py-4">{customer.orders_count}</td>
                                            <td className="px-3 py-4">{currency.format(customer.total_spent)}</td>
                                            <td className="px-3 py-4 text-muted-foreground">{customer.last_order_at ? new Date(customer.last_order_at).toLocaleDateString() : 'No orders'}</td>
                                            <td className="px-3 py-4"><Button asChild variant="outline" size="sm"><Link href={route('food-orders.create', { customer_id: customer.id })}>New order</Link></Button></td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        )}
                        {customers.last_page > 1 && <Pagination page={customers} />}
                    </CardContent>
                </Card>
            </main>
        </AppLayout>
    );
}

function SummaryCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
    return <Card><CardContent className="flex items-center gap-4 pt-6"><span className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span><div><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{value}</p></div></CardContent></Card>;
}

function Pagination<T>({ page }: { page: Page<T> }) {
    return <nav aria-label="Customer pagination" className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">{page.links.map((link, index) => link.url ? <Button key={index} asChild variant={link.active ? 'default' : 'outline'} size="sm"><Link href={link.url}>{label(link.label)}</Link></Button> : <Button key={index} variant="outline" size="sm" disabled>{label(link.label)}</Button>)}</nav>;
}

function label(value: string) {
    return value.replace(/<[^>]*>/g, '').replaceAll('&laquo;', '‹').replaceAll('&raquo;', '›');
}
