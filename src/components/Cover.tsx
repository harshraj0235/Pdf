/* eslint-disable @next/next/no-img-element */
export default function Cover({ coverKey, title }: { coverKey: string | null; title: string }) {
  return coverKey ? <img className="cover" src={`/api/covers/${coverKey}`} alt={title} /> : <div className="cover" aria-hidden />;
}
