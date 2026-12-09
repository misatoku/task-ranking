import { useState, type FormEvent } from "react";
import { useAtom, useSetAtom } from "jotai";
import { Plus } from "lucide-react";
import { addingTaskGroupIdAtom, addTaskToGroupAtom } from "../atoms/tasksAtom";

type AddTaskToGroupInputProps = {
  groupId: string;
  groupTitle: string;
};

// グループのタスクリストの下に表示する、タスク追加用のボタンと入力欄
// 普段はプラスボタンだけを表示し、押したときに入力欄を開く
export function AddTaskToGroupInput({
  groupId,
  groupTitle,
}: AddTaskToGroupInputProps) {
  const [addingGroupId, setAddingGroupId] = useAtom(addingTaskGroupIdAtom);
  const isOpen = addingGroupId === groupId;
  const [content, setContent] = useState("");
  const addTaskToGroup = useSetAtom(addTaskToGroupAtom);
  const canAdd = content.trim() !== "";

  const close = () => {
    setContent("");
    // 他のグループの追加欄に切り替わっていたらそのままにする
    setAddingGroupId((current) => (current === groupId ? null : current));
  };

  const open = () => {
    setContent("");
    // 開いていた追加欄はこの更新で同時に閉じる
    setAddingGroupId(groupId);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canAdd) return;

    addTaskToGroup({ groupId, content });
    // 入力欄は開いたままにして、続けて追加できるようにする
    setContent("");
  };

  if (!isOpen) {
    return (
      <div className="px-3 py-1">
        <button
          type="button"
          // 押した瞬間に開いている入力欄からフォーカスが外れて先に閉じないようにする
          onMouseDown={(event) => event.preventDefault()}
          onClick={open}
          aria-label={`${groupTitle}にタスクを追加`}
          className="flex items-center gap-1 rounded px-1 py-1 text-sm text-gray-500 hover:bg-gray-50 hover:text-gray-700"
        >
          <Plus size={15} aria-hidden="true" />
          タスクを追加
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-1">
      <input
        autoFocus
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          // 日本語入力の変換確定のEnterでは追加しない
          if (event.key === "Enter" && event.nativeEvent.isComposing) {
            event.preventDefault();
          }
          if (event.key === "Escape") close();
        }}
        // 何も入力せずに入力欄の外へ移ったら閉じる
        onBlur={() => {
          if (!canAdd) close();
        }}
        placeholder="タスクを入力"
        aria-label={`${groupTitle}に追加するタスク`}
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
