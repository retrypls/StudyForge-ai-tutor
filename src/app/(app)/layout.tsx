import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppNav, BrandMark, MobileNav } from "@/components/app-nav";
import { UserMenu } from "@/components/user-menu";
import { AmbientMusic } from "@/components/ambient-music";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session?.user) {
    redirect("/auth/sign-in?redirectTo=/dashboard");
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <BrandMark />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div className="md:hidden">
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl gap-8 px-4 py-6 sm:py-8">
        <aside className="hidden w-56 shrink-0 md:block">
          <div className="sticky top-24 flex flex-col gap-6">
            <AppNav />
            <div className="hidden md:block">
              <UserMenu />
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-16">
          {children}
        </main>
        <AmbientMusic />
      </div>

      <MobileNav />
    </div>
  );
}
