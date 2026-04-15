import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Point, MazeCell, CellType, generateMaze, getValidMoves } from '@/src/lib/game/maze';
import { getAdvancedBestMove } from '@/src/lib/game/ai';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, MousePointer2, RefreshCw, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface MazeGameProps {
  playerName: string;
  onGameOver: (score: number, time: number, moves: number, result: 'win' | 'lose') => void;
}

const CELL_SIZE = 30;
const MAZE_WIDTH = 15;
const MAZE_HEIGHT = 15;

export function MazeGame({ playerName, onGameOver }: MazeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [maze, setMaze] = useState<MazeCell[][]>([]);
  const [playerPos, setPlayerPos] = useState<Point>({ x: 1, y: 1 });
  const [enemyPos, setEnemyPos] = useState<Point>({ x: MAZE_WIDTH - 2, y: MAZE_HEIGHT - 2 });
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(0);
  const [moves, setMoves] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  // Initialize Maze
  useEffect(() => {
    const newMaze = generateMaze(MAZE_WIDTH, MAZE_HEIGHT);
    setMaze(newMaze);
    setPlayerPos({ x: 1, y: 1 });
    setEnemyPos({ x: MAZE_WIDTH - 2, y: MAZE_HEIGHT - 2 });
  }, []);

  // Timer
  useEffect(() => {
    if (gameStatus !== 'playing' || isPaused) return;
    const timer = setInterval(() => setTime((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [gameStatus, isPaused]);

  // Enemy AI Movement
  useEffect(() => {
    if (gameStatus !== 'playing' || isPaused) return;
    const aiInterval = setInterval(() => {
      setEnemyPos((prev) => {
        const nextMove = getAdvancedBestMove(prev, playerPos, maze);
        if (nextMove.x === playerPos.x && nextMove.y === playerPos.y) {
          setGameStatus('lost');
          onGameOver(score, time, moves, 'lose');
        }
        return nextMove;
      });
    }, 800); // Enemy moves every 800ms
    return () => clearInterval(aiInterval);
  }, [gameStatus, isPaused, playerPos, maze, score, time, moves, onGameOver]);

  // Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || maze.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Maze
    maze.forEach((row, y) => {
      row.forEach((cell, x) => {
        ctx.fillStyle = cell.type === CellType.WALL ? '#4b5563' : '#fef3c7';
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        
        if (cell.type === CellType.CHEESE) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(x * CELL_SIZE + CELL_SIZE / 2, y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE / 4, 0, Math.PI * 2);
          ctx.fill();
        }

        if (cell.type === CellType.END) {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(x * CELL_SIZE + 5, y * CELL_SIZE + 5, CELL_SIZE - 10, CELL_SIZE - 10);
        }
      });
    });

    // Draw Player (Mouse)
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(playerPos.x * CELL_SIZE + CELL_SIZE / 2, playerPos.y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE / 3, 0, Math.PI * 2);
    ctx.fill();

    // Draw Enemy (Cat)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(enemyPos.x * CELL_SIZE + CELL_SIZE / 2, enemyPos.y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE / 2.5, 0, Math.PI * 2);
    ctx.fill();
  }, [maze, playerPos, enemyPos]);

  const movePlayer = useCallback((dx: number, dy: number) => {
    if (gameStatus !== 'playing' || isPaused) return;

    setPlayerPos((prev) => {
      const next = { x: prev.x + dx, y: prev.y + dy };
      if (
        next.x >= 0 && next.x < MAZE_WIDTH &&
        next.y >= 0 && next.y < MAZE_HEIGHT &&
        maze[next.y][next.x].type !== CellType.WALL
      ) {
        setMoves((m) => m + 1);
        
        // Collect Cheese
        if (maze[next.y][next.x].type === CellType.CHEESE) {
          setScore((s) => s + 50);
          const newMaze = [...maze];
          newMaze[next.y][next.x] = { ...newMaze[next.y][next.x], type: CellType.PATH };
          setMaze(newMaze);
        }

        // Check Win
        if (maze[next.y][next.x].type === CellType.END) {
          setGameStatus('won');
          onGameOver(score + 100, time, moves + 1, 'win');
        }

        // Check Collision with Enemy
        if (next.x === enemyPos.x && next.y === enemyPos.y) {
          setGameStatus('lost');
          onGameOver(score, time, moves + 1, 'lose');
        }

        return next;
      }
      return prev;
    });
  }, [gameStatus, isPaused, maze, enemyPos, score, time, moves, onGameOver]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': movePlayer(0, -1); break;
        case 'ArrowDown': movePlayer(0, 1); break;
        case 'ArrowLeft': movePlayer(-1, 0); break;
        case 'ArrowRight': movePlayer(1, 0); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movePlayer]);

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-4xl">
      {/* HUD */}
      <div className="flex gap-12 items-center justify-center">
        <div className="text-center">
          <div className="text-3xl font-black text-[var(--primary-orange)] leading-none">{score}</div>
          <div className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-1">Score</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-black text-[var(--primary-orange)] leading-none">{time}s</div>
          <div className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-1">Time</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-black text-[var(--primary-orange)] leading-none">1</div>
          <div className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-1">Level</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-black text-[var(--primary-orange)] leading-none">{moves}</div>
          <div className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-1">Moves</div>
        </div>
      </div>

      {/* Game Canvas */}
      <div className="relative p-[2px] bg-[var(--primary-orange)] shadow-[0_0_30px_rgba(255,107,0,0.1)]">
        <div className="bg-[var(--border)] p-[2px]">
          <canvas
            ref={canvasRef}
            width={MAZE_WIDTH * CELL_SIZE}
            height={MAZE_HEIGHT * CELL_SIZE}
            className="block bg-[var(--surface)]"
          />
        </div>
        
        <AnimatePresence>
          {gameStatus !== 'playing' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-[var(--bg-dark)]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
            >
              <h2 className={`text-5xl font-black mb-4 italic uppercase tracking-tighter ${gameStatus === 'won' ? 'text-green-400' : 'text-red-500'}`}>
                {gameStatus === 'won' ? 'Victory' : 'Caught'}
              </h2>
              <p className="text-[var(--text-muted)] mb-8 font-mono text-sm">
                [SESSION_END] {playerName.toUpperCase()} // SCORE: {score}
              </p>
              <Button 
                onClick={() => window.location.reload()}
                className="bg-[var(--primary-orange)] hover:bg-[var(--dark-orange)] text-white font-bold px-10 py-6 text-lg rounded-none uppercase tracking-widest"
              >
                <RefreshCw className="mr-2 h-5 w-5" /> Restart AI Loop
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Controls */}
      <div className="grid grid-cols-3 gap-3 sm:hidden">
        <div />
        <Button variant="outline" className="h-14 w-14 p-0 border-[var(--border)] bg-[var(--surface)] text-[var(--primary-orange)]" onClick={() => movePlayer(0, -1)}>
          <ChevronUp />
        </Button>
        <div />
        <Button variant="outline" className="h-14 w-14 p-0 border-[var(--border)] bg-[var(--surface)] text-[var(--primary-orange)]" onClick={() => movePlayer(-1, 0)}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" className="h-14 w-14 p-0 border-[var(--border)] bg-[var(--surface)] text-[var(--primary-orange)]" onClick={() => movePlayer(0, 1)}>
          <ChevronDown />
        </Button>
        <Button variant="outline" className="h-14 w-14 p-0 border-[var(--border)] bg-[var(--surface)] text-[var(--primary-orange)]" onClick={() => movePlayer(1, 0)}>
          <ChevronRight />
        </Button>
      </div>

      <div className="text-center text-[var(--text-muted)] text-[11px] font-mono uppercase tracking-widest">
        CONTROLS: Use Arrow Keys or On-Screen D-Pad
      </div>
    </div>
  );
}
