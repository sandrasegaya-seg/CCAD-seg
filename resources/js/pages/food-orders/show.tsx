import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Pencil } from 'lucide-react';

type FoodOrder = {
    id: number;
    dispatch_id: string;
    dispatch_status: string;
    delivery_fee: string | number;
    subtotal: string | number;
    total_bill: string | number;
    created_at: string;
    customer: { customer_name: string; delivery_address: string };
    restaurant: { restaurant_name: string };
    rider: { rider_name: string } | null;
    items: { id: number; menu_item_name: string; item_price: string | number; quantity: number }[];
};

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function ShowFoodOrder({ order }: { order: FoodOrder }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Food orders', href: route('food-orders.index') },
        { title: order.dispatch_id, href: route('food-orders.show', order.id) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Order ${order.dispatch_id}`} />

            <main className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Button variant="ghost" size="sm" asChild className="-ml-3 text-muted-foreground">
                            <Link href={route('food-orders.index')}>
                                <ArrowLeft />
                                Back to orders
                            </Link>
                        </Button>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{order.dispatch_id}</h1>
                        <p className="mt-1 text-muted-foreground">
                            Created {new Date(order.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={route('food-orders.edit', order.id)}>
                            <Pencil />
                            Edit order
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Order details</CardTitle>
                        <CardDescription>Customer, delivery, and dispatch information.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-6 sm:grid-cols-2">
                        <div>
                            <p className="text-sm text-muted-foreground">Status</p>
                            <Badge className="mt-2">{order.dispatch_status.replaceAll('_', ' ')}</Badge>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Customer</p>
                            <p className="mt-1 font-medium">{order.customer.customer_name}</p>
                            <p className="text-sm text-muted-foreground">{order.customer.delivery_address}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Restaurant</p>
                            <p className="mt-1 font-medium">{order.restaurant.restaurant_name}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Rider</p>
                            <p className="mt-1 font-medium">{order.rider?.rider_name ?? 'Unassigned'}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Items and total</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="divide-y">
                            {order.items.map((item) => (
                                <div key={item.id} className="flex justify-between gap-4 py-3">
                                    <span>
                                        {item.quantity}× {item.menu_item_name}
                                    </span>
                                    <span className="font-medium">
                                        {currency.format(Number(item.item_price) * item.quantity)}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-muted-foreground">Subtotal</dt>
                                <dd>{currency.format(Number(order.subtotal))}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-muted-foreground">Delivery fee</dt>
                                <dd>{currency.format(Number(order.delivery_fee))}</dd>
                            </div>
                            <div className="flex justify-between text-base font-semibold">
                                <dt>Total</dt>
                                <dd>{currency.format(Number(order.total_bill))}</dd>
                            </div>
                        </dl>
                    </CardContent>
                </Card>
            </main>
        </AppLayout>
    );
}
