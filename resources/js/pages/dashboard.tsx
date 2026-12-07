import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Bike, CheckCircle2, ClipboardList, Clock3, MapPin, Package, TrendingUp } from 'lucide-react';

type DashboardStats = {
    totalOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    pendingOrders: number;
    onDeliveryOrders: number;
    revenue: number | string;
};

type ActivityDay = {
    date: string;
    label: string;
    orders: number;
    delivered: number;
};

type StatusCounts = {
    delivered: number;
    inTransit: number;
    preparing: number;
    pending: number;
    cancelled: number;
};

type RecentOrder = {
    id: number;
    dispatch_id: string;
    total_bill: number | string;
    dispatch_status: string;
    created_at: string;
    customer: { customer_name: string };
    restaurant: { restaurant_name: string };
    items: { menu_item_name: string; quantity: number }[];
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: route('dashboard') }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

const statusColors: Record<keyof StatusCounts, string> = {
    delivered: '#6d28d9',
    inTransit: '#a78bfa',
    preparing: '#f97316',
    pending: '#fbbf24',
    cancelled: '#f43f5e',
};

const statusLabels: Record<keyof StatusCounts, string> = {
    delivered: 'Delivered',
    inTransit: 'In transit',
    preparing: 'Preparing',
    pending: 'Pending / assigned',
    cancelled: 'Cancelled',
};

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === 'delivered') return 'default';
    if (status === 'cancelled') return 'destructive';
    if (status === 'pending') return 'outline';
    return 'secondary';
}

