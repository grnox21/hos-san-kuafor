"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { getActiveStaff } from "@/lib/supabase/queries-client";
import type { StaffMember } from "@/lib/supabase/types";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function Team() {
  // Fetched client-side (not baked in at build time): this is a static
  // export, so there's no per-request server to re-run this query — a
  // build-time fetch would freeze the roster until the next rebuild. This
  // way the admin panel's staff edits show up on next page load.
  const [staff, setStaff] = useState<StaffMember[]>([]);

  useEffect(() => {
    getActiveStaff().then(setStaff);
  }, []);

  return (
    <section id="ekip" className="bg-ivory py-24 sm:py-28 lg:py-36">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow>Ekibimiz</Eyebrow>
            <h2 className="mt-4 max-w-lg font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] text-ink">
              Uzman ellerde, güvenle.
            </h2>
          </div>
        </div>

        {staff.length === 0 ? (
          <div className="relative mt-16 overflow-hidden rounded-[2px] border-t border-hairline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/team-atmosphere.webp"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-[0.12]"
              loading="lazy"
            />
            <div className="relative py-16 text-center">
              <p className="font-display text-2xl italic text-stone-600">
                Uzman kadromuz yakında burada.
              </p>
              <p className="mx-auto mt-3 max-w-sm text-sm text-stone-600">
                Profil ve uzmanlık bilgileri, stüdyo yönetim panelinden eklendikçe bu alanda
                yayınlanır.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-16 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {staff.map((member) => (
              <div key={member.id} className="group">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-charcoal">
                  {member.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.photo_url}
                      alt={member.name}
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <span className="font-display text-4xl text-ivory/70">
                        {initials(member.name)}
                      </span>
                    </div>
                  )}
                </div>
                <h3 className="mt-4 font-display text-xl text-ink">{member.name}</h3>
                {member.specialty && (
                  <p className="eyebrow mt-1 text-stone-600">{member.specialty}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
