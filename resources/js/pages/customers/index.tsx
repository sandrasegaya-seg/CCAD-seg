import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowDown, ArrowUpRight, Users } from 'lucide-react';

type Customer = {
    id: number;
    customer_name: string;
    delivery_address: string;
    food_orders_count: number;
};

type PaginationLink = { url: string | null; label: string; active: boolean };
type CustomerPage = {
    data: Customer[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Customers', href: route('customers.index') }];
const paginationLabel = (label: string) =>
    label
        .replace(/<[^>]*>/g, '')
        .replaceAll('&laquo;', '‹')
        .replaceAll('&raquo;', '›');

export default function CustomersIndex({ customers }: { customers: CustomerPage }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Customers" />

            <main className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-6 xl:p-7">
                <div>
                    <p className="text-primary text-sm font-medium">People directory</p>
                    <h1 className="mt-1 text-3xl font-semibold tracking-tight">Customers</h1>
                    <p className="text-muted-foreground mt-2">Customer details and delivery addresses from your orders.</p>
                </div>

                <section aria-label="Customer summary" className="grid gap-3 sm:grid-cols-3">
                    <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                        <CardContent className="flex items-center gap-4 p-5">
                            <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                                <Users className="size-5" />
                            </span>
                            <div>
                                <p className="text-muted-foreground text-sm">Total customers</p>
                                <p className="text-2xl font-semibold">{customers.total}</p>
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
                                    {customers.current_page}{' '}
                                    <span className="text-muted-foreground text-base font-normal">of {customers.last_page}</span>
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
                                    {customers.from ?? 0}–{customers.to ?? 0}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <Card className="rounded-2xl border-white shadow-lg shadow-violet-950/5">
                    <CardHeader className="px-5 pt-5 pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Users className="text-primary size-4" />
                            Customer directory
                        </CardTitle>
                        <CardDescription className="text-xs">Customers, saved delivery addresses, and order totals.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {customers.data.length === 0 ? (
                            <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
                                <Users className="size-8 text-violet-400" />
                                <h2 className="mt-4 font-medium">No customers yet</h2>
                                <p className="text-muted-foreground mt-1 max-w-sm text-sm">Customers will appear here when an order is created.</p>
                                <Button asChild className="mt-5">
                                    <Link href={route('food-orders.create')}>Create an order</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b bg-violet-50/80 text-[10px] font-medium tracking-wide uppercase">
                                            <th className="px-3 py-3">Customer</th>
                                            <th className="px-3 py-3">Delivery address</th>
                                            <th className="px-3 py-3">Total orders</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customers.data.map((customer) => (
                                            <tr key={customer.id} className="border-b last:border-0">
                                                <td className="px-3 py-4 font-medium">{customer.customer_name}</td>
                                                <td className="text-muted-foreground max-w-lg px-3 py-4">{customer.delivery_address}</td>
                                                <td className="px-3 py-4 tabular-nums">{customer.food_orders_count}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {customers.last_page > 1 && (
                            <nav aria-label="Pagination" className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
                                {customers.links.map((link, index) =>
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
