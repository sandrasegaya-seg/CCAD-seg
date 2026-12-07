import { Bike } from 'lucide-react';

export default function AppLogo() {
    return (
        <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Bike className="size-5" />
            </div>
            <div className="grid min-w-0 flex-1 text-left">
                <span className="truncate text-sm leading-tight font-semibold text-violet-950">FoodDelivery</span>
                <span className="text-muted-foreground truncate text-[9px] leading-tight">Order · Dispatch · Deliver</span>
            </div>
        </div>
    );
}
