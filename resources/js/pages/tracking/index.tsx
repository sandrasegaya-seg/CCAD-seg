import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Bike, MapPin, Package } from 'lucide-react';

type TrackedOrder = {
    id: number;
    dispatch_id: string;
    dispatch_status: string;
    created_at: string;
    customer: { customer_name: string };
    restaurant: { restaurant_name: string };
    rider: { rider_name: string } | null;
};

type PaginationLink = { url: string | null; label: string; active: boolean };
type TrackedOrderPage = {
    data: TrackedOrder[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

type TrackingStatusCounts = {
    pending: number;
    preparing: number;
    onTheWay: number;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Tracking', href: route('tracking.index') }];
const paginationLabel = (label: string) =>
    label
        .replace(/<[^>]*>/g, '')
        .replaceAll('&laquo;', '‹')
        .replaceAll('&raquo;', '›');

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === 'cancelled') return 'destructive';
    if (status === 'pending') return 'outline';
    return 'secondary';
}

export default function TrackingIndex({ foodOrders, statusCounts }: { foodOrders: TrackedOrderPage; statusCounts: TrackingStatusCounts }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tracking" />

            <main className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-6 xl:p-7">
                <div>
                    <p className="text-primary text-sm font-medium">Delivery operations</p>
                    <h1 className="mt-1 text-3xl font-semibold tracking-tight">Tracking</h1>
                    <p className="text-muted-foreground mt-2">Follow active dispatches and see their assigned riders.</p>
                </div>

                <section aria-label="Delivery summary" className="grid gap-3 sm:grid-cols-3">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                <Package className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Active dispatches</p>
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
                                <p className="text-muted-foreground text-sm">Pending / preparing</p>
                                <p className="text-2xl font-semibold">{statusCounts.pending + statusCounts.preparing}</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                                <Bike className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">On the way</p>
                                <p className="text-2xl font-semibold">{statusCounts.onTheWay}</p>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                    <CardHeader className="flex-row items-start justify-between space-y-0 px-5 pt-5 pb-3">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <MapPin className="text-primary size-4" />
                                Delivery route preview
                            </CardTitle>
                            <CardDescription className="mt-1 text-xs">Illustration only · GPS location is not connected</CardDescription>
                        </div>
                        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-medium text-violet-700">Preview</span>
                    </CardHeader>
                    <CardContent>
                        <div className="relative overflow-hidden rounded-xl bg-violet-50">
                            <svg viewBox="0 0 900 190" className="h-44 w-full" role="img" aria-label="Illustrative map route, not live GPS data">
                                <path
                                    d="M-20 24 170 63 330 38 478 76 682 37 930 68M-20 142 175 116 340 153 505 124 697 158 930 123M120-20 169 213M318-20 369 210M520-20 474 210M740-20 695 210"
                                    fill="none"
                                    stroke="white"
                                    strokeWidth="22"
                                />
                                <path
                                    d="M-20 24 170 63 330 38 478 76 682 37 930 68M-20 142 175 116 340 153 505 124 697 158 930 123M120-20 169 213M318-20 369 210M520-20 474 210M740-20 695 210"
                                    fill="none"
                                    stroke="#e8e0f8"
                                    strokeWidth="2"
                                />
                                <path
                                    d="M110 135 C240 126 300 139 405 103 S594 79 767 43"
                                    fill="none"
                                    stroke="#7c3aed"
                                    strokeWidth="5"
                                    strokeDasharray="9 8"
                                    strokeLinecap="round"
                                />
                                <circle cx="110" cy="135" r="13" fill="#7c3aed" />
                                <circle cx="405" cy="103" r="15" fill="white" stroke="#c4b5fd" strokeWidth="6" />
                                <circle cx="767" cy="43" r="13" fill="#7c3aed" />
                            </svg>
                            <span className="text-muted-foreground absolute bottom-3 left-3 rounded bg-white/90 px-2.5 py-1.5 text-[10px]">
                                Route artwork is not a rider location
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                    <CardHeader className="px-5 pt-5 pb-3">
                        <CardTitle className="text-base">Active deliveries</CardTitle>
                        <CardDescription className="text-xs">Orders that have not yet been delivered or cancelled.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {foodOrders.data.length === 0 ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
                                <MapPin className="size-8 text-violet-400" />
                                <h2 className="mt-4 font-medium">No active deliveries</h2>
                                <p className="text-muted-foreground mt-1 max-w-sm text-sm">New active orders will appear here.</p>
                                <Button asChild className="mt-5">
                                    <Link href={route('food-orders.create')}>Create an order</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-left text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b bg-violet-50/80 text-[10px] font-medium tracking-wide uppercase">
                                            <th className="px-3 py-3">Dispatch</th>
                                            <th className="px-3 py-3">Customer</th>
                                            <th className="px-3 py-3">Restaurant</th>
                                            <th className="px-3 py-3">Rider</th>
                                            <th className="px-3 py-3">Status</th>
                                            <th className="px-3 py-3 text-right">Order</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {foodOrders.data.map((order) => (
                                            <tr key={order.id} className="border-b last:border-0">
                                                <td className="px-3 py-4">
                                                    <span className="font-medium">{order.dispatch_id}</span>
                                                    <p className="text-muted-foreground mt-1 text-xs">
                                                        {new Date(order.created_at).toLocaleDateString()}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-4">{order.customer.customer_name}</td>
                                                <td className="px-3 py-4">{order.restaurant.restaurant_name}</td>
                                                <td className="px-3 py-4">{order.rider?.rider_name ?? 'Unassigned'}</td>
                                                <td className="px-3 py-4">
                                                    <Badge variant={statusVariant(order.dispatch_status)}>
                                                        {order.dispatch_status.replaceAll('_', ' ')}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-4 text-right">
                                                    <Button variant="link" size="sm" asChild>
                                                        <Link href={route('food-orders.show', order.id)}>
                                                            View <ArrowRight />
                                                        </Link>
                                                    </Button>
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
