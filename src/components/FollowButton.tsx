import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useEngagement } from '../app/EngagementProvider';
import { FormMessage } from './Field';
import { GlassButton } from './ui/Glass';

/** Follow / unfollow a profile. Hidden for the user's own profile; guests are sent to the login page. */
export default function FollowButton({ profileId, onChanged }: { profileId: string; onChanged?: () => void }) {
  const { t } = useApp();
  const auth = useAuth();
  const eng = useEngagement();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  if (!auth.enabled || auth.user?.id === profileId) return null;
  const following = eng.following.has(profileId);

  const onClick = async () => {
    if (!auth.user) {
      navigate('/login');
      return;
    }
    setError('');
    const err = await eng.toggleFollow(profileId);
    if (err) setError(t.authErrors[err] ?? t.authErrors.unknown);
    else onChanged?.();
  };

  return (
    <>
      <GlassButton variant={following ? 'glass' : 'primary'} aria-pressed={following} onClick={() => void onClick()} className="min-w-36">
        {following ? t.followingBtn : t.follow}
      </GlassButton>
      {error && <FormMessage kind="error">{error}</FormMessage>}
    </>
  );
}
