import type { Task } from "../types/task";
import { getTaskDateKey } from "./taskDate";

// 同じ日に作られたタスクのまとまり
export type TaskDateGroup = {
  id: string;
  createdAt: string;
  tasks: Task[];
};

// 同じ groupId (一度に入力したタスク) のまとまり
export type TaskBatch = {
  id: string;
  title: string;
  tasks: Task[];
};

// バッチの並べ替え用ID。タスクIDと衝突しないように接頭辞を付ける
const BATCH_SORTABLE_PREFIX = "group:";

export const toBatchSortableId = (batchId: string) =>
  `${BATCH_SORTABLE_PREFIX}${batchId}`;

export const fromBatchSortableId = (sortableId: string): string | null =>
  sortableId.startsWith(BATCH_SORTABLE_PREFIX)
    ? sortableId.slice(BATCH_SORTABLE_PREFIX.length)
    : null;

// 連続する同じ日付のタスクをまとめる(並び順は保持)
export const groupTasksByDate = (tasks: Task[]): TaskDateGroup[] => {
  const groups: TaskDateGroup[] = [];

  for (const task of tasks) {
    const groupId = getTaskDateKey(task.createdAt);
    const lastGroup = groups.at(-1);

    if (lastGroup?.id === groupId) {
      lastGroup.tasks.push(task);
    } else {
      groups.push({ id: groupId, createdAt: task.createdAt, tasks: [task] });
    }
  }

  return groups;
};

// groupId ごとにまとめる(最初に出てきた順)
export const groupTasksByBatch = (tasks: Task[]): TaskBatch[] => {
  const batches = new Map<string, TaskBatch>();

  for (const task of tasks) {
    const batch = batches.get(task.groupId);
    if (batch) {
      batch.tasks.push(task);
    } else {
      batches.set(task.groupId, {
        id: task.groupId,
        title: task.title,
        tasks: [task],
      });
    }
  }

  return [...batches.values()];
};

// タスクIDごとの、バッチ内での順位(1始まり)
export const getTaskRanks = (tasks: Task[]): Map<string, number> => {
  const batchRanks = new Map<string, number>();

  return new Map(
    tasks.map((task) => {
      const rank = (batchRanks.get(task.groupId) ?? 0) + 1;
      batchRanks.set(task.groupId, rank);
      return [task.id, rank];
    }),
  );
};
