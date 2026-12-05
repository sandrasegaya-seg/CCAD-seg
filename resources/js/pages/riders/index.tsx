import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Bike, ClipboardList, MapPin, Plus, Search, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Rider = {
    id: number;
    rider_name: string;
    is_available: boolean;
    active_dispatches_count: number;
    created_at: string;
};

type Page<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    total: number;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Riders', href: route('riders.index') }];

function RiderAvailability({ rider }: { rider: Rider }) {
    const form = useForm({ is_available: rider.is_available });
    const cannotDisable = rider.is_available && rider.active_dispatches_count > 0;

    return (
        <div className="space-y-1">
            <Button
                size="sm"
                variant={rider.is_available ? 'outline' : 'secondary'}
                disabled={form.processing || cannotDisable}
                title={cannotDisable ? 'Complete or reassign this rider’s active deliveries first.' : undefined}
                onClick={() => {
                    form.transform(() => ({ is_available: !rider.is_available }));
                    form.put(route('riders.update', rider.id), { preserveScroll: true });
                }}
            >
                {form.processing ? 'Saving…' : rider.is_available ? 'Set unavailable' : 'Set available'}
            </Button>
            {cannotDisable && <p className="text-xs text-muted-foreground">Active deliveries assigned</p>}
            {form.errors.is_available && <p className="text-xs text-destructive">{form.errors.is_available}</p>}
        </div>
    );
}

export default function RidersIndex({
    riders,
    summary,
    filters,
    success,
}: {
    riders: Page<Rider>;
    summary: { total: number; available: number };
    filters: { search: string };
    success?: string;
}) {
    const createForm = useForm({ rider_name: '', is_available: true });
    const [search, setSearch] = useState(filters.search);

    const submitSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('riders.index'), { search }, { preserveState: true, replace: true });
    };

    const submitRider = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        createForm.post(route('riders.store'), {
            preserveScroll: true,
            onSuccess: () => createForm.reset('rider_name'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Riders" />
            <main className="mx-auto w-full max-w-7xl space-y-8 p-4 md:p-8">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-medium text-primary">Delivery team</p>
                        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Riders</h1>
                        <p className="mt-2 text-muted-foreground">Manage your rider roster and availability for dispatch.</p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href={route('tracking.index')}><MapPin /> View tracking</Link>
                    </Button>
                </header>

                {success && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{success}</p>}

                <section className="grid gap-4 sm:grid-cols-2">
                    <Card><CardContent className="flex items-center gap-4 pt-6">
                        <span className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary"><Users className="size-5" /></span>
                        <div><p className="text-sm text-muted-foreground">Total riders</p><p className="text-2xl font-semibold">{summary.total}</p></div>
                    </CardContent></Card>
                    <Card><CardContent className="flex items-center gap-4 pt-6">
                        <span className="flex size-11 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600"><Bike className="size-5" /></span>
                        <div><p className="text-sm text-muted-foreground">Available now</p><p className="text-2xl font-semibold">{summary.available}</p></div>
                    </CardContent></Card>
                </section>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Add a rider</CardTitle>
                        <CardDescription>New riders become available for automatic dispatch by default.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submitRider} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="flex-1 space-y-2">
                                <Label htmlFor="rider_name">Rider name</Label>
                                <Input id="rider_name" value={createForm.data.rider_name} onChange={(event) => createForm.setData('rider_name', event.target.value)} required maxLength={255} placeholder="e.g. Alex Santos" />
                                {createForm.errors.rider_name && <p className="text-sm text-destructive">{createForm.errors.rider_name}</p>}
                            </div>
                            <Button type="submit" disabled={createForm.processing}><Plus /> Add rider</Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div><CardTitle className="text-lg">Rider roster</CardTitle><CardDescription>{riders.total} riders in your system.</CardDescription></div>
                        <form onSubmit={submitSearch} className="flex gap-2">
                            <Input aria-label="Search riders" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search riders" className="w-full sm:w-56" />
                            <Button type="submit" variant="outline" aria-label="Search"><Search /></Button>
                        </form>
                    </CardHeader>
                    <CardContent>
                        {riders.data.length === 0 ? (
                            <div className="rounded-lg border border-dashed px-6 py-14 text-center">
                                <Bike className="mx-auto size-9 text-muted-foreground" />
                                <h2 className="mt-3 font-medium">{filters.search ? 'No matching riders' : 'No riders yet'}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">Add a rider above to make them available for dispatch.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead><tr className="border-b text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        <th className="px-3 py-3">Rider</th><th className="px-3 py-3">Availability</th><th className="px-3 py-3">Active deliveries</th><th className="px-3 py-3">Manage</th>
                                    </tr></thead>
                                    <tbody>{riders.data.map((rider) => (
                                        <tr key={rider.id} className="border-b last:border-0">
                                            <td className="px-3 py-4 font-medium">{rider.rider_name}</td>
                                            <td className="px-3 py-4"><Badge variant={rider.is_available ? 'default' : 'secondary'}>{rider.is_available ? 'Available' : 'Unavailable'}</Badge></td>
                                            <td className="px-3 py-4"><Link className="inline-flex items-center gap-1 text-primary hover:underline" href={route('tracking.index', { search: rider.rider_name })}><ClipboardList className="size-4" />{rider.active_dispatches_count}</Link></td>
                                            <td className="px-3 py-4"><RiderAvailability rider={rider} /></td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        )}
                        {riders.last_page > 1 && <Pagination page={riders} />}
                    </CardContent>
                </Card>
            </main>
        </AppLayout>
    );
}

function Pagination<T>({ page }: { page: Page<T> }) {
    return (
        <nav aria-label="Rider pagination" className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
            {page.links.map((link, index) => link.url ? (
                <Button key={index} asChild variant={link.active ? 'default' : 'outline'} size="sm"><Link href={link.url}>{paginationLabel(link.label)}</Link></Button>
            ) : (
                <Button key={index} variant="outline" size="sm" disabled>{paginationLabel(link.label)}</Button>
            ))}
        </nav>
    );
}

function paginationLabel(label: string) {
    return label.replace(/<[^>]*>/g, '').replaceAll('&laquo;', '‹').replaceAll('&raquo;', '›');
}

