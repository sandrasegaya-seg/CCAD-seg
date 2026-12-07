import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowDown, ArrowUpRight, Bike, Users } from 'lucide-react';

type Rider = {
    id: number;
    rider_name: string;
    is_available: boolean;
    active_dispatches_count: number;
};

type PaginationLink = { url: string | null; label: string; active: boolean };
type RiderPage = {
    data: Rider[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Riders', href: route('riders.index') }];
const paginationLabel = (label: string) =>
    label
        .replace(/<[^>]*>/g, '')
        .replaceAll('&laquo;', '‹')
        .replaceAll('&raquo;', '›');

export default function RidersIndex({ riders }: { riders: RiderPage }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Riders" />

            <main className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-6 xl:p-7">
                <div>
                    <p className="text-primary text-sm font-medium">Delivery team</p>
                    <h1 className="mt-1 text-3xl font-semibold tracking-tight">Riders</h1>
                    <p className="text-muted-foreground mt-2">View rider availability and their active dispatches.</p>
                </div>

                <section aria-label="Rider summary" className="grid gap-3 sm:grid-cols-3">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                <Users className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Total riders</p>
                                <p className="text-2xl font-semibold">{riders.total}</p>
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
                                    {riders.current_page} <span className="text-muted-foreground text-base font-normal">of {riders.last_page}</span>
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
                                    {riders.from ?? 0}–{riders.to ?? 0}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                    <CardHeader className="px-5 pt-5 pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Bike className="text-primary size-4" />
                            Rider directory
                        </CardTitle>
                        <CardDescription className="text-xs">Availability and active dispatches for each rider.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {riders.data.length === 0 ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
                                <Bike className="size-8 text-violet-400" />
                                <h2 className="mt-4 font-medium">No riders yet</h2>
                                <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                                    Riders will appear here when they are added to the delivery team.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[560px] text-left text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b bg-violet-50/80 text-[10px] font-medium tracking-wide uppercase">
                                            <th className="px-3 py-3">Rider</th>
                                            <th className="px-3 py-3">Availability</th>
                                            <th className="px-3 py-3">Active dispatches</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {riders.data.map((rider) => (
                                            <tr key={rider.id} className="border-b last:border-0">
                                                <td className="px-3 py-4 font-medium">{rider.rider_name}</td>
                                                <td className="px-3 py-4">
                                                    <Badge
                                                        variant="outline"
                                                        className={
                                                            rider.is_available
                                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                                : 'border-slate-200 bg-slate-50 text-slate-600'
                                                        }
                                                    >
                                                        {rider.is_available ? 'Available' : 'Unavailable'}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-4 tabular-nums">{rider.active_dispatches_count}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {riders.last_page > 1 && (
                            <nav aria-label="Pagination" className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
                                {riders.links.map((link, index) =>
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
