import { pool } from '../../../db';

export interface TodoTask {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
}

export async function listTodos(): Promise<TodoTask[]> {
  const result = await pool.query<TodoTask>(
    `SELECT id, title, completed, created_at
     FROM todo_tasks
     ORDER BY id ASC`
  );
  return result.rows;
}

export async function createTodo(title: string): Promise<TodoTask> {
  const result = await pool.query<TodoTask>(
    `INSERT INTO todo_tasks (title)
     VALUES ($1)
     RETURNING id, title, completed, created_at`,
    [title]
  );
  return result.rows[0]!;
}

export async function updateTodoCompleted(
  id: number,
  completed: boolean
): Promise<TodoTask | null> {
  const result = await pool.query<TodoTask>(
    `UPDATE todo_tasks
     SET completed = $2
     WHERE id = $1
     RETURNING id, title, completed, created_at`,
    [id, completed]
  );
  return result.rows[0] ?? null;
}

export async function deleteTodo(id: number): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM todo_tasks
     WHERE id = $1
     RETURNING id`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}