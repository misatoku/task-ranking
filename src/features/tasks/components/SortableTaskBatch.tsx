import type { CSSProperties } from "react";
import { useSetAtom } from "jotai";
import { closestCenter, DndContext, type DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trash2 } from "lucide-react";
import { deleteTargetAtom, reorderTasksAtom } from "../atoms/tasksAtom";
import { useDragSensors } from "../hooks/useDragSensors";
import { toBatchSortableId, type TaskBatch } from "../utils/groupTasks";
import { AddTaskToGroupInput } from "./AddTaskToGroupInput";
import { TaskBlock } from "./TaskBlock";

type SortableTaskBatchProps = {
  batch: TaskBatch;
  taskRanks: Map<string, number>;
};

export function SortableTaskBatch({
  batch,
  taskRanks,
}: SortableTaskBatchProps) {
  const reorderTasks = useSetAtom(reorderTasksAtom);
  const setDeleteTarget = useSetAtom(deleteTargetAtom);
  const sensors = useDragSensors();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: toBatchSortableId(batch.id) });

  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
    zIndex: isDragging ? 1 : undefined,
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    reorderTasks({ activeId: String(active.id), overId: String(over.id) });
  };

  return (
    <div ref={setNodeRef} style={style} className="relative bg-white">
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <h2
          {...attributes}
          {...listeners}
          className="min-w-0 flex-1 cursor-grab touch-none select-none rounded py-1 text-sm font-semibold text-gray-700 active:cursor-grabbing"
        >
          {batch.title}
        </h2>
        <button
          type="button"
          onClick={(e) =>
            setDeleteTarget({
              type: "group",
              id: batch.id,
              anchor: e.currentTarget,
            })
          }
          aria-label={`${batch.title}をまとめて削除`}
          className="grid h-7 w-7 shrink-0 place-items-center rounded hover:bg-gray-50"
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={batch.tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {batch.tasks.map((task) => (
            <TaskBlock
              key={task.id}
              task={task}
              rank={taskRanks.get(task.id) ?? 0}
            />
          ))}
        </SortableContext>
      </DndContext>

      <AddTaskToGroupInput groupId={batch.id} groupTitle={batch.title} />
    </div>
  );
}
