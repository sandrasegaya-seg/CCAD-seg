import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { type FormEvent } from 'react';

type OrderItem = {
    menu_item_name: string;
    item_price: string;
    quantity: number;
};

type FoodOrderForm = {
    dispatch_id: string;
    customer_name: string;
    delivery_address: string;
    restaurant_name: string;
    rider_id: string;
    delivery_fee: string;
    dispatch_status: string;
    items: OrderItem[];
};

type FoodOrder = {
    id: number;
    dispatch_id: string;
    dispatch_status: string;
    delivery_fee: string | number;
    customer: { customer_name: string; delivery_address: string };
    restaurant: { restaurant_name: string };
    rider_id: number | null;
    items: { menu_item_name: string; item_price: string | number; quantity: number }[];
};

type Rider = { id: number; rider_name: string };

export default function EditFoodOrder({
    order,
    riders,
    statuses,
}: {
    order: FoodOrder;
    riders: Rider[];
    statuses: string[];
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Food orders', href: route('food-orders.index') },
        { title: order.dispatch_id, href: route('food-orders.show', order.id) },
        { title: 'Edit', href: route('food-orders.edit', order.id) },
    ];
    const form = useForm<FoodOrderForm>({
        dispatch_id: order.dispatch_id,
        customer_name: order.customer.customer_name,
        delivery_address: order.customer.delivery_address,
        restaurant_name: order.restaurant.restaurant_name,
        rider_id: order.rider_id?.toString() ?? '',
        delivery_fee: String(order.delivery_fee),
        dispatch_status: order.dispatch_status,
        items: order.items.map((item) => ({
            menu_item_name: item.menu_item_name,
            item_price: String(item.item_price),
            quantity: item.quantity,
        })),
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.put(route('food-orders.update', order.id));
    };

    const setItem = <K extends keyof OrderItem>(index: number, key: K, value: OrderItem[K]) => {
        const items = [...form.data.items];
        items[index] = { ...items[index], [key]: value };
        form.setData('items', items);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${order.dispatch_id}`} />

            <main className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-8">
                <div>
                    <Button variant="ghost" size="sm" asChild className="-ml-3 text-muted-foreground">
                        <Link href={route('food-orders.show', order.id)}>
                            <ArrowLeft />
                            Back to order
                        </Link>
                    </Button>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">Edit {order.dispatch_id}</h1>
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Order and delivery details</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="dispatch_id">Dispatch ID</Label>
                                <Input id="dispatch_id" value={form.data.dispatch_id} onChange={(event) => form.setData('dispatch_id', event.target.value)} required />
                                <InputError message={form.errors.dispatch_id} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="dispatch_status">Status</Label>
                                <select
                                    id="dispatch_status"
                                    value={form.data.dispatch_status}
                                    onChange={(event) => form.setData('dispatch_status', event.target.value)}
                                    className="border-input bg-background focus-visible:ring-ring block h-10 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    {statuses.map((status) => (
                                        <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
                                    ))}
                                </select>
                                <InputError message={form.errors.dispatch_status} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="customer_name">Customer</Label>
                                <Input id="customer_name" value={form.data.customer_name} onChange={(event) => form.setData('customer_name', event.target.value)} required />
                                <InputError message={form.errors.customer_name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="restaurant_name">Restaurant</Label>
                                <Input id="restaurant_name" value={form.data.restaurant_name} onChange={(event) => form.setData('restaurant_name', event.target.value)} required />
                                <InputError message={form.errors.restaurant_name} />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="delivery_address">Delivery address</Label>
                                <Input id="delivery_address" value={form.data.delivery_address} onChange={(event) => form.setData('delivery_address', event.target.value)} required />
                                <InputError message={form.errors.delivery_address} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="rider_id">Rider</Label>
                                <select
                                    id="rider_id"
                                    value={form.data.rider_id}
                                    onChange={(event) => form.setData('rider_id', event.target.value)}
                                    className="border-input bg-background focus-visible:ring-ring block h-10 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    <option value="">Unassigned</option>
                                    {riders.map((rider) => (
                                        <option key={rider.id} value={rider.id}>{rider.rider_name}</option>
                                    ))}
                                </select>
                                <InputError message={form.errors.rider_id} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="delivery_fee">Delivery fee</Label>
                                <Input id="delivery_fee" type="number" min="0" step="0.01" value={form.data.delivery_fee} onChange={(event) => form.setData('delivery_fee', event.target.value)} required />
                                <InputError message={form.errors.delivery_fee} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between gap-4">
                                <CardTitle>Order items</CardTitle>
                                <Button type="button" variant="outline" size="sm" onClick={() => form.setData('items', [...form.data.items, { menu_item_name: '', item_price: '0.00', quantity: 1 }])}>
                                    <Plus />
                                    Add item
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {form.data.items.map((item, index) => (
                                <div key={index} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px_120px_auto]">
                                    <div className="grid gap-2">
                                        <Label htmlFor={`item-name-${index}`}>Item name</Label>
                                        <Input id={`item-name-${index}`} value={item.menu_item_name} onChange={(event) => setItem(index, 'menu_item_name', event.target.value)} required />
                                        <InputError message={form.errors[`items.${index}.menu_item_name`]} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor={`item-price-${index}`}>Price</Label>
                                        <Input id={`item-price-${index}`} type="number" min="0" step="0.01" value={item.item_price} onChange={(event) => setItem(index, 'item_price', event.target.value)} required />
                                        <InputError message={form.errors[`items.${index}.item_price`]} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor={`item-quantity-${index}`}>Quantity</Label>
                                        <Input id={`item-quantity-${index}`} type="number" min="1" step="1" value={item.quantity} onChange={(event) => setItem(index, 'quantity', Number(event.target.value))} required />
                                        <InputError message={form.errors[`items.${index}.quantity`]} />
                                    </div>
                                    <div className="flex items-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            aria-label={`Remove item ${index + 1}`}
                                            disabled={form.data.items.length === 1}
                                            onClick={() => form.setData('items', form.data.items.filter((_, itemIndex) => itemIndex !== index))}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            <InputError message={form.errors.items} />
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" asChild>
                            <Link href={route('food-orders.show', order.id)}>Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Save changes
                        </Button>
                    </div>
                </form>
            </main>
        </AppLayout>
    );
}
