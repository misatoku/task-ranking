import { atom } from "jotai";
import type { Task } from "../types/task";
import { loadTasks, saveTasks } from "../../../storage/taskStorage";
import { createTask } from "../utils/createTask";
import { getTaskDateKey } from "../utils/taskDate";
import { arrayMove } from "@dnd-kit/sortable";

export const tasksAtom = atom<Task[]>(loadTasks());

export const reloadTasksAtom = atom(null, (_get, set) => {
  set(tasksAtom, loadTasks());
});

export const addTasksAtom = atom(
  null,
  (get, set, title: string, contents: string[]) => {
    const normalizedTitle = title.trim();
    const normalizedContents = contents
      .map((content) => content.trim())
      .filter(Boolean);

    if (!normalizedTitle || normalizedContents.length === 0) return;

    const groupId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const newTasks = normalizedContents.map((content) =>
      createTask(normalizedTitle, content, { groupId, createdAt }),
    );
    const nextTasks = [...newTasks, ...get(tasksAtom)];

    set(tasksAtom, nextTasks);
    saveTasks(nextTasks);
  },
);

// タスク追加欄を開いているグループのID(同時に開けるのは1つだけ)
export const addingTaskGroupIdAtom = atom<string | null>(null);

// 入力済みのグループの末尾にタスクを1つ追加する
export const addTaskToGroupAtom = atom(
  null,
  (get, set, { groupId, content }: { groupId: string; content: string }) => {
    const normalizedContent = content.trim();
    if (!normalizedContent) return;

    const tasks = get(tasksAtom);
    const lastIndex = tasks.findLastIndex((task) => task.groupId === groupId);
    if (lastIndex === -1) return;

    // 同じ日付・同じグループに表示されるよう、題名と作成日時はグループに合わせる
    const { title, createdAt } = tasks[lastIndex];
    const newTask = createTask(title, normalizedContent, { groupId, createdAt });
    const nextTasks = tasks.toSpliced(lastIndex + 1, 0, newTask);

    set(tasksAtom, nextTasks);
    saveTasks(nextTasks);
  },
);

export const reorderTasksAtom = atom(
  null,
  (get, set, { activeId, overId }: { activeId: string; overId: string }) => {
    const tasks = get(tasksAtom);
    const oldIndex = tasks.findIndex((task) => task.id === activeId);
    const newIndex = tasks.findIndex((task) => task.id === overId);

    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
      return;
    }

    const nextTasks = arrayMove(tasks, oldIndex, newIndex);

    set(tasksAtom, nextTasks);
    saveTasks(nextTasks);
  },
);

export const reorderTaskGroupsAtom = atom(
  null,
  (
    get,
    set,
    {
      activeGroupId,
      overGroupId,
    }: { activeGroupId: string; overGroupId: string },
  ) => {
    if (activeGroupId === overGroupId) return;

    const tasks = get(tasksAtom);
    const activeTask = tasks.find((task) => task.groupId === activeGroupId);
    const overTask = tasks.find((task) => task.groupId === overGroupId);

    if (
      !activeTask ||
      !overTask ||
      getTaskDateKey(activeTask.createdAt) !==
        getTaskDateKey(overTask.createdAt)
    ) {
      return;
    }

    const dateKey = getTaskDateKey(activeTask.createdAt);
    const dateTasks = tasks.filter(
      (task) => getTaskDateKey(task.createdAt) === dateKey,
    );
    const groupIds = [...new Set(dateTasks.map((task) => task.groupId))];
    const oldIndex = groupIds.indexOf(activeGroupId);
    const newIndex = groupIds.indexOf(overGroupId);

    if (oldIndex === -1 || newIndex === -1) return;

    const reorderedGroupIds = arrayMove(groupIds, oldIndex, newIndex);
    const reorderedDateTasks = reorderedGroupIds.flatMap((groupId) =>
      dateTasks.filter((task) => task.groupId === groupId),
    );
    let dateTaskIndex = 0;
    const nextTasks = tasks.map((task) =>
      getTaskDateKey(task.createdAt) === dateKey
        ? reorderedDateTasks[dateTaskIndex++]
        : task,
    );

    set(tasksAtom, nextTasks);
    saveTasks(nextTasks);
  },
);

export const toggleTaskAtom = atom(null, (get, set, taskId: string) => {
  const nextTasks = get(tasksAtom).map((task) =>
    task.id === taskId ? { ...task, isCompleted: !task.isCompleted } : task,
  );

  set(tasksAtom, nextTasks);
  saveTasks(nextTasks);
});

export const deletedTaskAtom = atom(null, (get, set, taskId: string) => {
  const nextTasks = get(tasksAtom).filter((task) => task.id !== taskId);

  set(tasksAtom, nextTasks);
  saveTasks(nextTasks);
});

export const deleteTaskGroupAtom = atom(null, (get, set, groupId: string) => {
  const nextTasks = get(tasksAtom).filter((task) => task.groupId !== groupId);

  set(tasksAtom, nextTasks);
  saveTasks(nextTasks);
});

type DeleteTarget = {
  type: "task" | "group";
  id: string;
  // 確認ポップオーバーを表示する基準のゴミ箱ボタン
  anchor: HTMLElement;
};

export const deleteTargetAtom = atom<DeleteTarget | null>(null);

export const confirmDeleteAtom = atom(null, (get, set) => {
  const target = get(deleteTargetAtom);
  if (!target) return;
  if (target.type === "task") set(deletedTaskAtom, target.id);
  else set(deleteTaskGroupAtom, target.id);
  set(deleteTargetAtom, null);
});
