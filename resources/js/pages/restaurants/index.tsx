import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ClipboardList, Search, Store, Utensils } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Restaurant = { id: number; restaurant_name: string; orders_count: number; revenue: number; last_order_at: string | null };
type Page<T> = { data: T[]; links: { url: string | null; label: string; active: boolean }[]; current_page: number; last_page: number; total: number };
const breadcrumbs: BreadcrumbItem[] = [{ title: 'Restaurants', href: route('restaurants.index') }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function RestaurantsIndex({
    restaurants,
    summary,
    filters,
}: {
    restaurants: Page<Restaurant>;
    summary: { restaurants: number; customers: number; orders: number };
    filters: { search: string };
}) {
    const [search, setSearch] = useState(filters.search);

    const submitSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('restaurants.index'), { search }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Restaurants" />
            <main className="mx-auto w-full max-w-7xl space-y-8 p-4 md:p-8">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div><p className="text-sm font-medium text-primary">Partner directory</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Restaurants</h1><p className="mt-2 text-muted-foreground">Restaurants are added automatically when you create an order.</p></div>
                    <Button asChild><Link href={route('food-orders.create')}><Utensils /> Create order</Link></Button>
                </header>

                <section className="grid gap-4 sm:grid-cols-3">
                    <SummaryCard icon={<Store className="size-5" />} label="Restaurants" value={summary.restaurants} />
                    <SummaryCard icon={<ClipboardList className="size-5" />} label="Orders on platform" value={summary.orders} />
                    <SummaryCard icon={<Utensils className="size-5" />} label="Customers served" value={summary.customers} />
                </section>

                <Card>
                    <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div><CardTitle className="text-lg">Restaurant directory</CardTitle><CardDescription>Order volume and revenue are calculated from your database.</CardDescription></div>
                        <form onSubmit={submitSearch} className="flex gap-2">
                            <Input aria-label="Search restaurants" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search restaurants" className="w-full sm:w-56" />
                            <Button type="submit" variant="outline" aria-label="Search"><Search /></Button>
                        </form>
                    </CardHeader>
                    <CardContent>
                        {restaurants.data.length === 0 ? (
                            <div className="rounded-lg border border-dashed px-6 py-14 text-center">
                                <Store className="mx-auto size-9 text-muted-foreground" />
                                <h2 className="mt-3 font-medium">{filters.search ? 'No matching restaurants' : 'No restaurants yet'}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">Create a food order to add your first restaurant to the directory.</p>
                                {!filters.search && <Button asChild className="mt-4"><Link href={route('food-orders.create')}>Create order</Link></Button>}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[720px] text-left text-sm">
                                    <thead><tr className="border-b text-xs font-medium uppercase tracking-wide text-muted-foreground"><th className="px-3 py-3">Restaurant</th><th className="px-3 py-3">Orders</th><th className="px-3 py-3">Revenue</th><th className="px-3 py-3">Last order</th><th className="px-3 py-3">Action</th></tr></thead>
                                    <tbody>{restaurants.data.map((restaurant) => (
                                        <tr key={restaurant.id} className="border-b last:border-0">
                                            <td className="px-3 py-4 font-medium">{restaurant.restaurant_name}</td>
                                            <td className="px-3 py-4">{restaurant.orders_count}</td>
                                            <td className="px-3 py-4">{currency.format(restaurant.revenue)}</td>
                                            <td className="px-3 py-4 text-muted-foreground">{restaurant.last_order_at ? new Date(restaurant.last_order_at).toLocaleDateString() : 'No orders'}</td>
                                            <td className="px-3 py-4"><Button asChild variant="outline" size="sm"><Link href={route('food-orders.create', { restaurant_id: restaurant.id })}>New order</Link></Button></td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            </div>
                        )}
                        {restaurants.last_page > 1 && <Pagination page={restaurants} />}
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
    return <nav aria-label="Restaurant pagination" className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">{page.links.map((link, index) => link.url ? <Button key={index} asChild variant={link.active ? 'default' : 'outline'} size="sm"><Link href={link.url}>{label(link.label)}</Link></Button> : <Button key={index} variant="outline" size="sm" disabled>{label(link.label)}</Button>)}</nav>;
}

function label(value: string) {
    return value.replace(/<[^>]*>/g, '').replaceAll('&laquo;', '‹').replaceAll('&raquo;', '›');
}
