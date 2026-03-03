import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function PowerForbiddenPage() {
  return (
    <div className="mx-auto mt-16 max-w-xl">
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <ShieldAlert className="h-10 w-10 text-destructive" />
          <h1 className="text-2xl font-semibold text-foreground">403 - Access denied</h1>
          <p className="text-sm text-muted-foreground">
            Your account does not have enough permissions for this area.
          </p>
          <Link href="/power/dashboard">
            <Button>Go to dashboard</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
