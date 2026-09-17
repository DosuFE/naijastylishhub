import { permanentRedirect } from "next/navigation";

type Params = { slug: string };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function LegacyDesignerStorefrontRedirect({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(resolvedSearchParams)) {
    if (value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      for (const entry of value) {
        query.append(key, entry);
      }
      continue;
    }

    query.set(key, value);
  }

  const suffix = query.toString();

  permanentRedirect(
    suffix ? `/designer/${slug}?${suffix}` : `/designer/${slug}`,
  );
}
