import { useAtomValue, useSetAtom } from "jotai";
import { closestCenter, DndContext, type DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { reorderTaskGroupsAtom, tasksAtom } from "../atoms/tasksAtom";
import { useDragSensors } from "../hooks/useDragSensors";
import {
  fromBatchSortableId,
  getTaskRanks,
  groupTasksByBatch,
  groupTasksByDate,
  toBatchSortableId,
} from "../utils/groupTasks";
import { formatTaskDate, getTaskDateKey } from "../utils/taskDate";
import { SortableTaskBatch } from "./SortableTaskBatch";

type TaskBlockListProps = {
  view: "today" | "history";
};

export function TaskBlockList({ view }: TaskBlockListProps) {
  const tasks = useAtomValue(tasksAtom);
  const reorderTaskGroups = useSetAtom(reorderTaskGroupsAtom);
  const sensors = useDragSensors();

  const todayKey = getTaskDateKey(new Date());
  const visibleTasks = tasks.filter((task) => {
    const taskDateKey = getTaskDateKey(task.createdAt);
    // 今日のタスクか履歴のタスクかを判定する
    return view === "today" ? taskDateKey === todayKey : taskDateKey < todayKey;
  });
  const dateGroups = groupTasksByDate(visibleTasks);
  const taskRanks = getTaskRanks(visibleTasks);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;

    const activeGroupId = fromBatchSortableId(String(active.id));
    const overGroupId = fromBatchSortableId(String(over.id));
    if (activeGroupId && overGroupId) {
      reorderTaskGroups({ activeGroupId, overGroupId });
    }
  };

  if (visibleTasks.length === 0) {
    return (
      <p className="rounded border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
        {view === "today"
          ? "今日のタスクはありません"
          : "過去のタスクはありません"}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {dateGroups.map((group) => {
        const batches = groupTasksByBatch(group.tasks);
        return (
          <DndContext
            key={group.id}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <section className="overflow-hidden rounded border border-gray-200 bg-white">
              <div className="border-b border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-700">
                {formatTaskDate(group.createdAt)}
              </div>
              <div className="py-1">
                <SortableContext
                  items={batches.map((batch) => toBatchSortableId(batch.id))}
                  strategy={verticalListSortingStrategy}
                >
                  {batches.map((batch) => (
                    <SortableTaskBatch
                      key={batch.id}
                      batch={batch}
                      taskRanks={taskRanks}
                    />
                  ))}
                </SortableContext>
              </div>
            </section>
          </DndContext>
        );
      })}
    </div>
  );
}
