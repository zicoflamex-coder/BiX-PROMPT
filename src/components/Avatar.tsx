/** Profile picture, or the first letter of the name on a gradient when there is none. */
export default function Avatar({ name, url, size = 48 }: { name: string; url?: string | null; size?: number }) {
  const box = { width: size, height: size };
  if (url) {
    return <img src={url} alt="" loading="lazy" decoding="async" style={box} className="shrink-0 rounded-full object-cover" />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...box, fontSize: size * 0.42, background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
      className="grid shrink-0 place-items-center rounded-full font-bold text-white"
    >
      {Array.from(name)[0] ?? '؟'}
    </span>
  );
}
