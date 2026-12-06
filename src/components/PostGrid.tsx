import { Link } from 'react-router-dom';
import type { Prompt } from '../data/types';

/** Compact 3-column thumbnail grid used on profile pages. */
export default function PostGrid({ prompts }: { prompts: Prompt[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {prompts.map((p) => (
        <li key={p.id}>
          <Link to={`/prompt/${p.id}`} className="glass block overflow-hidden rounded-2xl">
            {p.imageUrl ? (
              <img src={p.imageUrl} alt={p.title || p.model} loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover" />
            ) : (
              <span className="grid aspect-[3/4] place-items-center p-2 text-center text-xs">{p.title}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
