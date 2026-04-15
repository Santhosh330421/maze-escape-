export type Point = {
  x: number;
  y: number;
};

export interface GameResult {
  id?: string;
  name: string;
  score: number;
  level: number;
  time: number;
  moves: number;
  result: 'win' | 'lose';
  timestamp: any; // Firestore Timestamp
}

export interface UserProfile {
  name: string;
  bestScore: number;
  totalGames: number;
  lastPlayed: any;
}
