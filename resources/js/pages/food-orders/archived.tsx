import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Archive, ArrowLeft, ClipboardList } from 'lucide-react';

type FoodOrder = {
    id: number;
    dispatch_id: string;
    dispatch_status: string;
    total_bill: string | number;
    created_at: string;
    deleted_at: string;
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

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Food orders', href: route('food-orders.index') },
    { title: 'Archived orders', href: route('food-orders.archived') },
];

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const paginationLabel = (label: string) =>
    label.replace(/<[^>]*>/g, '').replaceAll('&laquo;', '‹').replaceAll('&raquo;', '›');

export default function ArchivedFoodOrders({ archivedOrders }: { archivedOrders: FoodOrderPage }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Archived food orders" />

            <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Button variant="ghost" size="sm" asChild className="-ml-3 text-muted-foreground">
                            <Link href={route('food-orders.index')}>
                                <ArrowLeft />
                                Back to food orders
                            </Link>
                        </Button>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Archived orders</h1>
                        <p className="mt-2 text-muted-foreground">
                            Archived orders are kept here and are no longer included in your active orders.
                        </p>
                    </div>
                    <Badge variant="secondary" className="w-fit gap-2 px-3 py-1.5">
                        <Archive className="size-4" />
                        {archivedOrders.total} archived
                    </Badge>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Archive</CardTitle>
                        <CardDescription>Order details and when each order was archived.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {archivedOrders.data.length === 0 ? (
                            <div className="flex flex-col items-center rounded-lg border border-dashed px-6 py-16 text-center">
                                <span className="flex size-12 items-center justify-center rounded-full bg-muted">
                                    <ClipboardList className="size-6 text-muted-foreground" />
                                </span>
                                <h2 className="mt-4 font-medium">No archived orders</h2>
                                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                    Orders you archive will appear here.
                                </p>
                                <Button asChild variant="outline" className="mt-5">
                                    <Link href={route('food-orders.index')}>View active orders</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] text-left text-sm">
                                    <thead>
                                        <tr className="border-b text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            <th className="px-3 py-3">Dispatch</th>
                                            <th className="px-3 py-3">Customer</th>
                                            <th className="px-3 py-3">Restaurant & items</th>
                                            <th className="px-3 py-3">Rider</th>
                                            <th className="px-3 py-3">Total</th>
                                            <th className="px-3 py-3">Status</th>
                                            <th className="px-3 py-3">Archived</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {archivedOrders.data.map((order) => (
                                            <tr key={order.id} className="border-b last:border-0">
                                                <td className="px-3 py-4">
                                                    <p className="font-medium">{order.dispatch_id}</p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Placed {new Date(order.created_at).toLocaleDateString()}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-4">{order.customer.customer_name}</td>
                                                <td className="px-3 py-4">
                                                    <p className="font-medium">{order.restaurant.restaurant_name}</p>
                                                    <p className="mt-1 max-w-sm truncate text-xs text-muted-foreground">
                                                        {order.items.map((item) => `${item.quantity}× ${item.menu_item_name}`).join(', ')}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-4">{order.rider?.rider_name ?? 'Unassigned'}</td>
                                                <td className="px-3 py-4 font-medium">{currency.format(Number(order.total_bill))}</td>
                                                <td className="px-3 py-4">
                                                    <Badge variant="outline">{order.dispatch_status.replaceAll('_', ' ')}</Badge>
                                                </td>
                                                <td className="px-3 py-4 text-muted-foreground">
                                                    {new Date(order.deleted_at).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {archivedOrders.last_page > 1 && (
                            <nav aria-label="Archived orders pagination" className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
                                {archivedOrders.links.map((link, index) =>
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
