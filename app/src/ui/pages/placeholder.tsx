export function PagePlaceholder({
  id,
  title,
  note,
}: {
  id: string;
  title: string;
  note: string;
}) {
  return (
    <section data-testid={`page-${id}`} className="py-10">
      <h1 className="mb-3 text-3xl text-text">{title}</h1>
      <p className="text-sub">{note}</p>
    </section>
  );
}
