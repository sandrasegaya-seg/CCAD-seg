import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    Archive,
    ArrowRight,
    Bell,
    Bike,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ClipboardList,
    Clock3,
    Eye,
    Home,
    LogOut,
    MapPin,
    MoreHorizontal,
    Package,
    Pencil,
    Plus,
    Search,
    Settings,
    Store,
    TrendingUp,
    Users,
    Utensils,
    type LucideIcon,
} from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type DashboardStats = {
    totalOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    pendingOrders: number;
    onDeliveryOrders: number;
    revenue: number | string;
};

type RecentOrder = {
    id: number;
    dispatch_id: string;
    total_bill: number | string;
    dispatch_status: string;
    created_at: string;
    customer: { customer_name: string };
    restaurant: { restaurant_name: string };
    items: { menu_item_name: string }[];
};

type WeeklyOrder = {
    day: string;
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

type LiveDelivery = {
    dispatch_id: string;
    dispatch_status: string;
    customer: { customer_name: string };
    rider: { rider_name: string } | null;
} | null;

type DashboardProps = {
    stats: DashboardStats;
    recentOrders: RecentOrder[];
    weeklyOrders: WeeklyOrder[];
    statusCounts: StatusCounts;
    liveDelivery: LiveDelivery;
};

type NavigationItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    active?: boolean;
};

const navigationItems: NavigationItem[] = [
    { title: 'Dashboard', href: route('dashboard'), icon: Home, active: true },
    { title: 'Food Orders', href: route('food-orders.index'), icon: ClipboardList },
    { title: 'Riders', href: route('riders.index'), icon: Bike },
    { title: 'Restaurants', href: route('restaurants.index'), icon: Store },
    { title: 'Customers', href: route('customers.index'), icon: Users },
    { title: 'Tracking', href: route('tracking.index'), icon: MapPin },
];

