import { Request, Response } from 'express';
import {
  createTodo,
  deleteTodo,
  listTodos,
  updateTodoCompleted,
} from './todoModel';

function parseTodoId(rawId: string | string[] | undefined): number | null {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    return null;
  }
  return id;
}

export async function getTodosController(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const todos = await listTodos();
    res.status(200).json({ data: todos });
  } catch (error) {
    console.error('TODO一覧の取得に失敗しました', error);
    res.status(500).json({ error: 'TODO一覧の取得に失敗しました' });
  }
}

export async function postTodoController(
  req: Request,
  res: Response
): Promise<void> {
  const rawTitle = req.body?.title;
  if (typeof rawTitle !== 'string') {
    res.status(400).json({ error: 'titleは文字列で指定してください' });
    return;
  }

  const trimmedTitle = rawTitle.trim();
  if (trimmedTitle.length < 1 || trimmedTitle.length > 100) {
    res
      .status(400)
      .json({ error: 'titleは空白を除いて1〜100文字で入力してください' });
    return;
  }

  try {
    const created = await createTodo(trimmedTitle);
    res.status(201).json({ data: created });
  } catch (error) {
    console.error('TODOの登録に失敗しました', error);
    res.status(500).json({ error: 'TODOの登録に失敗しました' });
  }
}

export async function patchTodoController(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.id ?? '';
  const id = parseTodoId(rawId);
  if (id === null) {
    res.status(400).json({ error: 'idは1以上の整数で指定してください' });
    return;
  }

  const completed = req.body?.completed;
  if (typeof completed !== 'boolean') {
    res.status(400).json({ error: 'completedは真偽値で指定してください' });
    return;
  }

  try {
    const updated = await updateTodoCompleted(id, completed);
    if (!updated) {
      res.status(404).json({ error: '対象のTODOが見つかりません' });
      return;
    }
    res.status(200).json({ data: updated });
  } catch (error) {
    console.error('TODOの更新に失敗しました', error);
    res.status(500).json({ error: 'TODOの更新に失敗しました' });
  }
}

export async function deleteTodoController(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.id ?? '';
  const id = parseTodoId(rawId);
  if (id === null) {
    res.status(400).json({ error: 'idは1以上の整数で指定してください' });
    return;
  }

  try {
    const deleted = await deleteTodo(id);
    if (!deleted) {
      res.status(404).json({ error: '対象のTODOが見つかりません' });
      return;
    }
    res.status(204).send();
  } catch (error) {
    console.error('TODOの削除に失敗しました', error);
    res.status(500).json({ error: 'TODOの削除に失敗しました' });
  }
}