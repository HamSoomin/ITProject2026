import { Router, type Router as ExpressRouter } from 'express';
import {
  deleteTodoController,
  getTodosController,
  patchTodoController,
  postTodoController,
} from './todoController';

const todoRouter: ExpressRouter = Router();

todoRouter.get('/', getTodosController);
todoRouter.post('/', postTodoController);
todoRouter.patch('/:id', patchTodoController);
todoRouter.delete('/:id', deleteTodoController);

export default todoRouter;