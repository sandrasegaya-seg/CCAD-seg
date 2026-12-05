import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Bike, CheckCircle2, ClipboardList, MapPin, Package, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Order = {
    id: number;
    dispatch_id: string;
    dispatch_status: string;
    delivery_fee: number;
    total_bill: number;
    created_at: string;
    customer_name: string;
    delivery_address: string;
    restaurant_name: string;
    rider_name: string | null;
};
type Page<T> = { data: T[]; links: { url: string | null; label: string; active: boolean }[]; current_page: number; last_page: number; total: number };
type Filters = { search: string; status: string };
const breadcrumbs: BreadcrumbItem[] = [{ title: 'Tracking', href: route('tracking.index') }];
const statusLabels: Record<string, string> = {
    pending: 'Pending',
    assigned: 'Assigned',
    preparing: 'Preparing',
    picked_up: 'Picked up',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
};
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

function TrackingOrderRow({ order, filters, statuses }: { order: Order; filters: Filters; statuses: string[] }) {
    const form = useForm({ dispatch_status: order.dispatch_status });
    const updateUrl = route('tracking.update', {
        food_order: order.id,
        search: filters.search || undefined,
        status: filters.status,
    });

    return (
        <tr className="border-b last:border-0">
            <td className="px-3 py-4">
                <Link href={route('food-orders.index')} className="font-semibold text-primary hover:underline">{order.dispatch_id}</Link>
                <p className="mt-1 text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
            </td>
            <td className="px-3 py-4">
                <p className="font-medium">{order.customer_name}</p>
                <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground" title={order.delivery_address}>{order.delivery_address}</p>
            </td>
            <td className="px-3 py-4">{order.restaurant_name}</td>
            <td className="px-3 py-4">
                <p>{order.rider_name ?? 'Unassigned'}</p>
                {!order.rider_name && <Link href={route('riders.index')} className="text-xs text-primary hover:underline">Manage riders</Link>}
            </td>
            <td className="px-3 py-4 font-medium">{currency.format(order.total_bill)}</td>
            <td className="px-3 py-4">
                <form onSubmit={(event) => { event.preventDefault(); form.put(updateUrl, { preserveScroll: true }); }} className="flex min-w-[250px] items-start gap-2">
                    <div className="min-w-0 flex-1">
                        <select
                            aria-label={`Status for ${order.dispatch_id}`}
                            value={form.data.dispatch_status}
                            onChange={(event) => form.setData('dispatch_status', event.target.value)}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm"
                        >
                            {statuses.map((status) => <option key={status} value={status}>{statusLabels[status] ?? status}</option>)}
                        </select>
                        {form.errors.dispatch_status && <p className="mt-1 text-xs text-destructive">{form.errors.dispatch_status}</p>}
                    </div>
                    <Button size="sm" type="submit" disabled={form.processing || form.data.dispatch_status === order.dispatch_status}>
                        {form.processing ? 'Saving…' : 'Update'}
                    </Button>
                </form>
            </td>
        </tr>
    );
}

export default function TrackingIndex({
    orders,
    summary,
    filters,
    statuses,
    success,
}: {
    orders: Page<Order>;
    summary: { active: number; unassigned: number; deliveredToday: number };
    filters: Filters;
    statuses: string[];
    success?: string;
}) {
    const [search, setSearch] = useState(filters.search);

    const submitSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('tracking.index'), { ...filters, search }, { preserveState: true, replace: true });
    };

    const updateFilters = (next: Partial<Filters>) => {
        router.get(route('tracking.index'), { ...filters, ...next }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Delivery tracking" />
            <main className="mx-auto w-full max-w-7xl space-y-8 p-4 md:p-8">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div><p className="text-sm font-medium text-primary">Dispatch operations</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Delivery tracking</h1><p className="mt-2 text-muted-foreground">Follow order status, assigned riders, and delivery addresses.</p></div>
                    <Button asChild variant="outline"><Link href={route('food-orders.index')}><ClipboardList /> All orders</Link></Button>
                </header>

                {success && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{success}</p>}

                <section className="grid gap-4 sm:grid-cols-3">
                    <SummaryCard icon={<Bike className="size-5" />} label="Active deliveries" value={summary.active} />
                    <SummaryCard icon={<MapPin className="size-5" />} label="Need a rider" value={summary.unassigned} />
                    <SummaryCard icon={<CheckCircle2 className="size-5" />} label="Delivered today" value={summary.deliveredToday} />
                </section>

                <Card>
                    <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div><CardTitle className="text-lg">Dispatch board</CardTitle><CardDescription>Change a status to update it in the database. GPS coordinates are not collected by this system.</CardDescription></div>
                        <form onSubmit={submitSearch} className="flex gap-2">
                            <Input aria-label="Search dispatches" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Order, customer, restaurant, rider" className="w-full sm:w-64" />
                            <Button type="submit" variant="outline" aria-label="Search"><Search /></Button>
                        </form>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-2" aria-label="Filter by delivery status">
                                {[
                                    { value: 'active', label: 'Active' },
                                    { value: 'in_transit', label: 'In transit' },
                                    { value: 'all', label: 'All orders' },
                                    ...statuses.map((status) => ({ value: status, label: statusLabels[status] ?? status })),
                                ].map((item) => (
                                    <Button key={item.value} type="button" size="sm" variant={filters.status === item.value ? 'default' : 'outline'} onClick={() => updateFilters({ status: item.value })}>{item.label}</Button>
                                ))}
                            </div>
                            <p className="text-sm text-muted-foreground">{orders.total} matching dispatches</p>
                        </div>

                        {orders.data.length === 0 ? (
                            <div className="rounded-lg border border-dashed px-6 py-14 text-center">
                                <Package className="mx-auto size-9 text-muted-foreground" />
                                <h2 className="mt-3 font-medium">No dispatches found</h2>
                                <p className="mt-1 text-sm text-muted-foreground">Try another status filter or create a food order to get started.</p>
                                <Button asChild className="mt-4"><Link href={route('food-orders.create')}>Create order</Link></Button>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1100px] text-left text-sm">
                                    <thead><tr className="border-b text-xs font-medium uppercase tracking-wide text-muted-foreground"><th className="px-3 py-3">Dispatch</th><th className="px-3 py-3">Customer / address</th><th className="px-3 py-3">Restaurant</th><th className="px-3 py-3">Rider</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Update status</th></tr></thead>
                                    <tbody>{orders.data.map((order) => <TrackingOrderRow key={order.id} order={order} filters={filters} statuses={statuses} />)}</tbody>
                                </table>
                            </div>
                        )}
                        {orders.last_page > 1 && <Pagination page={orders} />}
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
    return <nav aria-label="Dispatch pagination" className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">{page.links.map((link, index) => link.url ? <Button key={index} asChild variant={link.active ? 'default' : 'outline'} size="sm"><Link href={link.url}>{label(link.label)}</Link></Button> : <Button key={index} variant="outline" size="sm" disabled>{label(link.label)}</Button>)}</nav>;
}

function label(value: string) {
    return value.replace(/<[^>]*>/g, '').replaceAll('&laquo;', '‹').replaceAll('&raquo;', '›');
}
