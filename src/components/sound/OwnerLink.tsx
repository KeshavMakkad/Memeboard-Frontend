import { Link } from 'react-router-dom';
import type { Sound } from '../../types';

/** The creator's name wherever a sound appears — a real link to their
 *  profile whenever there is one to link to. */
export default function OwnerLink({
  sound,
  className = '',
}: {
  sound: Sound;
  className?: string;
}) {
  if (!sound.ownerName || sound.ownerId == null)
    return <span className={className}>{sound.ownerName ?? 'the void'}</span>;
  return (
    <Link
      to={`/u/${sound.ownerId}`}
      aria-label={`View ${sound.ownerName}'s profile`}
      className={`hover:text-ink hover:underline ${className}`}
    >
      {sound.ownerName}
    </Link>
  );
}
