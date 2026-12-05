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
    archived_at: string | null;
    created_at: string;
    customer: { customer_name: string; delivery_address: string };
    restaurant: { restaurant_name: string };
    rider: { rider_name: string } | null;
    items: { id: number; menu_item_name: string; item_price: string | number; quantity: number }[];
};

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function ShowFoodOrder({ foodOrder }: { foodOrder: FoodOrder }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Food orders', href: route('food-orders.index') },
        { title: foodOrder.dispatch_id, href: route('food-orders.show', foodOrder.id) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Order ${foodOrder.dispatch_id}`} />

            <main className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-3">
                        <Button variant="ghost" size="sm" asChild className="-ml-3 text-muted-foreground">
                            <Link href={foodOrder.archived_at ? route('food-orders.index', { archived: 1 }) : route('food-orders.index')}>
                                <ArrowLeft />
                                Back to orders
                            </Link>
                        </Button>
                        <div>
                            <p className="text-sm font-medium text-primary">Order details</p>
                            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{foodOrder.dispatch_id}</h1>
                            <p className="mt-2 text-muted-foreground">
                                Created {new Date(foodOrder.created_at).toLocaleString()}
                            </p>
                        </div>
                    </div>
                    {!foodOrder.archived_at && (
                        <Button asChild>
                            <Link href={route('food-orders.edit', foodOrder.id)}>
                                <Pencil />
                                Edit order
                            </Link>
                        </Button>
                    )}
                </div>

                {foodOrder.archived_at && (
                    <div role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800">
                        This order is archived and is not included in active dispatches.
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Delivery details</CardTitle>
                                <CardDescription>Customer, restaurant, and assigned rider.</CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <p className="text-sm text-muted-foreground">Customer</p>
                                    <p className="mt-1 font-medium">{foodOrder.customer.customer_name}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Restaurant</p>
                                    <p className="mt-1 font-medium">{foodOrder.restaurant.restaurant_name}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Delivery address</p>
                                    <p className="mt-1 font-medium">{foodOrder.customer.delivery_address}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Rider</p>
                                    <p className="mt-1 font-medium">{foodOrder.rider?.rider_name ?? 'Unassigned'}</p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Order items</CardTitle>
                                <CardDescription>{foodOrder.items.length} menu item(s)</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="divide-y">
                                    {foodOrder.items.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                                            <div>
                                                <p className="font-medium">{item.menu_item_name}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {item.quantity} × {currency.format(Number(item.item_price))}
                                                </p>
                                            </div>
                                            <p className="font-medium tabular-nums">
                                                {currency.format(Number(item.item_price) * item.quantity)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle>Dispatch summary</CardTitle>
                            <CardDescription>Current order status and amount.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="mb-2 text-sm text-muted-foreground">Status</p>
                                <Badge variant={foodOrder.dispatch_status === 'cancelled' ? 'destructive' : 'secondary'}>
                                    {foodOrder.dispatch_status.replaceAll('_', ' ')}
                                </Badge>
                            </div>
                            <div className="space-y-3 border-t pt-4 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span className="font-medium tabular-nums">{currency.format(Number(foodOrder.subtotal))}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-muted-foreground">Delivery fee</span>
                                    <span className="font-medium tabular-nums">{currency.format(Number(foodOrder.delivery_fee))}</span>
                                </div>
                                <div className="flex justify-between gap-3 border-t pt-3 text-base">
                                    <span className="font-semibold">Total</span>
                                    <span className="font-semibold tabular-nums">{currency.format(Number(foodOrder.total_bill))}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </AppLayout>
    );
}