const statusPresentation: Record<string, { label: string; className: string }> = {
    assigned: { label: 'Assigned', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    pending: { label: 'Pending', className: 'bg-pink-50 text-pink-700 ring-pink-200' },
    preparing: { label: 'Preparing', className: 'bg-orange-50 text-orange-700 ring-orange-200' },
    picked_up: { label: 'In transit', className: 'bg-blue-50 text-blue-700 ring-blue-200' },
    out_for_delivery: { label: 'In transit', className: 'bg-blue-50 text-blue-700 ring-blue-200' },
    delivered: { label: 'Delivered', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
    cancelled: { label: 'Cancelled', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

const currency = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 2,
});

function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

function chartPoint(value: number, index: number, count: number, max: number): { x: number; y: number } {
    return {
        x: 42 + (index * 496) / Math.max(count - 1, 1),
        y: 126 - (value / max) * 92,
    };
}

function MetricCard({
    title,
    value,
    detail,
    icon: Icon,
    tone,
    href,
}: {
    title: string;
    value: string | number;
    detail: string;
    icon: LucideIcon;
    tone: 'violet' | 'green' | 'orange' | 'pink';
    href: string;
}) {
    const tones = {
        violet: 'bg-violet-100 text-violet-700',
        green: 'bg-emerald-100 text-emerald-700',
        orange: 'bg-orange-100 text-orange-700',
        pink: 'bg-pink-100 text-pink-700',
    };

    return (
        <Link
            href={href}
            className="block rounded-2xl border border-violet-100 bg-white p-3.5 shadow-[0_8px_24px_rgba(74,38,148,0.06)] transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-[0_12px_28px_rgba(74,38,148,0.12)] focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none sm:p-4 xl:p-5"
        >
            <div className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-xs font-medium text-slate-500 md:whitespace-nowrap">{title}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{value}</p>
                </div>
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-2xl ${tones[tone]} sm:size-10`}>
                    <Icon className="size-4.5" aria-hidden="true" />
                </span>
            </div>
            <p className="mt-3 text-[11px] leading-4 text-slate-500">{detail}</p>
        </Link>
    );
}

function OrderChart({ weeklyOrders }: { weeklyOrders: WeeklyOrder[] }) {
    const max = Math.max(1, ...weeklyOrders.flatMap((day) => [day.orders, day.delivered]));
    const orderPoints = weeklyOrders.map((day, index) => chartPoint(day.orders, index, weeklyOrders.length, max));
    const deliveredPoints = weeklyOrders.map((day, index) => chartPoint(day.delivered, index, weeklyOrders.length, max));
    const orderPath = orderPoints.map(({ x, y }) => `${x},${y}`).join(' ');
    const deliveredPath = deliveredPoints.map(({ x, y }) => `${x},${y}`).join(' ');
    const areaPath = orderPoints.length
        ? `M ${orderPoints[0].x} 138 L ${orderPoints.map(({ x, y }) => `${x} ${y}`).join(' L ')} L ${orderPoints[orderPoints.length - 1].x} 138 Z`
        : '';

    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                        <Activity className="size-4 text-violet-700" aria-hidden="true" />
                        Order overview
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">Order activity over the last 7 days</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-violet-100 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600">
                    Last 7 days
                    <ChevronDown className="size-3.5" aria-hidden="true" />
                </span>
            </div>
            <div className="flex justify-end gap-4 pb-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-violet-700" />
                    Orders
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-violet-300" />
                    Delivered
                </span>
            </div>
            <div className="min-w-[420px]">
                <svg
                    className="h-36 w-full overflow-visible"
                    viewBox="0 0 560 150"
                    role="img"
                    aria-label="Orders and delivered orders during the last seven days"
                    preserveAspectRatio="none"
                >
                    <defs>
                        <linearGradient id="orders-fill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.14" />
                            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    {[34, 65, 96, 127].map((y) => (
                        <line key={y} x1="40" x2="544" y1={y} y2={y} stroke="#eee8f8" strokeWidth="1" />
                    ))}
                    <path d={areaPath} fill="url(#orders-fill)" />
                    <polyline points={orderPath} fill="none" stroke="#6d28d9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                    <polyline points={deliveredPath} fill="none" stroke="#c4b5fd" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                    {orderPoints.map(({ x, y }, index) => (
                        <circle key={`orders-${index}`} cx={x} cy={y} r="3.5" fill="#6d28d9" />
                    ))}
                    {deliveredPoints.map(({ x, y }, index) => (
                        <circle key={`delivered-${index}`} cx={x} cy={y} r="3" fill="#a78bfa" />
                    ))}
                </svg>
                <div className="mt-1 grid grid-cols-7 text-center text-[11px] text-slate-500">
                    {weeklyOrders.map((day, index) => (
                        <span key={`${day.day}-${index}`}>{day.day}</span>
                    ))}
                </div>
            </div>
        </div>
    );
}

function TrackingPreview({ delivery }: { delivery: LiveDelivery }) {
    return (
        <section className="rounded-2xl border border-violet-100 bg-white p-4 shadow-[0_8px_24px_rgba(74,38,148,0.06)] sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                        <MapPin className="size-4 text-violet-700" aria-hidden="true" />
                        Live delivery tracking
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">Route preview · GPS not connected</p>
                </div>
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700">Preview</span>
            </div>

            <div className="relative mt-4 h-32 overflow-hidden rounded-xl border border-violet-100 bg-[#f2effa]">
                <svg viewBox="0 0 480 150" className="absolute inset-0 size-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
                    <rect width="480" height="150" fill="#f3effb" />
                    <path d="M-20 22 500 118M-18 106 470 24M72-20 156 180M250-20 332 178M390-20 300 180" stroke="#fff" strokeWidth="17" />
                    <path d="M-20 22 500 118M-18 106 470 24M72-20 156 180M250-20 332 178M390-20 300 180" stroke="#e4dcf2" strokeWidth="1.5" />
                    <path
                        d="M68 112C136 90 186 102 232 78s96-24 166-51"
                        fill="none"
                        stroke="#7c3aed"
                        strokeDasharray="5 6"
                        strokeLinecap="round"
                        strokeWidth="4"
                    />
                    <circle cx="68" cy="112" r="13" fill="#6d28d9" />
                    <path d="M68 104v16m-7-8h14" stroke="#fff" strokeLinecap="round" strokeWidth="2" />
                    <circle cx="398" cy="27" r="13" fill="#6d28d9" />
                    <path
                        d="M398 18c-4.1 0-7.5 3.2-7.5 7.3 0 5.2 7.5 12 7.5 12s7.5-6.8 7.5-12c0-4.1-3.4-7.3-7.5-7.3Zm0 10a2.7 2.7 0 1 1 0-5.4 2.7 2.7 0 0 1 0 5.4Z"
                        fill="#fff"
                    />
                    <circle cx="232" cy="78" r="20" fill="#7c3aed" fillOpacity="0.12" />
                    <circle cx="232" cy="78" r="12" fill="#fff" />
                    <path d="m225 80 4-5 4 3 6-7" fill="none" stroke="#6d28d9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
                <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-[10px] text-slate-500 shadow-sm">
                    Illustrative route only
                </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
                {delivery ? (
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                            {delivery.rider?.rider_name ?? 'Rider assigned'} · {delivery.dispatch_id}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">Delivery for {delivery.customer.customer_name}</p>
                    </div>
                ) : (
                    <div>
                        <p className="text-sm font-semibold text-slate-900">No active deliveries</p>
                        <p className="mt-0.5 text-xs text-slate-500">Orders on the road will appear here.</p>
                    </div>
                )}
                <Link
                    href={route('tracking.index')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                >
                    Track deliveries <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}

export default function Dashboard({ stats, recentOrders, weeklyOrders, statusCounts, liveDelivery }: DashboardProps) {
    const { auth } = usePage<SharedData>().props;
    const [search, setSearch] = useState('');
    const name = auth.user.name.trim().split(/\s+/)[0] || 'there';

    const filteredOrders = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return recentOrders;

        return recentOrders.filter((order) =>
            [
                order.dispatch_id,
                order.customer.customer_name,
                order.restaurant.restaurant_name,
                ...order.items.map((item) => item.menu_item_name),
                order.dispatch_status,
            ]
                .join(' ')
                .toLowerCase()
                .includes(query),
        );
    }, [recentOrders, search]);

    const segments = [
        { label: 'Delivered', count: statusCounts.delivered, color: '#6d28d9', status: 'delivered' },
        { label: 'In transit', count: statusCounts.inTransit, color: '#a78bfa', status: 'in_transit' },
        { label: 'Preparing', count: statusCounts.preparing, color: '#f97316', status: 'preparing' },
        { label: 'Pending', count: statusCounts.pending, color: '#fbbf24', status: 'pending' },
        ...(statusCounts.cancelled > 0
            ? [{ label: 'Cancelled', count: statusCounts.cancelled, color: '#94a3b8', status: 'cancelled' }]
            : []),
    ];
    const chartTotal = segments.reduce((total, segment) => total + segment.count, 0);
    let chartOffset = 0;
    const donutGradient =
        chartTotal === 0
            ? '#ede9f4 0% 100%'
            : segments
                  .map((segment) => {
                      const start = chartOffset;
                      chartOffset += (segment.count / chartTotal) * 100;
                      return `${segment.color} ${start}% ${chartOffset}%`;
                  })
                  .join(', ');
    const donutStyle: CSSProperties = { background: `conic-gradient(${donutGradient})` };

    return (
        <div className="min-h-screen bg-[#f7f5fc] text-slate-900">
            <Head title="Dashboard" />

            <div className="mx-auto flex min-h-screen max-w-[1800px]">
                <aside className="hidden w-44 shrink-0 flex-col border-r border-violet-100 bg-white md:flex xl:w-56">
                    <Link href={route('dashboard')} className="flex h-[92px] items-center gap-2 px-3 xl:gap-3 xl:px-6">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 xl:size-12">
                            <Bike className="size-7" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate text-[15px] font-extrabold tracking-tight text-violet-950 xl:text-lg">FoodDelivery</span>
                            <span className="block text-[10px] font-medium text-slate-500">Order · Dispatch · Deliver</span>
                        </span>
                    </Link>

                    <nav aria-label="Main navigation" className="space-y-1 px-3 py-3">
                        {navigationItems.map(({ title, href, icon: Icon, active }) => {
                            const className = `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                                active
                                    ? 'bg-violet-700 text-white shadow-[0_6px_14px_rgba(109,40,217,0.22)]'
                                    : 'text-slate-600 hover:bg-violet-50 hover:text-violet-800'
                            }`;
                            const content = (
                                <>
                                    <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                                    <span className="flex-1 text-left">{title}</span>
                                </>
                            );

                            return (
                                <Link key={title} href={href} aria-current={active ? 'page' : undefined} className={className}>
                                    {content}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="mx-5 my-3 border-t border-violet-100" />

                    <div className="mt-auto space-y-3 px-3 pb-5">
                        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100 via-fuchsia-50 to-orange-50 p-4">
                            <p className="text-sm leading-tight font-bold text-violet-950">
                                Good Food,
                                <br />
                                Good Mood! 💜
                            </p>
                            <p className="mt-1 text-xs text-violet-700">Make every delivery count.</p>
                            <div className="mt-3 flex items-end justify-between">
                                <span className="text-4xl" aria-hidden="true">
                                    🍔
                                </span>
                                <span className="text-3xl" aria-hidden="true">
                                    🥤
                                </span>
                            </div>
                        </div>
                        <Link
                            href={route('profile.edit')}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-violet-50 hover:text-violet-800"
                        >
                            <Settings className="size-[18px]" aria-hidden="true" />
                            Settings
                        </Link>
                        <button
                            type="button"
                            onClick={() => router.post(route('logout'))}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
                        >
                            <LogOut className="size-[18px]" aria-hidden="true" />
                            Logout
                        </button>
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="flex h-[68px] items-center gap-3 border-b border-violet-100 bg-white/90 px-4 sm:px-6">
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                router.get(route('tracking.index'), { search: search.trim(), status: 'all' });
                            }}
                            className="relative w-full max-w-[440px]"
                        >
                            <label className="relative block">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-violet-500" aria-hidden="true" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search orders, customers, restaurants..."
                                    aria-label="Search orders, customers, restaurants, and riders"
                                    className="h-10 w-full rounded-xl border border-violet-100 bg-[#fbfaff] pr-11 pl-9 text-sm text-slate-700 transition outline-none placeholder:text-slate-400 focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
                                />
                            </label>
                            <button
                                type="submit"
                                aria-label="Search all dispatches"
                                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-violet-600 hover:bg-violet-100 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none"
                            >
                                <ArrowRight className="size-4" aria-hidden="true" />
                            </button>
                        </form>
                        <div className="ml-auto flex items-center gap-2 sm:gap-4">
                            <Link
                                href={route('food-orders.index')}
                                className="relative rounded-xl p-2 text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
                                aria-label={`View food orders, ${stats.pendingOrders} pending`}
                            >
                                <Bell className="size-5" aria-hidden="true" />
                                {stats.pendingOrders > 0 && (
                                    <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-pink-600 text-[9px] font-bold text-white">
                                        {stats.pendingOrders > 9 ? '9+' : stats.pendingOrders}
                                    </span>
                                )}
                            </Link>
                            <Link href={route('profile.edit')} className="flex items-center gap-2 rounded-xl py-1 pr-1 transition hover:bg-violet-50">
                                <Avatar className="size-9 border border-violet-100">
                                    <AvatarImage src={auth.user.avatar} alt="" />
                                    <AvatarFallback className="bg-violet-100 text-xs font-bold text-violet-800">
                                        {initials(auth.user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden text-left sm:block">
                                    <span className="block max-w-32 truncate text-xs font-semibold text-slate-800">{auth.user.name}</span>
                                    <span className="block text-[10px] text-slate-500">Administrator</span>
                                </span>
                                <ChevronDown className="hidden size-3.5 text-slate-400 sm:block" aria-hidden="true" />
                            </Link>
                        </div>
                    </header>

                    <nav aria-label="Mobile navigation" className="flex gap-2 overflow-x-auto border-b border-violet-100 bg-white px-4 py-2 md:hidden">
                        {navigationItems.map(({ title, href, active }) => (
                            <Link
                                key={title}
                                href={href}
                                aria-current={active ? 'page' : undefined}
                                className={`rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap ${
                                    active ? 'bg-violet-700 font-semibold text-white' : 'text-slate-600 hover:bg-violet-50'
                                }`}
                            >
                                {title}
                            </Link>
                        ))}
                        <Link
                            href={route('profile.edit')}
                            className="rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-600 hover:bg-violet-50"
                        >
                            Settings
                        </Link>
                    </nav>

                    <main className="w-full flex-1 space-y-4 p-4 sm:space-y-5 sm:p-6 xl:p-7">
                        <section className="relative isolate flex min-h-[130px] items-center overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-r from-[#f1eaff] via-[#eee5ff] to-[#e1ceff] px-5 py-5 sm:px-7">
                            <div className="relative z-10 max-w-md">
                                <p className="text-xs font-semibold tracking-[0.16em] text-violet-700 uppercase">Platform overview</p>
                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-violet-950 sm:text-3xl">Dashboard</h1>
                                <p className="mt-1 text-sm text-violet-900/75">
                                    Welcome back, <span className="font-semibold">{name}</span>! 👋
                                </p>
                            </div>
                            <div className="absolute inset-y-0 right-0 hidden w-[48%] overflow-hidden sm:block" aria-hidden="true">
                                <div className="absolute right-10 -bottom-16 size-56 rounded-full bg-white/30" />
                                <div className="absolute right-32 -bottom-24 size-64 rounded-full border-[18px] border-white/25" />
                                <div className="absolute right-4 bottom-0 flex h-16 items-end gap-2 opacity-30">
                                    {[28, 43, 34, 54, 38, 64, 46, 72].map((height, index) => (
                                        <span key={index} className="w-5 rounded-t-md bg-violet-500" style={{ height }} />
                                    ))}
                                </div>
                                <div className="absolute right-[29%] bottom-5 flex size-20 items-center justify-center rounded-full bg-white/80 text-violet-700 shadow-lg shadow-violet-300/30">
                                    <Bike className="size-12" strokeWidth={1.6} />
                                </div>
                                <MapPin className="absolute top-5 right-[12%] size-8 fill-violet-600 text-violet-600" />
                                <Utensils className="absolute right-[48%] bottom-4 size-6 text-violet-500" />
                            </div>
                        </section>

                        <section aria-label="Order summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
                            <MetricCard title="Total orders" value={stats.totalOrders} detail="All dispatches · View orders" icon={Package} tone="violet" href={route('food-orders.index')} />
                            <MetricCard
                                title="Delivered"
                                value={stats.deliveredOrders}
                                detail={`Revenue ${currency.format(Number(stats.revenue))} · View deliveries`}
                                icon={CheckCircle2}
                                tone="green"
                                href={route('tracking.index', { status: 'delivered' })}
                            />
                            <MetricCard title="Pending" value={stats.pendingOrders} detail="Awaiting rider · Manage" icon={Clock3} tone="orange" href={route('tracking.index', { status: 'pending' })} />
                            <MetricCard title="On delivery" value={stats.onDeliveryOrders} detail="Picked up · Track now" icon={Bike} tone="pink" href={route('tracking.index', { status: 'in_transit' })} />
                        </section>

                        <section className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(250px,1fr)]">
                            <div className="min-w-0 rounded-2xl border border-violet-100 bg-white p-4 shadow-[0_8px_24px_rgba(74,38,148,0.06)] sm:p-5">
                                <OrderChart weeklyOrders={weeklyOrders} />
                            </div>
                            <TrackingPreview delivery={liveDelivery} />
                        </section>

                        <section className="grid gap-4 md:grid-cols-[minmax(0,1.8fr)_minmax(190px,0.8fr)]">
                            <div className="min-w-0 rounded-2xl border border-violet-100 bg-white p-4 shadow-[0_8px_24px_rgba(74,38,148,0.06)] sm:p-5">
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                                            <ClipboardList className="size-4 text-violet-700" aria-hidden="true" />
                                            Recent orders
                                        </h2>
                                        <p className="mt-1 text-xs text-slate-500">The latest dispatches and their status</p>
                                    </div>
                                    <Link
                                        href={route('food-orders.index')}
                                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900"
                                    >
                                        View all <ChevronRight className="size-3.5" aria-hidden="true" />
                                    </Link>
                                </div>
                                {filteredOrders.length === 0 ? (
                                    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-violet-200 bg-violet-50/40 px-4 text-center">
                                        <ClipboardList className="size-8 text-violet-300" aria-hidden="true" />
                                        <p className="mt-2 text-sm font-semibold text-slate-700">
                                            {recentOrders.length === 0 ? 'No orders yet' : 'No matching orders'}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {recentOrders.length === 0
                                                ? 'Create an order to see dispatch activity here.'
                                                : 'Try a different search term.'}
                                        </p>
                                        {recentOrders.length === 0 && (
                                            <Button asChild size="sm" className="mt-3 bg-violet-700 hover:bg-violet-800">
                                                <Link href={route('food-orders.create')}>
                                                    <Plus className="size-4" /> Create order
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="-mx-1 overflow-x-auto">
                                        <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                                            <thead>
                                                <tr className="border-y border-violet-100 bg-violet-50/60 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                                                    <th className="px-3 py-3">Dispatch</th>
                                                    <th className="px-3 py-3">Customer</th>
                                                    <th className="px-3 py-3">Restaurant</th>
                                                    <th className="px-3 py-3">Items</th>
                                                    <th className="px-3 py-3">Total bill</th>
                                                    <th className="px-3 py-3">Status</th>
                                                    <th className="px-3 py-3">
                                                        <span className="sr-only">Actions</span>
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredOrders.map((order) => {
                                                    const status = statusPresentation[order.dispatch_status] ?? {
                                                        label: order.dispatch_status.replaceAll('_', ' '),
                                                        className: 'bg-slate-100 text-slate-600 ring-slate-200',
                                                    };
                                                    const items = order.items.map((item) => item.menu_item_name).join(', ');

                                                    return (
                                                        <tr
                                                            key={order.id}
                                                            className="border-b border-violet-50 text-slate-700 last:border-0 hover:bg-violet-50/40"
                                                        >
                                                            <td className="px-3 py-3.5">
                                                                <Link
                                                                    href={route('tracking.index', { search: order.dispatch_id, status: 'all' })}
                                                                    className="font-semibold text-slate-800 hover:text-violet-700 hover:underline"
                                                                >
                                                                    {order.dispatch_id}
                                                                </Link>
                                                                <span className="mt-1 block text-[10px] text-slate-400">
                                                                    {new Date(order.created_at).toLocaleDateString('en-PH', {
                                                                        month: 'short',
                                                                        day: 'numeric',
                                                                    })}
                                                                </span>
                                                            </td>
                                                            <td className="px-3 py-3.5">{order.customer.customer_name}</td>
                                                            <td className="px-3 py-3.5">{order.restaurant.restaurant_name}</td>
                                                            <td className="max-w-36 truncate px-3 py-3.5" title={items || 'No items listed'}>
                                                                {items || 'No items listed'}
                                                            </td>
                                                            <td className="px-3 py-3.5 font-medium">{currency.format(Number(order.total_bill))}</td>
                                                            <td className="px-3 py-3.5">
                                                                <span
                                                                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ring-1 ring-inset ${status.className}`}
                                                                >
                                                                    {status.label}
                                                                </span>
                                                            </td>
                                                            <td className="px-2 py-3.5">
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            aria-label={`Actions for ${order.dispatch_id}`}
                                                                            className="size-8 text-slate-500 hover:bg-violet-100 hover:text-violet-700"
                                                                        >
                                                                            <MoreHorizontal className="size-4" aria-hidden="true" />
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent align="end">
                                                                        <DropdownMenuItem asChild>
                                                                            <Link href={route('food-orders.show', order.id)}>
                                                                                <Eye aria-hidden="true" />
                                                                                Show
                                                                            </Link>
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem asChild>
                                                                            <Link href={route('food-orders.edit', order.id)}>
                                                                                <Pencil aria-hidden="true" />
                                                                                Edit
                                                                            </Link>
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem
                                                                            className="text-destructive focus:text-destructive"
                                                                            onSelect={(event) => {
                                                                                event.preventDefault();
                                                                                if (window.confirm(`Archive order ${order.dispatch_id}? You can restore it later from Food Orders.`)) {
                                                                                    router.patch(route('food-orders.archive', order.id), {}, {
                                                                                        preserveScroll: true,
                                                                                    });
                                                                                }
                                                                            }}
                                                                        >
                                                                            <Archive aria-hidden="true" />
                                                                            Archive
                                                                        </DropdownMenuItem>
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-[0_8px_24px_rgba(74,38,148,0.06)] sm:p-5">
                                <div>
                                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                                        <TrendingUp className="size-4 text-violet-700" aria-hidden="true" />
                                        Order status
                                    </h2>
                                    <p className="mt-1 text-xs text-slate-500">Current dispatch breakdown</p>
                                </div>
                                <div className="mt-5 flex flex-wrap items-center justify-center gap-6 sm:justify-between">
                                    <div
                                        className="relative flex size-36 shrink-0 items-center justify-center rounded-full"
                                        style={donutStyle}
                                        role="img"
                                        aria-label={`Status breakdown across ${chartTotal} orders`}
                                    >
                                        <div className="flex size-[88px] flex-col items-center justify-center rounded-full bg-white">
                                            <span className="text-2xl font-bold text-slate-900">{chartTotal}</span>
                                            <span className="text-[10px] text-slate-500">tracked</span>
                                        </div>
                                    </div>
                                    <div className="min-w-[124px] flex-1 space-y-3">
                                        {segments.map((segment) => {
                                            const percentage = chartTotal ? Math.round((segment.count / chartTotal) * 100) : 0;

                                            return (
                                                <Link
                                                    key={segment.label}
                                                    href={route('tracking.index', { status: segment.status })}
                                                    className="flex items-center justify-between gap-3 rounded-md text-xs hover:text-violet-800 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none"
                                                >
                                                    <span className="flex items-center gap-2 text-slate-600">
                                                        <span className="size-2 rounded-full" style={{ backgroundColor: segment.color }} />
                                                        {segment.label}
                                                    </span>
                                                    <span className="font-semibold text-slate-800">{percentage}% · {segment.count}</span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                                <Link
                                    href={route('tracking.index')}
                                    className="mt-5 flex items-center justify-between rounded-xl bg-violet-50 px-3 py-2.5 text-xs font-medium text-violet-800 transition hover:bg-violet-100"
                                >
                                    Manage dispatches <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </div>
                        </section>

                        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 text-[10px] text-slate-400">
                            <span>FoodDelivery · Order Dispatch System</span>
                            <span className="inline-flex items-center gap-1">
                                <span className="size-1.5 rounded-full bg-emerald-500" />
                                Dashboard data updates on page load
                            </span>
                        </footer>
                    </main>
                </div>
            </div>
        </div>
    );
}
