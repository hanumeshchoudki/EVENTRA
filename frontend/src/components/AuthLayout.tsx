import type { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="grid overflow-hidden rounded-3xl border border-gray-200 bg-white lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative min-h-44 overflow-hidden bg-gray-100 sm:min-h-56 lg:min-h-[40rem]" aria-hidden="true">
          <img
            src="/images/landing-hero.webp"
            alt=""
            width={1600}
            height={900}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-black/55" />
        </div>
        <section className="flex items-center justify-center px-5 py-9 sm:px-10 sm:py-12 lg:px-12">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </div>
  );
}
