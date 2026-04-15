import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { GameResult } from '@/src/lib/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export function Leaderboard() {
  const [results, setResults] = useState<GameResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'leaderboard';
    // Restoring full sorting now that database is correctly provisioned
    const q = query(
      collection(db, path),
      orderBy('score', 'desc'),
      orderBy('time', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as GameResult[];
        setResults(data);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[var(--primary-orange)]"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {results.length === 0 ? (
        <div className="text-center py-8 text-[var(--text-muted)] italic text-xs">
          No records found.
        </div>
      ) : (
        <ScrollArea className="flex-1 pr-2">
          <div className="space-y-2">
            {results.map((result, index) => (
              <div 
                key={result.id} 
                className={cn(
                  "grid grid-cols-[24px_1fr_60px] gap-3 p-3 rounded bg-[var(--surface-light)] text-[13px] items-center border border-transparent transition-colors",
                  index < 3 && "border-[var(--primary-orange)]/30 bg-[var(--primary-orange)]/5"
                )}
              >
                <span className={cn(
                  "font-black text-[10px]",
                  index < 3 ? "text-[var(--primary-orange)]" : "text-[var(--text-muted)]"
                )}>
                  {index + 1}
                </span>
                <span className="font-bold truncate text-[var(--text-main)]">
                  {result.name}
                </span>
                <span className="text-right font-mono font-bold text-[var(--primary-orange)]">
                  {result.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
