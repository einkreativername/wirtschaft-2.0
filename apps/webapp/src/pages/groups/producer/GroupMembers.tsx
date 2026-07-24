import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useGroupMembers, useInviteMember, useChangeMemberRole, useRemoveMember } from '@/lib/groups';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth-context';

const ROLE_LABELS: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  OWNER: { label: 'Owner', variant: 'default' },
  STAFF: { label: 'Staff', variant: 'secondary' },
  MEMBER: { label: 'Member', variant: 'secondary' },
  VIEWER: { label: 'Viewer', variant: 'secondary' },
};

export function GroupMembers() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const groupIdNum = Number(groupId);
  const { data, isLoading } = useGroupMembers(groupIdNum);
  const invite = useInviteMember();
  const changeRole = useChangeMemberRole();
  const remove = useRemoveMember();

  const [inviteEmail, setInviteEmail] = useState('');

  if (isLoading) return <div className="container py-8"><Skeleton className="h-96" /></div>;

  const members = data?.members ?? [];
  const isOwner = members.find((m) => m.userId === Number(user?.id))?.roleInGroup === 'OWNER';

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link to={`/groups/${groupId}/dashboard`} className="text-sm text-muted-foreground inline-flex items-center mb-4">
        <span className="material-symbols-outlined text-base mr-1">arrow_back</span>
        Zurück zum Dashboard
      </Link>
      <h1 className="text-3xl font-bold mb-6">Mitglieder</h1>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <h2 className="font-semibold mb-3">Mitglied einladen</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (inviteEmail) {
                invite.mutate({ groupId: groupIdNum, email: inviteEmail });
                setInviteEmail('');
              }
            }}
            className="flex gap-2"
            data-testid="invite-form"
          >
            <Input
              type="email"
              required
              placeholder="email@beispiel.de"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              data-testid="invite-email"
            />
            <Button type="submit" disabled={invite.isPending} data-testid="invite-button">
              <span className="material-symbols-outlined text-base mr-1">send</span>
              Einladen
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2" data-testid="members-list">
        {members.map((m) => {
          const roleCfg = ROLE_LABELS[m.roleInGroup] ?? ROLE_LABELS.MEMBER;
          return (
            <Card key={m.userId} data-testid={`member-row-${m.userId}`}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{m.firstName} {m.lastName}</p>
                  <p className="text-sm text-muted-foreground truncate">{m.email}</p>
                </div>
                <Badge variant={roleCfg.variant}>{roleCfg.label}</Badge>
                {isOwner && m.userId !== Number(user?.id) && (
                  <select
                    value={m.roleInGroup}
                    onChange={(e) => changeRole.mutate({
                      groupId: groupIdNum,
                      userId: m.userId,
                      role: e.target.value as 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER',
                    })}
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    data-testid={`role-select-${m.userId}`}
                  >
                    <option value="OWNER">Owner</option>
                    <option value="STAFF">Staff</option>
                    <option value="MEMBER">Member</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                )}
                {isOwner && m.userId !== Number(user?.id) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (confirm('Mitglied entfernen?')) remove.mutate({ groupId: groupIdNum, userId: m.userId });
                    }}
                    data-testid={`remove-member-${m.userId}`}
                    aria-label="Mitglied entfernen"
                  >
                    <span className="material-symbols-outlined text-destructive">delete</span>
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
