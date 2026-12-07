import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Archive, ArchiveRestore, ArrowDown, ArrowUpRight, ClipboardList, Eye, Pencil, Plus } from 'lucide-react';

type FoodOrder = {
    id: number;
    dispatch_id: string;
    dispatch_status: string;
    total_bill: string | number;
    created_at: string;
    customer: { customer_name: string };
    restaurant: { restaurant_name: string };
    rider: { rider_name: string } | null;
    items: { id: number; menu_item_name: string; quantity: number }[];
};

type PaginationLink = { url: string | null; label: string; active: boolean };
type FoodOrderPage = {
    data: FoodOrder[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Food orders', href: route('food-orders.index') }];

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const paginationLabel = (label: string) =>
    label
        .replace(/<[^>]*>/g, '')
        .replaceAll('&laquo;', '‹')
        .replaceAll('&raquo;', '›');

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === 'delivered') return 'default';
    if (status === 'cancelled') return 'destructive';
    if (status === 'pending') return 'outline';
    return 'secondary';
}

export default function FoodOrdersIndex({
    foodOrders,
    archived = false,
    success,
}: {
    foodOrders: FoodOrderPage;
    archived?: boolean;
    success?: string;
}) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={archived ? 'Archived food orders' : 'Food orders'} />

            <main className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-6 xl:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-primary text-sm font-medium">Order management</p>
                        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{archived ? 'Archived food orders' : 'Food orders'}</h1>
                        <p className="text-muted-foreground mt-2">
                            {archived
                                ? 'Archived orders are hidden from active dispatches and can be restored.'
                                : 'Track customer orders and their delivery progress.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href={archived ? route('food-orders.index') : route('food-orders.index', { archived: 1 })}>
                                {archived ? <ClipboardList /> : <Archive />}
                                {archived ? 'Active orders' : 'Archived orders'}
                            </Link>
                        </Button>
                        {!archived && (
                            <Button asChild>
                                <Link href={route('food-orders.create')}>
                                    <Plus />
                                    Create order
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {success && (
                    <div
                        role="status"
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
                    >
                        {success}
                    </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                <ClipboardList className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Total orders</p>
                                <p className="text-2xl font-semibold">{foodOrders.total}</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                                <ArrowUpRight className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Current page</p>
                                <p className="text-2xl font-semibold">
                                    {foodOrders.current_page}{' '}
                                    <span className="text-muted-foreground text-base font-normal">of {foodOrders.last_page}</span>
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
                                <ArrowDown className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Showing</p>
                                <p className="text-2xl font-semibold">
                                    {foodOrders.from ?? 0}–{foodOrders.to ?? 0}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                    <CardHeader className="px-5 pt-5 pb-3">
                        <CardTitle className="text-base">{archived ? 'Archived orders' : 'Recent orders'}</CardTitle>
                        <CardDescription className="text-xs">Order details, items, and dispatch status.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {foodOrders.data.length === 0 ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
                                <span className="bg-muted flex size-12 items-center justify-center rounded-full">
                                    <ClipboardList className="text-muted-foreground size-6" />
                                </span>
                                <h2 className="mt-4 font-medium">{archived ? 'No archived orders' : 'No food orders yet'}</h2>
                                <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                                    {archived
                                        ? 'Orders you archive will appear here, where you can restore them.'
                                        : 'Create your first order to start tracking deliveries.'}
                                </p>
                                {!archived && (
                                    <Button asChild className="mt-5">
                                        <Link href={route('food-orders.create')}>
                                            <Plus /> Create order
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[950px] text-left text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b bg-violet-50/80 text-[10px] font-medium tracking-wide uppercase">
                                            <th className="px-3 py-3">Dispatch</th>
                                            <th className="px-3 py-3">Customer</th>
                                            <th className="px-3 py-3">Restaurant & items</th>
                                            <th className="px-3 py-3">Rider</th>
                                            <th className="px-3 py-3">Total</th>
                                            <th className="px-3 py-3">Status</th>
                                            <th className="px-3 py-3">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {foodOrders.data.map((order) => (
                                            <tr key={order.id} className="border-b last:border-0">
                                                <td className="px-3 py-4">
                                                    <p className="font-medium">{order.dispatch_id}</p>
                                                    <p className="text-muted-foreground mt-1 text-xs">
                                                        {new Date(order.created_at).toLocaleDateString()}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-4">{order.customer.customer_name}</td>
                                                <td className="px-3 py-4">
                                                    <p className="font-medium">{order.restaurant.restaurant_name}</p>
                                                    <p className="text-muted-foreground mt-1 max-w-sm truncate text-xs">
                                                        {order.items.map((item) => `${item.quantity}× ${item.menu_item_name}`).join(', ')}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-4">{order.rider?.rider_name ?? 'Unassigned'}</td>
                                                <td className="px-3 py-4 font-medium">{currency.format(Number(order.total_bill))}</td>
                                                <td className="px-3 py-4">
                                                    <Badge variant={statusVariant(order.dispatch_status)}>
                                                        {order.dispatch_status.replaceAll('_', ' ')}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-4">
                                                    <div className="flex items-center gap-1">
                                                        <Button asChild size="icon" variant="ghost" aria-label={`Show ${order.dispatch_id}`}>
                                                            <Link href={route('food-orders.show', order.id)}>
                                                                <Eye />
                                                            </Link>
                                                        </Button>
                                                        {archived ? (
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                aria-label={`Restore ${order.dispatch_id}`}
                                                                onClick={() =>
                                                                    router.patch(route('food-orders.restore', order.id), {}, { preserveScroll: true })
                                                                }
                                                            >
                                                                <ArchiveRestore />
                                                            </Button>
                                                        ) : (
                                                            <>
                                                                <Button asChild size="icon" variant="ghost" aria-label={`Edit ${order.dispatch_id}`}>
                                                                    <Link href={route('food-orders.edit', order.id)}>
                                                                        <Pencil />
                                                                    </Link>
                                                                </Button>
                                                                <Button
                                                                    size="icon"
                                                                    variant="ghost"
                                                                    aria-label={`Archive ${order.dispatch_id}`}
                                                                    className="text-destructive hover:text-destructive"
                                                                    onClick={() => {
                                                                        if (
                                                                            window.confirm(
                                                                                `Archive order ${order.dispatch_id}? You can restore it later from Archived Orders.`,
                                                                            )
                                                                        ) {
                                                                            router.patch(
                                                                                route('food-orders.archive', order.id),
                                                                                {},
                                                                                { preserveScroll: true },
                                                                            );
                                                                        }
                                                                    }}
                                                                >
                                                                    <Archive />
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {foodOrders.last_page > 1 && (
                            <nav aria-label="Pagination" className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
                                {foodOrders.links.map((link, index) =>
                                    link.url ? (
                                        <Button key={index} asChild variant={link.active ? 'default' : 'outline'} size="sm">
                                            <Link href={link.url}>{paginationLabel(link.label)}</Link>
                                        </Button>
                                    ) : (
                                        <Button key={index} variant="outline" size="sm" disabled>
                                            <span>{paginationLabel(link.label)}</span>
                                        </Button>
                                    ),
                                )}
                            </nav>
                        )}
                    </CardContent>
                </Card>
            </main>
        </AppLayout>
    );
}
