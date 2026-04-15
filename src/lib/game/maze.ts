export type Point = { x: number; y: number };

export enum CellType {
  WALL = 'wall',
  PATH = 'path',
  START = 'start',
  END = 'end',
  CHEESE = 'cheese',
}

export type MazeCell = {
  type: CellType;
  x: number;
  y: number;
};

export function generateMaze(width: number, height: number): MazeCell[][] {
  const maze: MazeCell[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => ({
      type: CellType.WALL,
      x,
      y,
    }))
  );

  const stack: Point[] = [];
  const start: Point = { x: 1, y: 1 };
  maze[start.y][start.x].type = CellType.PATH;
  stack.push(start);

  const directions = [
    { x: 0, y: -2 },
    { x: 0, y: 2 },
    { x: -2, y: 0 },
    { x: 2, y: 0 },
  ];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = directions
      .map((d) => ({ x: current.x + d.x, y: current.y + d.y }))
      .filter(
        (n) =>
          n.x > 0 &&
          n.x < width - 1 &&
          n.y > 0 &&
          n.y < height - 1 &&
          maze[n.y][n.x].type === CellType.WALL
      );

    if (neighbors.length > 0) {
      const next = neighbors[Math.floor(Math.random() * neighbors.length)];
      maze[next.y][next.x].type = CellType.PATH;
      maze[current.y + (next.y - current.y) / 2][
        current.x + (next.x - current.x) / 2
      ].type = CellType.PATH;
      stack.push(next);
    } else {
      stack.pop();
    }
  }

  // Set start and end
  maze[1][1].type = CellType.START;
  maze[height - 2][width - 2].type = CellType.END;

  // Add some random cheese
  for (let i = 0; i < (width * height) / 20; i++) {
    const rx = Math.floor(Math.random() * (width - 2)) + 1;
    const ry = Math.floor(Math.random() * (height - 2)) + 1;
    if (maze[ry][rx].type === CellType.PATH) {
      maze[ry][rx].type = CellType.CHEESE;
    }
  }

  return maze;
}

export function getValidMoves(pos: Point, maze: MazeCell[][]): Point[] {
  const directions = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];

  return directions
    .map((d) => ({ x: pos.x + d.x, y: pos.y + d.y }))
    .filter(
      (n) =>
        n.y >= 0 &&
        n.y < maze.length &&
        n.x >= 0 &&
        n.x < maze[0].length &&
        maze[n.y][n.x].type !== CellType.WALL
    );
}
