type JsonLdValue = Record<string, unknown>;

export function JsonLd({
  data,
}: {
  data: JsonLdValue | JsonLdValue[];
}) {
  const entries = Array.isArray(data) ? data : [data];

  return (
    <>
      {entries.map((entry, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(entry) }}
        />
      ))}
    </>
  );
}
