import { Point, getValidMoves, MazeCell } from './maze';

/**
 * Simple Minimax for Enemy AI
 * The enemy (cat) wants to minimize the distance to the player (mouse).
 * The player (mouse) wants to maximize the distance from the enemy.
 * Since we only control the enemy here, we just use the "min" part to find the best move.
 */

export function getBestMove(
  enemyPos: Point,
  playerPos: Point,
  maze: MazeCell[][],
  depth: number = 3
): Point {
  const moves = getValidMoves(enemyPos, maze);
  if (moves.length === 0) return enemyPos;

  let bestMove = moves[0];
  let minDistance = Infinity;

  for (const move of moves) {
    const dist = manhattanDistance(move, playerPos);
    if (dist < minDistance) {
      minDistance = dist;
      bestMove = move;
    }
  }

  return bestMove;
}

function manhattanDistance(p1: Point, p2: Point): number {
  return Math.abs(p1.x - p2.x) + Math.abs(p1.y - p2.y);
}

// For a more advanced minimax, we would simulate multiple turns
export function minimax(
  enemyPos: Point,
  playerPos: Point,
  maze: MazeCell[][],
  depth: number,
  isMaximizing: boolean
): number {
  if (depth === 0 || (enemyPos.x === playerPos.x && enemyPos.y === playerPos.y)) {
    return -manhattanDistance(enemyPos, playerPos);
  }

  if (isMaximizing) {
    // Player's turn (Mouse) - wants to maximize distance
    let maxEval = -Infinity;
    const moves = getValidMoves(playerPos, maze);
    for (const move of moves) {
      const evaluation = minimax(enemyPos, move, maze, depth - 1, false);
      maxEval = Math.max(maxEval, evaluation);
    }
    return maxEval;
  } else {
    // Enemy's turn (Cat) - wants to minimize distance
    let minEval = Infinity;
    const moves = getValidMoves(enemyPos, maze);
    for (const move of moves) {
      const evaluation = minimax(move, playerPos, maze, depth - 1, true);
      minEval = Math.min(minEval, evaluation);
    }
    return minEval;
  }
}

export function getAdvancedBestMove(
  enemyPos: Point,
  playerPos: Point,
  maze: MazeCell[][],
  depth: number = 4
): Point {
  const moves = getValidMoves(enemyPos, maze);
  let bestMove = enemyPos;
  let minEval = Infinity;

  for (const move of moves) {
    const evaluation = minimax(move, playerPos, maze, depth - 1, true);
    if (evaluation < minEval) {
      minEval = evaluation;
      bestMove = move;
    }
  }

  return bestMove;
}
