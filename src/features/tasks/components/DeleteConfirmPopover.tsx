import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  confirmDeleteAtom,
  deleteTargetAtom,
  tasksAtom,
} from "../atoms/tasksAtom";

// ポップオーバーとゴミ箱ボタンの間隔(矢印の分も含む)
const GAP = 10;
// ポップオーバー右端から矢印の中心までの距離
const ARROW_OFFSET = 20;

// ボタンがスクロール領域の外に隠れたかどうか
const isClippedByScrollParent = (el: HTMLElement): boolean => {
  const rect = el.getBoundingClientRect();
  for (let p = el.parentElement; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p);
    if (overflowY === "visible") continue;
    const box = p.getBoundingClientRect();
    if (rect.bottom <= box.top || rect.top >= box.bottom) return true;
  }
  return false;
};

type Position = {
  anchor: HTMLElement;
  left: number;
  top: number;
  placement: "top" | "bottom";
};

export function DeleteConfirmPopover() {
  const [deleteTarget, setDeleteTarget] = useAtom(deleteTargetAtom);
  const tasks = useAtomValue(tasksAtom);
  const confirmDelete = useSetAtom(confirmDeleteAtom);
  const popoverRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const [measured, setMeasured] = useState<Position | null>(null);

  const anchor = deleteTarget?.anchor;
  // 別のボタンで測った古い位置は使わない
  const position = measured?.anchor === anchor ? measured : null;

  // ゴミ箱ボタンの位置に合わせて表示位置を計算する(スクロール・リサイズにも追従)
  useLayoutEffect(() => {
    if (!anchor) return;

    const updatePosition = () => {
      if (!anchor.isConnected || isClippedByScrollParent(anchor)) {
        setDeleteTarget(null);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const popoverHeight = popoverRef.current?.offsetHeight ?? 0;
      const placement = rect.top - popoverHeight - GAP < 0 ? "bottom" : "top";

      setMeasured({
        anchor,
        left: rect.left + rect.width / 2,
        top: placement === "top" ? rect.top - GAP : rect.bottom + GAP,
        placement,
      });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [anchor, setDeleteTarget]);

  // 外側クリック・Escで閉じる
  useEffect(() => {
    if (!anchor) return;

    cancelButtonRef.current?.focus();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target) || anchor.contains(target)) {
        return;
      }
      setDeleteTarget(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDeleteTarget(null);
        anchor.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [anchor, setDeleteTarget]);

  if (!deleteTarget) return null;

  const message =
    deleteTarget.type === "task"
      ? `「${tasks.find((task) => task.id === deleteTarget.id)?.content ?? ""}」を削除しますか？`
      : `「${tasks.find((task) => task.groupId === deleteTarget.id)?.title ?? ""}」のタスクをまとめて削除しますか？`;

  const isTop = position?.placement !== "bottom";

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="削除の確認"
      className="fixed z-50 w-64 rounded border border-gray-200 bg-white p-3 shadow-lg"
      style={{
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        // 右端寄りに置き、矢印がゴミ箱ボタンの中心を指すようにずらす
        transform: `translate(calc(-100% + ${ARROW_OFFSET}px), ${isTop ? "-100%" : "0"})`,
        visibility: position ? "visible" : "hidden",
      }}
    >
      <p className="mb-3 break-words text-sm text-gray-800">{message}</p>
      <div className="flex justify-end gap-2">
        <button
          ref={cancelButtonRef}
          type="button"
          onClick={() => setDeleteTarget(null)}
          className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={() => confirmDelete()}
          className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
        >
          削除
        </button>
      </div>

      {/* ゴミ箱ボタンを指す矢印 */}
      <span
        aria-hidden="true"
        className={`absolute h-3 w-3 rotate-45 border-gray-200 bg-white ${
          isTop ? "-bottom-1.5 border-r border-b" : "-top-1.5 border-l border-t"
        }`}
        style={{ right: ARROW_OFFSET - 6 }}
      />
    </div>,
    document.body,
  );
}
