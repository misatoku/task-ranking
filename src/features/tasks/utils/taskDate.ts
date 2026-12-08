// ローカル日付の "YYYY-MM-DD"。文字列比較で日付の前後を判定できる
export const getTaskDateKey = (createdAt: string | Date): string => {
  const date = new Date(createdAt);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
};

// 表示用の "M/D"
export const formatTaskDate = (createdAt: string): string => {
  const date = new Date(createdAt);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};
