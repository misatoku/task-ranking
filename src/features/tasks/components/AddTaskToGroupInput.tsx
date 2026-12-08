import { useState, type FormEvent } from "react";
import { useSetAtom } from "jotai";
import { Plus } from "lucide-react";
import { addTaskToGroupAtom } from "../atoms/tasksAtom";

type AddTaskToGroupInputProps = {
  groupId: string;
  groupTitle: string;
};

// グループのタスクリストの下に表示する、タスク追加用の入力欄
export function AddTaskToGroupInput({
  groupId,
  groupTitle,
}: AddTaskToGroupInputProps) {
  const [content, setContent] = useState("");
  const addTaskToGroup = useSetAtom(addTaskToGroupAtom);
  const canAdd = content.trim() !== "";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canAdd) return;

    addTaskToGroup({ groupId, content });
    // 入力欄にフォーカスを残したまま、続けて追加できるようにする
    setContent("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-1">
      <input
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          // 日本語入力の変換確定のEnterでは追加しない
          if (event.key === "Enter" && event.nativeEvent.isComposing) {
            event.preventDefault();
          }
        }}
        placeholder="タスクを追加"
        aria-label={`${groupTitle}にタスクを追加`}
        className="min-w-0 flex-1 rounded border border-gray-200 px-2 py-1 text-sm outline-none placeholder:text-gray-400 focus:border-black"
      />
      <button
        type="submit"
        disabled={!canAdd}
        aria-label={`${groupTitle}にタスクを追加`}
        className="grid h-7 w-7 shrink-0 place-items-center rounded hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300"
      >
        <Plus size={15} aria-hidden="true" />
      </button>
    </form>
  );
}
