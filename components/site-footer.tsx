import Link from "next/link";
import { Logo } from "@/components/logo";
import { getCategories } from "@/lib/data/catalog";

export async function SiteFooter() {
  const categories = await getCategories();

  return (
    <footer className="mt-auto border-t border-border bg-surface-soft">
      <div className="shell grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex max-w-xs flex-col gap-3">
          <Logo />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Craftsy connects Indian businesses and creators with the editors, designers and
            artists who bring their ideas to life.
          </p>
          <p className="text-xs text-muted-foreground">
            Prices in INR. Secure payments powered by Razorpay.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-sm font-bold">Explore services</h2>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li>
              <Link href="/services" className="hover:text-foreground">
                All services
              </Link>
            </li>
            {categories.slice(0, 5).map((category) => (
              <li key={category.id}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="hover:text-foreground"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-sm font-bold">For creators</h2>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li>
              <Link href="/become-a-creator" className="hover:text-foreground">
                Become a creator
              </Link>
            </li>
            <li>
              <Link href="/creator/dashboard" className="hover:text-foreground">
                Creator studio
              </Link>
            </li>
            <li>
              <Link href="/creators" className="hover:text-foreground">
                Meet our creators
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-sm font-bold">For customers</h2>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li>
              <Link href="/dashboard" className="hover:text-foreground">
                My dashboard
              </Link>
            </li>
            <li>
              <Link href="/dashboard/orders" className="hover:text-foreground">
                My orders
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-foreground">
                How Craftsy works
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="shell flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Craftsy. Built for India&apos;s creative economy.</p>
          <p>Made with care in India · All payments in INR</p>
        </div>
      </div>
    </footer>
  );
}