function OrderActivityChart({ activity }: { activity: ActivityDay[] }) {
    const width = 560;
    const height = 120;
    const padding = 12;
    const maxOrders = Math.max(1, ...activity.map((day) => day.orders));
    const point = (value: number, index: number) => ({
        x: padding + (index * (width - padding * 2)) / Math.max(1, activity.length - 1),
        y: height - padding - (value / maxOrders) * (height - padding * 2),
    });
    const ordersPath = activity
        .map((day, index) => {
            const { x, y } = point(day.orders, index);
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');
    const deliveredPath = activity
        .map((day, index) => {
            const { x, y } = point(day.delivered, index);
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');
    const firstPoint = point(activity[0]?.orders ?? 0, 0);
    const lastPoint = point(activity[activity.length - 1]?.orders ?? 0, activity.length - 1);
    const areaPath = `${ordersPath} L ${lastPoint.x} ${height - padding} L ${firstPoint.x} ${height - padding} Z`;

    return (
        <div className="pt-4">
            <div className="text-muted-foreground mb-3 flex justify-end gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                    <i className="size-2 rounded-full bg-violet-600" />
                    Orders
                </span>
                <span className="flex items-center gap-1.5">
                    <i className="size-2 rounded-full bg-violet-300" />
                    Delivered
                </span>
            </div>
            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-36 w-full overflow-visible"
                role="img"
                aria-label="Orders and deliveries over the last seven days"
            >
                <defs>
                    <linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity=".17" />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                    </linearGradient>
                </defs>
                {[0, 1, 2, 3].map((line) => (
                    <line
                        key={line}
                        x1={padding}
                        x2={width - padding}
                        y1={padding + line * ((height - padding * 2) / 3)}
                        y2={padding + line * ((height - padding * 2) / 3)}
                        stroke="#eee8fb"
                        strokeWidth="1"
                    />
                ))}
                <path d={areaPath} fill="url(#activity-fill)" />
                <path d={ordersPath} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                <path d={deliveredPath} fill="none" stroke="#c4b5fd" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                {activity.map((day, index) => {
                    const orders = point(day.orders, index);
                    const delivered = point(day.delivered, index);
                    return (
                        <g key={day.date}>
                            <circle cx={orders.x} cy={orders.y} r="3.5" fill="#7c3aed" stroke="white" strokeWidth="2" />
                            <circle cx={delivered.x} cy={delivered.y} r="2.5" fill="#c4b5fd" />
                        </g>
                    );
                })}
            </svg>
            <div className="text-muted-foreground mt-1 flex justify-between px-1 text-[11px]">
                {activity.map((day) => (
                    <span key={day.date}>{day.label}</span>
                ))}
            </div>
        </div>
    );
}

function StatusBreakdown({ counts, total }: { counts: StatusCounts; total: number }) {
    const keys = Object.keys(counts) as (keyof StatusCounts)[];
    const circumference = 2 * Math.PI * 45;
    let offset = 0;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
            <div className="relative size-32 shrink-0">
                <svg viewBox="0 0 112 112" className="size-full -rotate-90" role="img" aria-label={`${total} total orders by status`}>
                    <circle cx="56" cy="56" r="45" fill="none" stroke="#f1edfa" strokeWidth="15" />
                    {keys.map((key) => {
                        const value = counts[key];
                        const dash = total > 0 ? (value / total) * circumference : 0;
                        const circle = (
                            <circle
                                key={key}
                                cx="56"
                                cy="56"
                                r="45"
                                fill="none"
                                stroke={statusColors[key]}
                                strokeWidth="15"
                                strokeDasharray={`${dash} ${circumference - dash}`}
                                strokeDashoffset={-offset}
                            />
                        );
                        offset += dash;
                        return circle;
                    })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-semibold">{total}</span>
                    <span className="text-muted-foreground text-[10px]">orders</span>
                </div>
            </div>
            <div className="w-full space-y-3">
                {keys.map((key) => (
                    <div key={key} className="flex items-center gap-2 text-xs">
                        <i className="size-2 shrink-0 rounded-full" style={{ backgroundColor: statusColors[key] }} />
                        <span className="text-muted-foreground min-w-0 flex-1">{statusLabels[key]}</span>
                        <span className="font-medium tabular-nums">
                            {total ? Math.round((counts[key] / total) * 100) : 0}% · {counts[key]}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Dashboard({
    stats,
    recentOrders,
    activity,
    statusCounts,
}: {
    stats: DashboardStats;
    recentOrders: RecentOrder[];
    activity: ActivityDay[];
    statusCounts: StatusCounts;
}) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />

            <main className="mx-auto w-full max-w-[1600px] space-y-5 p-4 md:p-6 xl:p-7">
                <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-violet-100 via-purple-100 to-violet-200 px-6 py-6 sm:px-8">
                    <div className="pointer-events-none absolute -top-20 -right-4 -z-10 size-64 rounded-full border-[18px] border-white/30 sm:right-6 sm:size-80" />
                    <div className="pointer-events-none absolute top-1/2 right-14 -z-10 hidden size-48 -translate-y-1/2 rounded-full border-[18px] border-white/30 sm:block" />
                    <div className="relative max-w-xl">
                        <p className="text-[11px] font-semibold tracking-[0.18em] text-violet-700 uppercase">Platform overview</p>
                        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-violet-950">Dashboard</h1>
                        <p className="mt-2 text-sm text-violet-800/80">Welcome back! Here’s what’s happening with your deliveries today.</p>
                    </div>
                    <div className="absolute top-1/2 right-8 hidden -translate-y-1/2 items-center gap-5 text-violet-700 sm:flex">
                        <ClipboardList className="size-6" />
                        <span className="flex size-16 items-center justify-center rounded-full bg-white/80 shadow-sm">
                            <Bike className="size-9" />
                        </span>
                        <MapPin className="size-7 fill-violet-600 text-violet-600" />
                    </div>
                </section>

                <section aria-label="Order summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-start justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-xs">Total orders</p>
                                <p className="mt-1 text-3xl font-semibold tracking-tight">{stats.totalOrders}</p>
                                <Link
                                    href={route('food-orders.index')}
                                    className="text-muted-foreground hover:text-primary mt-2 inline-block text-[11px]"
                                >
                                    All dispatches · View orders
                                </Link>
                            </div>
                            <span className="flex size-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                <Package className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-start justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-xs">Delivered</p>
                                <p className="mt-1 text-3xl font-semibold tracking-tight">{stats.deliveredOrders}</p>
                                <p className="text-muted-foreground mt-2 text-[11px]">Revenue {currency.format(Number(stats.revenue))}</p>
                            </div>
                            <span className="flex size-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                                <CheckCircle2 className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-start justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-xs">Pending</p>
                                <p className="mt-1 text-3xl font-semibold tracking-tight">{stats.pendingOrders}</p>
                                <Link
                                    href={route('food-orders.index')}
                                    className="text-muted-foreground hover:text-primary mt-2 inline-block text-[11px]"
                                >
                                    Pending dispatch · Manage
                                </Link>
                            </div>
                            <span className="flex size-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                                <Clock3 className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-start justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-xs">On delivery</p>
                                <p className="mt-1 text-3xl font-semibold tracking-tight">{stats.onDeliveryOrders}</p>
                                <Link
                                    href={route('food-orders.index')}
                                    className="text-muted-foreground hover:text-primary mt-2 inline-block text-[11px]"
                                >
                                    Picked up · Track orders
                                </Link>
                            </div>
                            <span className="flex size-10 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
                                <Bike className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-4 xl:grid-cols-[1.25fr_0.95fr]">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardHeader className="flex-row items-start justify-between space-y-0 px-5 pt-5 pb-0">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <TrendingUp className="size-4 text-violet-600" />
                                    Order overview
                                </CardTitle>
                                <CardDescription className="mt-1 text-xs">Order activity over the last 7 days</CardDescription>
                            </div>
                            <span className="text-muted-foreground rounded-lg border bg-white px-3 py-1.5 text-xs">Last 7 days</span>
                        </CardHeader>
                        <CardContent className="px-5 pt-1 pb-5">
                            <OrderActivityChart activity={activity} />
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardHeader className="flex-row items-start justify-between space-y-0 px-5 pt-5 pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <MapPin className="size-4 text-violet-600" />
                                    Live delivery tracking
                                </CardTitle>
                                <CardDescription className="mt-1 text-xs">Route preview · GPS not connected</CardDescription>
                            </div>
                            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-medium text-violet-700">Preview</span>
                        </CardHeader>
                        <CardContent className="px-5 pb-5">
                            <div className="relative overflow-hidden rounded-xl bg-violet-50">
                                <svg viewBox="0 0 500 125" className="h-28 w-full" aria-label="Illustrative delivery route">
                                    <path
                                        d="M-20 18 115 47 218 31 320 54 520 18M-10 91 122 73 216 101 334 80 516 110M72 -10 110 136M193 -10 246 135M358 -10 306 140M443 -10 404 138"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="16"
                                    />
                                    <path
                                        d="M-20 18 115 47 218 31 320 54 520 18M-10 91 122 73 216 101 334 80 516 110M72 -10 110 136M193 -10 246 135M358 -10 306 140M443 -10 404 138"
                                        fill="none"
                                        stroke="#e8e0f8"
                                        strokeWidth="2"
                                    />
                                    <path
                                        d="M68 92 C145 82 184 86 244 67 S347 44 414 22"
                                        fill="none"
                                        stroke="#7c3aed"
                                        strokeWidth="4"
                                        strokeDasharray="7 6"
                                        strokeLinecap="round"
                                    />
                                    <circle cx="68" cy="92" r="11" fill="#7c3aed" />
                                    <circle cx="244" cy="67" r="12" fill="white" stroke="#c4b5fd" strokeWidth="5" />
                                    <circle cx="414" cy="22" r="12" fill="#7c3aed" />
                                    <circle cx="68" cy="92" r="4" fill="white" />
                                    <path
                                        d="M414 12c-5.5 0-10 4.5-10 10 0 7 10 16 10 16s10-9 10-16c0-5.5-4.5-10-10-10Zm0 13.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"
                                        fill="white"
                                    />
                                </svg>
                                <span className="text-muted-foreground absolute bottom-2 left-2 rounded bg-white/90 px-2 py-1 text-[9px]">
                                    Illustrative route only
                                </span>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium">
                                        {stats.onDeliveryOrders
                                            ? `${stats.onDeliveryOrders} active ${stats.onDeliveryOrders === 1 ? 'delivery' : 'deliveries'}`
                                            : 'No active deliveries'}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        {stats.onDeliveryOrders ? 'Orders currently out with a rider.' : 'Orders on the road will appear here.'}
                                    </p>
                                </div>
                                <Button
                                    asChild
                                    size="sm"
                                    variant="secondary"
                                    className="shrink-0 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100"
                                >
                                    <Link href={route('food-orders.index')}>
                                        Track orders <ArrowRight />
                                    </Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-4 xl:grid-cols-[1.65fr_0.8fr]">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardHeader className="flex-row items-center justify-between space-y-0 px-5 pt-5 pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ClipboardList className="size-4 text-violet-600" />
                                    Recent orders
                                </CardTitle>
                                <CardDescription className="mt-1 text-xs">The latest dispatches and their status</CardDescription>
                            </div>
                            <Button variant="link" size="sm" asChild className="text-xs text-violet-700">
                                <Link href={route('food-orders.index')}>
                                    View all <ArrowRight />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="px-4 pb-4">
                            {recentOrders.length ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[620px] text-left text-xs">
                                        <thead className="text-muted-foreground bg-violet-50/80 text-[10px] tracking-wide uppercase">
                                            <tr>
                                                <th className="px-3 py-3 font-medium">Dispatch</th>
                                                <th className="px-3 py-3 font-medium">Customer</th>
                                                <th className="px-3 py-3 font-medium">Restaurant</th>
                                                <th className="px-3 py-3 font-medium">Items</th>
                                                <th className="px-3 py-3 font-medium">Total bill</th>
                                                <th className="px-3 py-3 font-medium">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {recentOrders.map((order) => (
                                                <tr key={order.id} className="border-b border-violet-50 last:border-0">
                                                    <td className="px-3 py-3">
                                                        <Link
                                                            href={route('food-orders.show', order.id)}
                                                            className="text-foreground font-medium hover:text-violet-700"
                                                        >
                                                            {order.dispatch_id}
                                                        </Link>
                                                        <p className="text-muted-foreground mt-1 text-[10px]">
                                                            {new Date(order.created_at).toLocaleDateString()}
                                                        </p>
                                                    </td>
                                                    <td className="px-3 py-3">{order.customer.customer_name}</td>
                                                    <td className="px-3 py-3">{order.restaurant.restaurant_name}</td>
                                                    <td className="text-muted-foreground max-w-36 truncate px-3 py-3">
                                                        {order.items.map((item) => `${item.quantity}× ${item.menu_item_name}`).join(', ') || '—'}
                                                    </td>
                                                    <td className="px-3 py-3 font-medium">{currency.format(Number(order.total_bill))}</td>
                                                    <td className="px-3 py-3">
                                                        <Badge
                                                            variant={statusVariant(order.dispatch_status)}
                                                            className="text-[10px] whitespace-nowrap"
                                                        >
                                                            {order.dispatch_status.replaceAll('_', ' ')}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-10 text-center">
                                    <Package className="size-8 text-violet-400" />
                                    <h2 className="mt-3 text-sm font-medium">No food orders yet</h2>
                                    <p className="text-muted-foreground mt-1 text-xs">Create your first order to see delivery activity here.</p>
                                    <Button asChild size="sm" className="mt-4">
                                        <Link href={route('food-orders.create')}>Create order</Link>
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardHeader className="px-5 pt-5 pb-4">
                            <CardTitle className="text-base">Order status</CardTitle>
                            <CardDescription className="mt-1 text-xs">Current dispatch breakdown</CardDescription>
                        </CardHeader>
                        <CardContent className="px-5 pb-5">
                            <StatusBreakdown counts={statusCounts} total={stats.totalOrders} />
                            <Button
                                asChild
                                variant="secondary"
                                className="mt-5 w-full justify-between rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100"
                            >
                                <Link href={route('food-orders.index')}>
                                    Manage orders <ArrowRight />
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </section>

                <footer className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 px-1 pb-1 text-[10px]">
                    <span>FoodDelivery · Order Dispatch System</span>
                    <span className="flex items-center gap-1.5">
                        <i className="size-1.5 rounded-full bg-emerald-500" />
                        Dashboard data updates on page load
                    </span>
                </footer>
            </main>
        </AppLayout>
    );
}
