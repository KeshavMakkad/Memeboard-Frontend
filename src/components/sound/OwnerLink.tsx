import type { Sound } from '../../types';

/** The creator's name wherever a sound appears. Becomes a real profile
 *  link once profiles exist — call sites never change. */
export default function OwnerLink({
  sound,
  className = '',
}: {
  sound: Sound;
  className?: string;
}) {
  if (!sound.ownerName) return <span className={className}>the void</span>;
  return <span className={className}>{sound.ownerName}</span>;
}
