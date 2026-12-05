import AppLogoIcon from './app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-md">
                <AppLogoIcon className="size-5 fill-current text-white dark:text-black" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate leading-none font-semibold">FoodDelivery</span>
                <span className="mt-1 truncate text-[10px] leading-none text-muted-foreground">Order · Dispatch · Deliver</span>
            </div>
        </>
    );
}
