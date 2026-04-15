import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MazeGame } from './components/MazeGame';
import { Leaderboard } from './components/Leaderboard';
import { signInWithGoogle, auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, serverTimestamp, doc, setDoc, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { MousePointer2, Trophy, Play, Gamepad2, Info, LogOut, RefreshCw, ShieldCheck, Database } from 'lucide-react';
import firebaseConfig from '../firebase-applet-config.json';

type GameState = 'login' | 'playing' | 'leaderboard';

export default function App() {
  return (
    <AppContent />
  );
}

function AppContent() {
  const [gameState, setGameState] = useState<GameState>('login');
  const [playerName, setPlayerName] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Sync Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        setUserEmail(user.email);
        // Fetch saved name if exists
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setPlayerName(userDoc.data().name);
          } else if (user.displayName) {
            setPlayerName(user.displayName);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        }
      } else {
        setUserId(null);
        setUserEmail(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const user = await signInWithGoogle();
      setUserId(user.uid);
      setUserEmail(user.email);
      toast.success(`Authenticated as ${user.displayName || user.email}`);
    } catch (error: any) {
      if (error?.code === 'auth/popup-blocked') {
        toast.error('Popup blocked! Please allow popups to sign in.');
      } else if (error?.code === 'auth/popup-closed-by-user') {
        toast.error('Login cancelled.');
      } else {
        toast.error('Authentication failed. Please try again.');
        console.error('Login error:', error);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleStartGame = async () => {
    if (!playerName.trim()) {
      toast.error('Please enter your name to start!');
      return;
    }

    if (!userId) {
      toast.error('Please sign in with Google first.');
      return;
    }

    setIsLoggingIn(true);
    try {
      // Save/Update User Profile
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        await setDoc(userRef, {
          name: playerName,
          bestScore: 0,
          totalGames: 0,
          lastPlayed: serverTimestamp(),
        });
      } else {
        await setDoc(userRef, {
          name: playerName,
          lastPlayed: serverTimestamp(),
        }, { merge: true });
      }

      setGameState('playing');
      toast.success(`Session Initialized: ${playerName}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGameOver = async (score: number, time: number, moves: number, result: 'win' | 'lose') => {
    if (!userId) return;

    try {
      const leaderboardPath = 'leaderboard';
      await addDoc(collection(db, leaderboardPath), {
        name: playerName,
        score,
        level: 1,
        time,
        moves,
        result,
        timestamp: serverTimestamp(),
      });

      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        const currentBest = userDoc.data().bestScore || 0;
        await setDoc(userRef, {
          bestScore: Math.max(currentBest, score),
          totalGames: (userDoc.data().totalGames || 0) + 1,
          lastPlayed: serverTimestamp(),
        }, { merge: true });
      }

      toast(result === 'win' ? 'Victory Saved!' : 'Game Over Saved!', {
        description: `Score: ${score} | Time: ${time}s`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'leaderboard');
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setPlayerName('');
      setGameState('login');
      toast.info('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[var(--bg-dark)] text-[var(--text-main)] overflow-hidden">
      <Toaster position="top-center" richColors />
      
      {/* Header */}
      <header className="h-[60px] border-b border-[var(--border)] flex items-center justify-between px-6 bg-[var(--surface)] shrink-0">
        <div className="flex items-center gap-2 font-extrabold text-xl tracking-tighter text-[var(--primary-orange)]">
          <span>🐁</span> MICE ESCAPE <span className="text-[var(--text-muted)] font-light">v2.1.0</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="status-badge bg-green-500/10 text-green-400 border-green-500/20">
            Firebase: Connected
          </span>
          <span className="status-badge bg-orange-500/10 text-[var(--primary-orange)] border-orange-500/20">
            Game Session: {gameState === 'playing' ? 'Active' : 'Idle'}
          </span>
          {userId && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout}
              className="text-[10px] uppercase font-bold tracking-widest text-red-400 hover:text-red-300 hover:bg-red-400/10 h-8"
            >
              <LogOut className="w-3 h-3 mr-2" /> Logout
            </Button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 grid grid-cols-[280px_1fr_280px] gap-[1px] bg-[var(--border)] overflow-hidden">
        
        {/* Left Panel: Control & Stats */}
        <aside className="bg-[var(--surface)] p-5 flex flex-col gap-6 overflow-y-auto">
          <section>
            <h2 className="panel-header">
              <span className="text-[var(--primary-orange)]">●</span> Session Control
            </h2>
            <div className="bg-[var(--surface-light)] p-4 rounded-lg space-y-4">
              <div className="space-y-1">
                <Label className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Player Name</Label>
                <Input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="ENTER NAME"
                  disabled={gameState === 'playing'}
                  className="bg-[var(--bg-dark)] border-[var(--border)] h-10 text-sm focus-visible:ring-[var(--primary-orange)]"
                />
              </div>

              {!userId ? (
                <Button 
                  onClick={handleGoogleLogin}
                  disabled={isLoggingIn}
                  className="w-full bg-white hover:bg-gray-100 text-black font-bold uppercase text-[10px] h-10 flex items-center justify-center gap-2"
                >
                  {isLoggingIn ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="Google" />
                      Sign in with Google
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={gameState === 'playing' ? () => setGameState('login') : handleStartGame}
                  disabled={isLoggingIn}
                  className="w-full bg-[var(--primary-orange)] hover:bg-[var(--dark-orange)] text-white font-bold uppercase text-xs h-10"
                >
                  {gameState === 'playing' ? 'Restart Session' : (isLoggingIn ? 'Initializing...' : 'Start Game')}
                </Button>
              )}
            </div>
          </section>

          <section>
            <h2 className="panel-header">
              <span className="text-[var(--primary-orange)]">●</span> Database Status
            </h2>
            <div className="space-y-2 text-[10px] font-mono">
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] uppercase flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Auth
                </span>
                <span className={userId ? "text-green-400" : "text-red-400"}>
                  {userId ? "READY" : "LOCKED"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] uppercase flex items-center gap-1">
                  <Database className="w-3 h-3" /> DB_ID
                </span>
                <span className="text-[var(--text-main)] truncate max-w-[100px]">
                  {firebaseConfig.firestoreDatabaseId}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] uppercase">Region</span>
                <span className="text-[var(--text-main)]">ASIA-SE1</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[var(--text-muted)] uppercase">Latency</span>
                <span className="text-green-400">24MS</span>
              </div>
            </div>
          </section>

          <div className="mt-auto pt-6 border-t border-[var(--border)]">
            <div className="sys-log">
              [14:22:01] DB Init Success<br />
              [14:22:03] Session Validated: {playerName || 'ANON'}<br />
              [14:22:05] Firestore Read/Write: OK<br />
              [14:22:10] AI Minimax Loop Active
            </div>
          </div>
        </aside>

        {/* Center Panel: Game View */}
        <section className="bg-[var(--bg-dark)] flex flex-col items-center justify-center p-8 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {gameState === 'playing' ? (
              <motion.div
                key="playing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="w-full h-full flex items-center justify-center"
              >
                <MazeGame playerName={playerName} onGameOver={handleGameOver} />
              </motion.div>
            ) : (
              <motion.div
                key="menu"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center space-y-6"
              >
                <div className="bg-[var(--surface)] p-12 rounded-2xl border border-[var(--border)] shadow-2xl">
                  <Gamepad2 className="w-20 h-20 text-[var(--primary-orange)] mx-auto mb-6" />
                  <h3 className="text-3xl font-black uppercase italic mb-2">
                    {userId ? 'System Ready' : 'Access Restricted'}
                  </h3>
                  <p className="text-[var(--text-muted)] max-w-xs mx-auto text-sm">
                    {userId 
                      ? 'Configure player identity in the left panel to initialize game session.' 
                      : 'Neural link requires Google Authentication. Please sign in via the control panel.'}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Right Panel: Leaderboard & AI Feed */}
        <aside className="bg-[var(--surface)] p-5 flex flex-col gap-6 overflow-y-auto">
          <section className="flex-1 flex flex-col min-h-0">
            <h2 className="panel-header">
              <span className="text-[var(--primary-orange)]">🏆</span> Leaderboard
            </h2>
            <div className="flex-1 overflow-hidden">
              <Leaderboard />
            </div>
          </section>

          <section className="shrink-0">
            <h2 className="panel-header">
              <span className="text-[var(--primary-orange)]">●</span> Live AI Feed
            </h2>
            <div className="bg-[var(--surface-light)] rounded p-3 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] uppercase font-bold">
                  <span>CAT AI [0x1A]</span>
                  <span>Seeking</span>
                </div>
                <div className="h-1 bg-[var(--bg-dark)] rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ width: ['65%', '80%', '65%'] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="h-full bg-[var(--primary-orange)]" 
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] uppercase font-bold">
                  <span>MOUSE AI [0x4F]</span>
                  <span>Pathfinding</span>
                </div>
                <div className="h-1 bg-[var(--bg-dark)] rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ width: ['30%', '45%', '30%'] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="h-full bg-white/20" 
                  />
                </div>
              </div>
            </div>
          </section>
        </aside>
      </main>

      {/* Footer */}
      <footer className="h-8 bg-[var(--surface-light)] border-t border-[var(--border)] flex items-center justify-between px-6 text-[10px] text-[var(--text-muted)] shrink-0 font-mono">
        <div>PROJECT: MICE_ESCAPE_REBUILD // STATUS: PRODUCTION READY</div>
        <div>ENV: FIREBASE_MAIN_CLO // REGION: ASIA-SE-1 // 2024-05-20</div>
      </footer>
    </div>
  );
}
