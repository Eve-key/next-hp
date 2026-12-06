import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findHeroine, heroines } from "../../content/heroines";
import SiteFrame from "../../site-frame";
import HeroineShowcase from "../showcase";

type ProfileProps = { params: Promise<{ id: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return heroines.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: ProfileProps): Promise<Metadata> {
  const heroine = findHeroine((await params).id);
  if (!heroine) notFound();
  return { title: heroine.name, description: heroine.description };
}

export default async function Profile({ params }: ProfileProps) {
  const heroine = findHeroine((await params).id);
  if (!heroine) notFound();

  return (
    <SiteFrame current="/characters/">
      <main>
        <HeroineShowcase heroine={heroine} />
      </main>
    </SiteFrame>
  );
}
