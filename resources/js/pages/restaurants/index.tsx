import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowDown, ArrowUpRight, Store } from 'lucide-react';

type Restaurant = {
    id: number;
    restaurant_name: string;
    food_orders_count: number;
};

type PaginationLink = { url: string | null; label: string; active: boolean };
type RestaurantPage = {
    data: Restaurant[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Restaurants', href: route('restaurants.index') }];
const paginationLabel = (label: string) =>
    label
        .replace(/<[^>]*>/g, '')
        .replaceAll('&laquo;', '‹')
        .replaceAll('&raquo;', '›');

export default function RestaurantsIndex({ restaurants }: { restaurants: RestaurantPage }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Restaurants" />

            <main className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-6 xl:p-7">
                <div>
                    <p className="text-primary text-sm font-medium">Business directory</p>
                    <h1 className="mt-1 text-3xl font-semibold tracking-tight">Restaurants</h1>
                    <p className="text-muted-foreground mt-2">Restaurants included in your food orders.</p>
                </div>

                <section aria-label="Restaurant summary" className="grid gap-3 sm:grid-cols-3">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                <Store className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Total restaurants</p>
                                <p className="text-2xl font-semibold">{restaurants.total}</p>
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
                                    {restaurants.current_page}{' '}
                                    <span className="text-muted-foreground text-base font-normal">of {restaurants.last_page}</span>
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
                                    {restaurants.from ?? 0}–{restaurants.to ?? 0}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                    <CardHeader className="px-5 pt-5 pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Store className="text-primary size-4" />
                            Restaurant directory
                        </CardTitle>
                        <CardDescription className="text-xs">Restaurants and their order totals.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {restaurants.data.length === 0 ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
                                <Store className="size-8 text-violet-400" />
                                <h2 className="mt-4 font-medium">No restaurants yet</h2>
                                <p className="text-muted-foreground mt-1 max-w-sm text-sm">Restaurants will appear here when an order is created.</p>
                                <Button asChild className="mt-5">
                                    <Link href={route('food-orders.create')}>Create an order</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[480px] text-left text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b bg-violet-50/80 text-[10px] font-medium tracking-wide uppercase">
                                            <th className="px-3 py-3">Restaurant</th>
                                            <th className="px-3 py-3">Total orders</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {restaurants.data.map((restaurant) => (
                                            <tr key={restaurant.id} className="border-b last:border-0">
                                                <td className="px-3 py-4 font-medium">{restaurant.restaurant_name}</td>
                                                <td className="px-3 py-4 tabular-nums">{restaurant.food_orders_count}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {restaurants.last_page > 1 && (
                            <nav aria-label="Pagination" className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
                                {restaurants.links.map((link, index) =>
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
